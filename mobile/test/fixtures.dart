import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:mobile/services/api_service.dart';

const serviceJson = {
  'id': 2,
  'name_ar': 'الطرقات',
  'name_fr': 'Voirie',
  'name_en': 'Roads',
  'icon': 'road',
  'color': '#7C3AED',
};

const userJson = {
  'id': 1,
  'name': 'Amina Test',
  'email': 'citizen@rasdplus.dz',
  'role': 'citizen',
};

Map<String, dynamic> reportJson({bool withLogs = false}) => {
  'id': 7,
  'reference_code': 'RSD-2026-0007',
  'title': 'حفرة في الطريق',
  'description': 'خطر على الدراجات',
  'image_url': null,
  'latitude': 33.3624,
  'longitude': 6.8711,
  'address': 'Route de l’hôpital',
  'status': 'in_progress',
  'priority': 'high',
  'upvotes_count': 1,
  'has_upvoted': false,
  'is_mine': false,
  'service': serviceJson,
  'duplicate_of': null,
  'created_at': '2026-12-12T15:49:00.000000Z',
  'updated_at': '2026-12-13T03:49:00.000000Z',
  if (withLogs)
    'logs': [
      {
        'new_status': 'received',
        'created_at': '2026-12-12T15:49:00.000000Z',
        'author': {'name': 'Amina', 'role': 'citizen'},
      },
      {
        'new_status': 'in_progress',
        'created_at': '2026-12-13T03:49:00.000000Z',
        'comment': 'Équipe envoyée',
        'author': {'name': 'Samir', 'role': 'agent'},
      },
    ],
};

/// An API that answers from [routes], keyed by method and path.
ApiService fakeApi(
  Map<String, (int, Map<String, dynamic>)> routes,
) => ApiService(
  baseUrl: 'http://test/api',
  client: MockClient((request) async {
    final answer =
        routes['${request.method} ${request.url.path.replaceFirst('/api', '')}'];
    final (code, body) = answer ?? (404, <String, dynamic>{});
    return http.Response.bytes(utf8.encode(jsonEncode(body)), code);
  }),
);
