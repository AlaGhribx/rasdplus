import 'dart:async';

import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../models/report.dart';
import '../providers/auth_provider.dart';
import '../providers/reports_provider.dart';
import '../providers/settings_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/report_map.dart';
import 'auth_screen.dart';

/// Photo, details and timeline with the answers of the municipality.
class ReportDetailScreen extends StatefulWidget {
  const ReportDetailScreen({super.key, required this.reportId});

  final int reportId;

  @override
  State<ReportDetailScreen> createState() => _ReportDetailScreenState();
}

class _ReportDetailScreenState extends State<ReportDetailScreen> {
  late final ApiService _api = context.read<ApiService>();
  late final Timer _timer;
  Report? _report;
  ApiException? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
    _timer = Timer.periodic(AppConfig.refreshInterval, (_) => _load());
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final report = await _api.report(widget.reportId);
      if (mounted) {
        setState(() {
          _report = report;
          _error = null;
        });
      }
    } on ApiException catch (error) {
      if (mounted) setState(() => _error = error);
    }
  }

  Future<void> _upvote() async {
    if (!await ensureSignedIn(context) || !mounted) return;
    setState(() => _busy = true);
    try {
      final report = await _api.upvote(widget.reportId);
      if (!mounted) return;
      setState(() => _report = report);
      context.read<ReportsProvider>().refresh();
    } on ApiException catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final report = _report;
    return Scaffold(
      appBar: AppBar(
        title: Text(report?.reference ?? '', textDirection: TextDirection.ltr),
      ),
      body: report != null
          ? RefreshIndicator(onRefresh: _load, child: _content(report))
          : _error != null
          ? Notice(
              icon: Icons.cloud_off,
              text: context.errorText(_error!),
              action: context.tr('retry'),
              onAction: _load,
            )
          : const Center(child: CircularProgressIndicator()),
    );
  }

  Widget _content(Report report) {
    final user = context.watch<AuthProvider>().user;
    final canConfirm =
        report.status.isOpen && !report.isMine && (user?.isCitizen ?? true);
    final position = LatLng(report.latitude, report.longitude);

    return ListView(
      children: [
        ReportPhoto(report.imageUrl, height: 230, width: double.infinity),
        Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 14,
            children: [
              UserText(
                report.title,
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w700,
                  color: ink,
                ),
              ),
              Wrap(
                spacing: 12,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  StatusBadge(report.status),
                  Text(
                    context.tr('confirmations', {'n': report.upvotes}),
                    style: const TextStyle(color: grey),
                  ),
                ],
              ),
              UserText(report.description),
              if (canConfirm)
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: brand,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: _busy || report.hasUpvoted ? null : _upvote,
                  icon: const Icon(Icons.thumb_up_outlined),
                  label: Text(
                    context.tr(report.hasUpvoted ? 'upvoted' : 'upvote'),
                  ),
                ),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    spacing: 10,
                    children: [
                      _Fact('service', child: ServiceLabel(report.service)),
                      _Fact(
                        'priority',
                        text: context.tr('priority_${report.priority}'),
                      ),
                      _Fact(
                        'date',
                        text: formatDate(context, report.createdAt),
                      ),
                      if (report.address != null)
                        _Fact('address', child: UserText(report.address!)),
                      if (report.duplicateOf != null)
                        _Fact('duplicateOf', text: report.duplicateOf),
                    ],
                  ),
                ),
              ),
              Card(
                child: SizedBox(
                  height: 170,
                  child: FlutterMap(
                    options: MapOptions(
                      initialCenter: position,
                      initialZoom: 16,
                      interactionOptions: const InteractionOptions(
                        flags: InteractiveFlag.none,
                      ),
                    ),
                    children: mapLayers([
                      MarkerLayer(
                        markers: [
                          Marker(
                            point: position,
                            width: 46,
                            height: 46,
                            alignment: Alignment.topCenter,
                            child: MapPin(
                              color: report.status.color,
                              icon: report.status.icon,
                              iconColor: report.status.onColor,
                            ),
                          ),
                        ],
                      ),
                    ]),
                  ),
                ),
              ),
              Text(
                context.tr('timeline'),
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: ink,
                ),
              ),
              for (final (index, log) in report.logs.indexed)
                _TimelineStep(log, isLast: index == report.logs.length - 1),
            ],
          ),
        ),
      ],
    );
  }
}

class _Fact extends StatelessWidget {
  const _Fact(this.label, {this.text, this.child});

  final String label;
  final String? text;
  final Widget? child;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      SizedBox(
        width: 110,
        child: Text(
          context.tr(label),
          style: const TextStyle(color: grey, fontSize: 13),
        ),
      ),
      Expanded(child: child ?? Text(text!)),
    ],
  );
}

class _TimelineStep extends StatelessWidget {
  const _TimelineStep(this.log, {required this.isLast});

  final ReportLog log;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    final author = log.authorName;
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          Column(
            children: [
              CircleAvatar(
                radius: 15,
                backgroundColor: log.status.color,
                child: Icon(
                  log.status.icon,
                  size: 18,
                  color: log.status.onColor,
                ),
              ),
              if (!isLast) Expanded(child: Container(width: 2, color: outline)),
            ],
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 4,
              children: [
                Text(
                  context.tr('status_${log.status.value}'),
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    color: ink,
                  ),
                ),
                Text(
                  [
                    formatDate(context, log.createdAt, time: true),
                    if (author != null)
                      context.tr(
                        log.byMunicipality ? 'municipality' : 'citizen',
                      ),
                  ].join(' · '),
                  style: const TextStyle(fontSize: 12, color: grey),
                ),
                if (log.comment != null)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF5F5F5),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: UserText(log.comment!),
                  ),
                if (log.photoUrl != null) ...[
                  Text(
                    context.tr('afterPhoto'),
                    style: const TextStyle(fontSize: 12, color: grey),
                  ),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: ReportPhoto(
                      log.photoUrl,
                      height: 150,
                      width: double.infinity,
                    ),
                  ),
                ],
                const SizedBox(height: 10),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
