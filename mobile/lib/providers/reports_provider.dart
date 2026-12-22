import 'dart:async';

import 'package:flutter/foundation.dart';

import '../config.dart';
import '../models/app_notification.dart';
import '../models/app_user.dart';
import '../models/report.dart';
import '../models/service.dart';
import '../services/api_service.dart';

/// Reports, services and notifications, refreshed while the application is open.
class ReportsProvider extends ChangeNotifier {
  ReportsProvider(this._api);

  final ApiService _api;

  List<Service> services = [];
  List<Report>? reports;
  List<Report>? mine;
  List<AppNotification>? notifications;
  int unread = 0;
  ApiException? error;
  ReportStatus? status;
  int? serviceId;

  Timer? _timer;
  AppUser? _user;
  int _request = 0;
  bool _disposed = false;

  /// Follow the signed-in account: its data must not survive a change of user.
  void setUser(AppUser? user) {
    if (user?.id == _user?.id) return;
    _user = user;
    mine = null;
    notifications = null;
    unread = 0;
    // The owner calls this while building, so listeners are told afterwards.
    if (_timer != null) scheduleMicrotask(refresh);
  }

  void startRefreshing() {
    if (_timer != null) return;
    _timer = Timer.periodic(AppConfig.refreshInterval, (_) => refresh());
    refresh();
  }

  void stopRefreshing() {
    _timer?.cancel();
    _timer = null;
  }

  Future<void> setFilters({ReportStatus? status, int? serviceId}) {
    this.status = status;
    this.serviceId = serviceId;
    reports = null;
    _notify();
    return refresh();
  }

  /// Data already on screen is kept when a refresh fails.
  Future<void> refresh() async {
    final request = ++_request;
    final user = _user;
    try {
      final results = await Future.wait([
        services.isEmpty ? _api.services() : Future.value(services),
        _api.reports(status: status, serviceId: serviceId),
        if (user != null) _api.myReports(),
      ]);
      final inbox = user == null ? null : await _api.notifications();
      // A more recent refresh started, with other filters or another account.
      if (request != _request) return;
      services = results[0] as List<Service>;
      reports = results[1] as List<Report>;
      if (user != null) mine = results[2] as List<Report>;
      if (inbox != null) {
        notifications = inbox.$1;
        unread = inbox.$2;
      }
      error = null;
    } on ApiException catch (failure) {
      if (request != _request) return;
      error = failure;
    }
    _notify();
  }

  Future<void> markRead(AppNotification notification) async {
    if (notification.isRead) return;
    await _api.markNotificationRead(notification.id);
    await refresh();
  }

  Future<void> markAllRead() async {
    await _api.markAllNotificationsRead();
    await refresh();
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    stopRefreshing();
    super.dispose();
  }
}
