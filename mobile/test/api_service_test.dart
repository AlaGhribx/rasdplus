import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:mobile/l10n/strings.dart';
import 'package:mobile/models/report.dart';
import 'package:mobile/services/api_service.dart';

import 'fixtures.dart';

final _newReport = NewReport(
  title: 'حفرة',
  description: 'خطيرة',
  address: '',
  serviceId: 2,
  latitude: 33.3683,
  longitude: 6.8674,
  photo: Uint8List.fromList([0xFF, 0xD8]),
  photoType: 'jpeg',
);

void main() {
  test('a report is read with its timeline', () async {
    final api = fakeApi({
      'GET /reports/7': (200, {'data': reportJson(withLogs: true)}),
    });
    final report = await api.report(7);

    expect(report.status, ReportStatus.inProgress);
    expect(report.service.name('fr'), 'Voirie');
    expect(report.logs.last.byMunicipality, isTrue);
    expect(report.logs.last.comment, 'Équipe envoyée');
  });

  test('requests carry the token and the language', () async {
    late http.Request sent;
    final api =
        ApiService(
            baseUrl: 'http://test/api',
            client: MockClient((request) async {
              sent = request;
              return http.Response('{"data": []}', 200);
            }),
          )
          ..token = 'secret'
          ..language = 'fr';
    await api.reports(status: ReportStatus.inProgress, serviceId: 3);

    expect(sent.headers['Authorization'], 'Bearer secret');
    expect(sent.headers['Accept-Language'], 'fr');
    expect(sent.url.queryParameters, containsPair('status', 'in_progress'));
    expect(sent.url.queryParameters, containsPair('service_id', '3'));
  });

  test('a report is sent as multipart with its photo', () async {
    late http.Request sent;
    final api = ApiService(
      baseUrl: 'http://test/api',
      client: MockClient((request) async {
        sent = request;
        return http.Response.bytes(
          utf8.encode(jsonEncode({'data': reportJson()})),
          201,
        );
      }),
    );
    await api.submit(_newReport);

    final body = latin1.decode(sent.bodyBytes);
    expect(sent.headers['content-type'], startsWith('multipart/form-data'));
    expect(body, contains('name="image"; filename="photo.jpeg"'));
    expect(body, contains('33.3683000'));
  });

  test('a nearby report is returned as a duplicate', () {
    final api = fakeApi({
      'POST /reports': (
        409,
        {
          'duplicate_warning': true,
          'distance_m': 12,
          'nearby_report': reportJson(),
        },
      ),
    });

    expect(
      api.submit(_newReport),
      throwsA(
        isA<DuplicateReportException>().having(
          (e) => e.distance,
          'distance',
          12,
        ),
      ),
    );
  });

  test('validation messages of the API are kept', () {
    final api = fakeApi({
      'POST /login': (
        422,
        {
          'message': 'x',
          'errors': {
            'email': ['E-mail incorrect.'],
          },
        },
      ),
    });

    expect(
      api.login('a@b.c', 'x'),
      throwsA(
        isA<ApiException>().having(
          (e) => e.message,
          'message',
          'E-mail incorrect.',
        ),
      ),
    );
  });

  test('an unreachable server is explained by the application', () {
    final api = ApiService(
      baseUrl: 'http://test/api',
      client: MockClient((_) => throw http.ClientException('down')),
    );

    expect(
      api.services(),
      throwsA(
        isA<ApiException>().having(
          (e) => e.translationKey,
          'key',
          'errorNetwork',
        ),
      ),
    );
  });

  test('a rejected token closes the session', () async {
    var expired = false;
    final api =
        fakeApi({
            'GET /me': (401, {'message': 'Unauthenticated.'}),
          })
          ..token = 'old'
          ..onSessionExpired = () => expired = true;

    await expectLater(api.me(), throwsA(isA<ApiException>()));
    expect(expired, isTrue);
  });

  test('every text exists in the three languages', () {
    for (final MapEntry(:key, :value) in strings.entries) {
      expect(value, hasLength(3), reason: key);
      expect(value.every((text) => text.isNotEmpty), isTrue, reason: key);
    }
  });
}
