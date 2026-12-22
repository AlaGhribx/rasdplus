import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/app_user.dart';
import '../services/api_service.dart';

/// Signed-in account and its Sanctum token.
class AuthProvider extends ChangeNotifier {
  AuthProvider(this._api, this._preferences) {
    _api.onSessionExpired = _forget;
  }

  static const _key = 'token';

  final ApiService _api;
  final SharedPreferences _preferences;

  AppUser? user;

  bool get isSignedIn => user != null;

  /// Reopen the session of the previous launch. Without network the token is
  /// kept, so the next launch can try again.
  Future<void> restore() async {
    final token = _preferences.getString(_key);
    if (token == null) return;
    _api.token = token;
    try {
      user = await _api.me();
      notifyListeners();
    } on ApiException {
      _api.token = null;
    }
  }

  Future<void> login(String email, String password) async =>
      _open(await _api.login(email, password));

  Future<void> register(Map<String, String> fields) async =>
      _open(await _api.register(fields));

  Future<void> logout() async {
    try {
      await _api.logout();
    } on ApiException {
      // The local session is closed even when the server cannot be reached.
    }
    _forget();
  }

  Future<void> _open((String, AppUser) session) async {
    final (token, account) = session;
    _api.token = token;
    user = account;
    notifyListeners();
    await _preferences.setString(_key, token);
  }

  void _forget() {
    _api.token = null;
    user = null;
    _preferences.remove(_key);
    notifyListeners();
  }
}
