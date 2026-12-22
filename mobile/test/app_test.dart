import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mobile/main.dart';
import 'package:mobile/screens/home_screen.dart';
import 'package:mobile/widgets/report_card.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fixtures.dart';

Future<void> _launch(WidgetTester tester, Map<String, Object> stored) async {
  SharedPreferences.setMockInitialValues(stored);
  await initializeDateFormatting();
  // A small phone, where overflowing layouts fail the test.
  tester.view.physicalSize = const Size(360, 720);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    RasdPlusApp(
      preferences: await SharedPreferences.getInstance(),
      api: fakeApi({
        'GET /me': (200, {'data': userJson}),
        'POST /login': (200, {'token': 'abc', 'user': userJson}),
        'GET /services': (
          200,
          {
            'data': [serviceJson],
          },
        ),
        'GET /reports': (
          200,
          {
            'data': [reportJson()],
          },
        ),
        'GET /my-reports': (
          200,
          {
            'data': [reportJson()],
          },
        ),
        'GET /reports/7': (200, {'data': reportJson(withLogs: true)}),
        'GET /notifications': (200, {'data': <Object>[], 'unread_count': 0}),
      }),
    ),
  );
  await _settle(tester);
}

/// `pumpAndSettle` never ends here, because the screens refresh periodically.
Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 8; i++) {
    await tester.pump(const Duration(milliseconds: 250));
  }
}

/// Dispose the screens so that their timers stop.
Future<void> _close(WidgetTester tester) => tester.pumpWidget(const SizedBox());

TextDirection _direction(WidgetTester tester, Finder finder) =>
    Directionality.of(tester.element(finder));

void main() {
  testWidgets(
    'the first launch asks for the language and follows its direction',
    (tester) async {
      await _launch(tester, {});
      expect(find.text('اختر اللغة'), findsOneWidget);
      expect(_direction(tester, find.text('ابدأ')), TextDirection.rtl);

      await tester.tap(find.text('Français'));
      await _settle(tester);
      expect(_direction(tester, find.text('Commencer')), TextDirection.ltr);

      await tester.tap(find.text('Commencer'));
      await _settle(tester);
      expect(find.byType(HomeScreen), findsOneWidget);
      expect(find.text('Mes signalements'), findsOneWidget);
      await _close(tester);
    },
  );

  testWidgets('a citizen signs in with a demo account and follows a report', (
    tester,
  ) async {
    await _launch(tester, {'language': 'en'});
    await tester.tap(find.byTooltip('Sign in'));
    await _settle(tester);
    await tester.ensureVisible(find.text('Citizen 1'));
    await tester.tap(find.text('Citizen 1'));
    await _settle(tester);

    await tester.tap(find.text('My reports'));
    await _settle(tester);
    await tester.tap(find.byType(ReportCard));
    await _settle(tester);
    expect(find.text('RSD-2026-0007'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Équipe envoyée'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Équipe envoyée'), findsOneWidget);
    await _close(tester);
  });

  testWidgets('the session is restored and the list fits in Arabic', (
    tester,
  ) async {
    await _launch(tester, {'language': 'ar', 'token': 'abc'});
    expect(find.byTooltip('تسجيل الخروج'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.view_list_outlined));
    await _settle(tester);
    expect(find.text('حفرة في الطريق'), findsWidgets);
    await _close(tester);
  });
}
