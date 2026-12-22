import 'report.dart';

class AppNotification {
  const AppNotification({
    required this.id,
    required this.kind,
    required this.reportId,
    required this.reference,
    required this.title,
    required this.status,
    required this.createdAt,
    required this.isRead,
  });

  factory AppNotification.fromJson(Map<String, dynamic> json) =>
      AppNotification(
        id: json['id'] as String,
        kind: json['kind'] as String,
        reportId: json['report_id'] as int,
        reference: json['reference_code'] as String,
        title: json['title'] as String,
        status: ReportStatus.parse(json['status'] as String),
        createdAt: DateTime.parse(json['created_at'] as String).toLocal(),
        isRead: json['read_at'] != null,
      );

  final String id;
  final String kind;
  final int reportId;
  final String reference;
  final String title;
  final ReportStatus status;
  final DateTime createdAt;
  final bool isRead;
}
