import 'service.dart';

enum ReportStatus {
  received('received'),
  inProgress('in_progress'),
  resolved('resolved'),
  rejected('rejected');

  const ReportStatus(this.value);

  /// Value used by the API and by the translation keys.
  final String value;

  static ReportStatus parse(String value) =>
      values.firstWhere((status) => status.value == value);

  bool get isOpen => this == received || this == inProgress;
}

/// One step of the timeline.
class ReportLog {
  const ReportLog({
    required this.status,
    required this.createdAt,
    this.comment,
    this.photoUrl,
    this.authorName,
    this.byMunicipality = false,
  });

  factory ReportLog.fromJson(Map<String, dynamic> json) {
    final author = json['author'] as Map<String, dynamic>?;
    return ReportLog(
      status: ReportStatus.parse(json['new_status'] as String),
      createdAt: DateTime.parse(json['created_at'] as String).toLocal(),
      comment: json['comment'] as String?,
      photoUrl: json['resolution_image_url'] as String?,
      authorName: author?['name'] as String?,
      byMunicipality: author != null && author['role'] != 'citizen',
    );
  }

  final ReportStatus status;
  final DateTime createdAt;
  final String? comment;
  final String? photoUrl;
  final String? authorName;
  final bool byMunicipality;
}

class Report {
  const Report({
    required this.id,
    required this.reference,
    required this.title,
    required this.description,
    required this.latitude,
    required this.longitude,
    required this.status,
    required this.priority,
    required this.service,
    required this.createdAt,
    required this.updatedAt,
    required this.upvotes,
    required this.hasUpvoted,
    required this.isMine,
    this.imageUrl,
    this.address,
    this.duplicateOf,
    this.logs = const [],
  });

  factory Report.fromJson(Map<String, dynamic> json) => Report(
    id: json['id'] as int,
    reference: json['reference_code'] as String,
    title: json['title'] as String,
    description: json['description'] as String,
    latitude: (json['latitude'] as num).toDouble(),
    longitude: (json['longitude'] as num).toDouble(),
    status: ReportStatus.parse(json['status'] as String),
    priority: json['priority'] as String,
    service: Service.fromJson(json['service'] as Map<String, dynamic>),
    createdAt: DateTime.parse(json['created_at'] as String).toLocal(),
    updatedAt: DateTime.parse(json['updated_at'] as String).toLocal(),
    upvotes: json['upvotes_count'] as int,
    hasUpvoted: json['has_upvoted'] as bool,
    isMine: json['is_mine'] as bool,
    imageUrl: json['image_url'] as String?,
    address: json['address'] as String?,
    duplicateOf:
        (json['duplicate_of'] as Map<String, dynamic>?)?['reference_code']
            as String?,
    logs: [
      for (final log in json['logs'] as List<dynamic>? ?? const [])
        ReportLog.fromJson(log as Map<String, dynamic>),
    ],
  );

  final int id;
  final String reference;
  final String title;
  final String description;
  final double latitude;
  final double longitude;
  final ReportStatus status;
  final String priority;
  final Service service;
  final DateTime createdAt;
  final DateTime updatedAt;
  final int upvotes;
  final bool hasUpvoted;
  final bool isMine;
  final String? imageUrl;
  final String? address;
  final String? duplicateOf;
  final List<ReportLog> logs;
}
