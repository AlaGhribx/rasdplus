import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../config.dart';
import '../models/app_notification.dart';
import '../models/app_user.dart';
import '../models/report.dart';
import '../models/service.dart';

/// A failed request. [message] comes from the API, already in the user's
/// language; [translationKey] is set when the application must explain instead.
class ApiException implements Exception {
  const ApiException({this.statusCode, this.message, this.translationKey});

  final int? statusCode;
  final String? message;
  final String? translationKey;

  @override
  String toString() => message ?? translationKey ?? 'ApiException';
}

/// The submission was stopped because a similar report is open nearby.
class DuplicateReportException implements Exception {
  const DuplicateReportException(this.report, this.distance);

  final Report report;
  final int distance;
}

class NewReport {
  const NewReport({
    required this.title,
    required this.description,
    required this.address,
    required this.serviceId,
    required this.latitude,
    required this.longitude,
    required this.photo,
    required this.photoType,
  });

  final String title;
  final String description;
  final String address;
  final int serviceId;
  final double latitude;
  final double longitude;
  final Uint8List photo;

  /// `jpeg`, `png` or `webp`.
  final String photoType;
}

/// Every call to the Laravel API.
class ApiService {
  ApiService({http.Client? client, String? baseUrl})
    : _client = client ?? http.Client(),
      _baseUrl = baseUrl ?? AppConfig.apiUrl;

  static const _timeout = Duration(seconds: 20);
  static const _uploadTimeout = Duration(seconds: 90);

  final http.Client _client;
  final String _baseUrl;

  String? token;
  String language = 'ar';

  /// Called when the server no longer accepts the token.
  void Function()? onSessionExpired;

  Future<(String, AppUser)> login(String email, String password) async =>
      _session(
        await _send('POST', '/login', {
          'email': email,
          'password': password,
          'device_name': 'mobile',
        }),
      );

  Future<(String, AppUser)> register(Map<String, String> fields) async =>
      _session(await _send('POST', '/register', fields));

  Future<void> logout() => _send('POST', '/logout');

  Future<AppUser> me() async =>
      AppUser.fromJson(_data(await _send('GET', '/me')));

  Future<List<Service>> services() async =>
      _list(await _send('GET', '/services'), Service.fromJson);

  Future<List<Report>> reports({ReportStatus? status, int? serviceId}) async {
    final query = Uri(
      queryParameters: {
        'per_page': '500',
        if (status != null) 'status': status.value,
        if (serviceId != null) 'service_id': '$serviceId',
      },
    ).query;
    return _list(await _send('GET', '/reports?$query'), Report.fromJson);
  }

  Future<List<Report>> myReports() async =>
      _list(await _send('GET', '/my-reports?per_page=500'), Report.fromJson);

  Future<Report> report(int id) async =>
      Report.fromJson(_data(await _send('GET', '/reports/$id')));

  Future<Report> upvote(int id) async =>
      Report.fromJson(_data(await _send('POST', '/reports/$id/upvote')));

  /// Throws a [DuplicateReportException] unless [confirmDuplicate] is set.
  Future<Report> submit(
    NewReport report, {
    bool confirmDuplicate = false,
  }) async {
    final request =
        http.MultipartRequest('POST', Uri.parse('$_baseUrl/reports'))
          ..fields.addAll({
            'title': report.title,
            'description': report.description,
            'address': report.address,
            'service_id': '${report.serviceId}',
            'latitude': report.latitude.toStringAsFixed(7),
            'longitude': report.longitude.toStringAsFixed(7),
            'confirm_duplicate': confirmDuplicate ? '1' : '0',
          })
          ..files.add(
            http.MultipartFile.fromBytes(
              'image',
              report.photo,
              filename: 'photo.${report.photoType}',
              contentType: MediaType('image', report.photoType),
            ),
          );
    return Report.fromJson(_data(await _execute(request, _uploadTimeout)));
  }

  Future<(List<AppNotification>, int)> notifications() async {
    final body = await _send('GET', '/notifications');
    return (_list(body, AppNotification.fromJson), body['unread_count'] as int);
  }

  Future<void> markNotificationRead(String id) =>
      _send('POST', '/notifications/$id/read');

  Future<void> markAllNotificationsRead() =>
      _send('POST', '/notifications/read-all');

  /// Address suggestion from OpenStreetMap, or null when none is available.
  Future<String?> addressAt(double latitude, double longitude) async {
    final uri = Uri.https('nominatim.openstreetmap.org', '/reverse', {
      'format': 'jsonv2',
      'zoom': '17',
      'lat': '$latitude',
      'lon': '$longitude',
      'accept-language': language,
    });
    try {
      final response = await _client
          .get(uri, headers: {'User-Agent': '${AppConfig.packageName}/1.0'})
          .timeout(_timeout);
      if (response.statusCode != 200) return null;
      final body = jsonDecode(utf8.decode(response.bodyBytes));
      final name = (body as Map<String, dynamic>)['display_name'] as String?;
      return name != null && name.length > 255 ? name.substring(0, 255) : name;
    } on Exception {
      return null;
    }
  }

  Future<Map<String, dynamic>> _send(
    String method,
    String path, [
    Map<String, dynamic>? body,
  ]) {
    final request = http.Request(method, Uri.parse('$_baseUrl$path'));
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }
    return _execute(request, _timeout);
  }

  Future<Map<String, dynamic>> _execute(
    http.BaseRequest request,
    Duration timeout,
  ) async {
    final sentToken = token;
    request.headers.addAll({
      'Accept': 'application/json',
      'Accept-Language': language,
      if (sentToken != null) 'Authorization': 'Bearer $sentToken',
    });

    final http.Response response;
    final dynamic body;
    try {
      response = await http.Response.fromStream(await _client.send(request))
          .timeout(timeout);
      body = response.bodyBytes.isEmpty
          ? <String, dynamic>{}
          : jsonDecode(utf8.decode(response.bodyBytes));
    } on FormatException {
      // For example an HTML error page from a proxy.
      throw const ApiException(translationKey: 'errorServer');
    } on Exception {
      throw const ApiException(translationKey: 'errorNetwork');
    }

    final code = response.statusCode;
    final json = body is Map<String, dynamic> ? body : <String, dynamic>{};
    if (code < 400) return json;

    if (code == 401 && sentToken != null && sentToken == token) {
      onSessionExpired?.call();
    }
    if (code == 409 && json['duplicate_warning'] == true) {
      throw DuplicateReportException(
        Report.fromJson(json['nearby_report'] as Map<String, dynamic>),
        json['distance_m'] as int,
      );
    }
    throw ApiException(
      statusCode: code,
      message: code < 500 && code != 429 && code != 404 && code != 413
          ? _firstError(json)
          : null,
      translationKey: switch (code) {
        404 => 'errorNotFound',
        413 => 'errorTooLarge',
        429 => 'errorTooMany',
        _ => 'errorServer',
      },
    );
  }

  String? _firstError(Map<String, dynamic> json) {
    final errors = json['errors'];
    if (errors is Map<String, dynamic> && errors.isNotEmpty) {
      return (errors.values.first as List<dynamic>).first as String;
    }
    return json['message'] as String?;
  }

  Map<String, dynamic> _data(Map<String, dynamic> body) =>
      body['data'] as Map<String, dynamic>;

  List<T> _list<T>(
    Map<String, dynamic> body,
    T Function(Map<String, dynamic>) parse,
  ) => [
    for (final item in body['data'] as List<dynamic>)
      parse(item as Map<String, dynamic>),
  ];

  (String, AppUser) _session(Map<String, dynamic> body) => (
    body['token'] as String,
    AppUser.fromJson(body['user'] as Map<String, dynamic>),
  );
}
