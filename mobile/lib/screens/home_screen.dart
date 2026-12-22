import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/report.dart';
import '../providers/auth_provider.dart';
import '../providers/reports_provider.dart';
import '../providers/settings_provider.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/report_card.dart';
import '../widgets/report_map.dart';
import 'auth_screen.dart';
import 'my_reports_screen.dart';
import 'new_report_screen.dart';
import 'notifications_screen.dart';
import 'report_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  late final ReportsProvider _reports = context.read<ReportsProvider>();
  int _tab = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _reports.startRefreshing();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _reports.stopRefreshing();
    super.dispose();
  }

  /// No network traffic while the application is in the background.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _reports.startRefreshing();
    } else if (state == AppLifecycleState.paused) {
      _reports.stopRefreshing();
    }
  }

  Future<void> _newReport() async {
    if (!await ensureSignedIn(context) || !mounted) return;
    final sent = await Navigator.of(context)
        .push<bool>(MaterialPageRoute(builder: (_) => const NewReportScreen()));
    if (sent ?? false) {
      setState(() => _tab = 1);
      await _reports.refresh();
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final unread = context.select<ReportsProvider, int>(
      (reports) => reports.unread,
    );

    return Scaffold(
      appBar: AppBar(
        title: const Logo(),
        actions: [
          const LanguageMenu(),
          IconButton(
            tooltip: context.tr(auth.isSignedIn ? 'logout' : 'login'),
            icon: Icon(auth.isSignedIn ? Icons.logout : Icons.login),
            onPressed: auth.isSignedIn
                ? auth.logout
                : () => ensureSignedIn(context),
          ),
        ],
      ),
      body: IndexedStack(
        index: _tab,
        children: const [_Feed(), MyReportsScreen(), NotificationsScreen()],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _newReport,
        backgroundColor: brand,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_location_alt_outlined),
        label: Text(context.tr('newReport')),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (index) => setState(() => _tab = index),
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.map_outlined),
            label: context.tr('tabMap'),
          ),
          NavigationDestination(
            icon: const Icon(Icons.assignment_outlined),
            label: context.tr('tabMine'),
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: unread > 0,
              label: Text('$unread'),
              child: const Icon(Icons.notifications_outlined),
            ),
            label: context.tr('tabNotifications'),
          ),
        ],
      ),
    );
  }
}

/// Reports of the neighbourhood, as a map or as a list.
class _Feed extends StatefulWidget {
  const _Feed();

  @override
  State<_Feed> createState() => _FeedState();
}

class _FeedState extends State<_Feed> {
  bool _asList = false;

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<ReportsProvider>();
    final reports = provider.reports;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
          child: Row(
            spacing: 8,
            children: [
              SegmentedButton<bool>(
                showSelectedIcon: false,
                segments: [
                  ButtonSegment(
                    value: false,
                    icon: const Icon(Icons.map_outlined),
                    tooltip: context.tr('map'),
                  ),
                  ButtonSegment(
                    value: true,
                    icon: const Icon(Icons.view_list_outlined),
                    tooltip: context.tr('list'),
                  ),
                ],
                selected: {_asList},
                onSelectionChanged: (selection) =>
                    setState(() => _asList = selection.first),
              ),
              Expanded(
                child: _Filter<ReportStatus?>(
                  value: provider.status,
                  options: {
                    null: context.tr('allStatuses'),
                    for (final status in ReportStatus.values)
                      status: context.tr('status_${status.value}'),
                  },
                  onChanged: (status) => provider.setFilters(
                    status: status,
                    serviceId: provider.serviceId,
                  ),
                ),
              ),
              Expanded(
                child: _Filter<int?>(
                  value: provider.serviceId,
                  options: {
                    null: context.tr('allServices'),
                    for (final service in provider.services)
                      service.id: service.name(context.language),
                  },
                  onChanged: (id) => provider.setFilters(
                    status: provider.status,
                    serviceId: id,
                  ),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: reports == null && provider.error != null
              ? Notice(
                  icon: Icons.cloud_off,
                  text: context.errorText(provider.error!),
                  action: context.tr('retry'),
                  onAction: provider.refresh,
                )
              : _asList
              ? _list(provider, reports)
              : ReportMap(
                  reports: reports ?? const [],
                  onSelect: (report) => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => ReportDetailScreen(reportId: report.id),
                    ),
                  ),
                ),
        ),
      ],
    );
  }

  Widget _list(ReportsProvider provider, List<Report>? reports) {
    if (reports == null) {
      return const Center(child: CircularProgressIndicator());
    }
    if (reports.isEmpty) {
      return Notice(icon: Icons.search_off, text: context.tr('noResults'));
    }
    return RefreshIndicator(
      onRefresh: provider.refresh,
      child: ListView.separated(
        // Room for the floating button.
        padding: const EdgeInsets.fromLTRB(12, 4, 12, 96),
        itemCount: reports.length,
        separatorBuilder: (_, _) => const SizedBox(height: 10),
        itemBuilder: (_, index) => ReportCard(reports[index]),
      ),
    );
  }
}

class _Filter<T> extends StatelessWidget {
  const _Filter({
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final T value;
  final Map<T, String> options;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) => DropdownButtonHideUnderline(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: outline),
        borderRadius: BorderRadius.circular(10),
      ),
      child: DropdownButton<T>(
        isExpanded: true,
        value: value,
        items: [
          for (final MapEntry(:key, value: label) in options.entries)
            DropdownMenuItem(
              value: key,
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13),
              ),
            ),
        ],
        onChanged: (selected) => onChanged(selected as T),
      ),
    ),
  );
}
