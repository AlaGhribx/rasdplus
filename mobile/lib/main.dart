import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'l10n/strings.dart';
import 'providers/auth_provider.dart';
import 'providers/reports_provider.dart';
import 'providers/settings_provider.dart';
import 'screens/splash_screen.dart';
import 'services/api_service.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting();
  runApp(
    RasdPlusApp(
      api: ApiService(),
      preferences: await SharedPreferences.getInstance(),
    ),
  );
}

class RasdPlusApp extends StatelessWidget {
  const RasdPlusApp({super.key, required this.api, required this.preferences});

  final ApiService api;
  final SharedPreferences preferences;

  @override
  Widget build(BuildContext context) => MultiProvider(
    providers: [
      Provider.value(value: api),
      ChangeNotifierProvider(create: (_) => SettingsProvider(api, preferences)),
      ChangeNotifierProvider(create: (_) => AuthProvider(api, preferences)),
      ChangeNotifierProxyProvider<AuthProvider, ReportsProvider>(
        create: (_) => ReportsProvider(api),
        update: (_, auth, reports) => reports!..setUser(auth.user),
      ),
    ],
    child: Consumer<SettingsProvider>(
      builder: (_, settings, _) => MaterialApp(
        title: 'Rasd+',
        debugShowCheckedModeBanner: false,
        theme: buildTheme(settings.language),
        // The locale also decides the direction: right to left for Arabic.
        locale: settings.locale,
        supportedLocales: [for (final code in languages) Locale(code)],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        home: const SplashScreen(),
      ),
    ),
  );
}
