import 'package:flutter/foundation.dart';

/// Where the Laravel API is reachable from.
///
/// * Android emulator: `10.0.2.2` is the computer that runs the emulator.
/// * Physical phone: put the Wi-Fi address of the computer in [lanApiUrl], set
///   [usePhysicalDevice] to true, and start Laravel with
///   `php artisan serve --host=0.0.0.0`.
/// * Hosted API: `flutter build apk --dart-define=API_URL=https://example.dz/api`.
class AppConfig {
  static const emulatorApiUrl = 'http://10.0.2.2:8000/api';
  static const lanApiUrl = 'http://192.168.1.100:8000/api';
  static const usePhysicalDevice = false;

  static const _customApiUrl = String.fromEnvironment('API_URL');

  /// Demo accounts on the login screen: `--dart-define=DEMO_LOGIN=false` hides them.
  static const demoLogin = bool.fromEnvironment(
    'DEMO_LOGIN',
    defaultValue: true,
  );

  static String get apiUrl {
    if (_customApiUrl != '') return _customApiUrl;
    if (kIsWeb) return 'http://localhost:8000/api';
    return usePhysicalDevice ? lanApiUrl : emulatorApiUrl;
  }

  /// Sent to the OpenStreetMap servers, which refuse anonymous applications.
  static const packageName = 'dz.rasdplus.mobile';

  static const mapTiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  static const elOuedLatitude = 33.3683;
  static const elOuedLongitude = 6.8674;
  static const refreshInterval = Duration(seconds: 20);
}
