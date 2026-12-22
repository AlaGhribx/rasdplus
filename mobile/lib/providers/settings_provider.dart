import 'package:flutter/widgets.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../l10n/strings.dart';
import '../services/api_service.dart';

/// Language of the interface, kept between launches.
class SettingsProvider extends ChangeNotifier {
  SettingsProvider(this._api, this._preferences) {
    final stored = _preferences.getString(_key);
    languageChosen = languages.contains(stored);
    language = languageChosen ? stored! : languages.first;
    _api.language = language;
  }

  static const _key = 'language';

  final ApiService _api;
  final SharedPreferences _preferences;

  late String language;

  /// False until the first launch is completed.
  late bool languageChosen;

  Locale get locale => Locale(language);

  Future<void> setLanguage(String value) async {
    language = value;
    languageChosen = true;
    _api.language = value;
    notifyListeners();
    await _preferences.setString(_key, value);
  }
}

extension Translations on BuildContext {
  /// Translate and rebuild when the language changes. For use in `build`.
  String tr(String key, [Map<String, Object> values = const {}]) =>
      translate(watch<SettingsProvider>().language, key, values);

  /// Translate once. For use in callbacks.
  String trOnce(String key, [Map<String, Object> values = const {}]) =>
      translate(read<SettingsProvider>().language, key, values);

  String get language => watch<SettingsProvider>().language;

  String errorText(ApiException error) =>
      error.message ?? trOnce(error.translationKey ?? 'errorServer');
}
