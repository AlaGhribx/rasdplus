import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../models/app_notification.dart';
import '../providers/auth_provider.dart';
import '../providers/reports_provider.dart';
import '../providers/settings_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'my_reports_screen.dart';
import 'report_detail_screen.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  Future<void> _open(BuildContext context, AppNotification item) async {
    final provider = context.read<ReportsProvider>();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ReportDetailScreen(reportId: item.reportId),
      ),
    );
    try {
      await provider.markRead(item);
    } on ApiException {
      // It simply stays unread until the next opening.
    }
  }

  Future<void> _markAll(BuildContext context) async {
    try {
      await context.read<ReportsProvider>().markAllRead();
    } on ApiException catch (error) {
      if (context.mounted) showError(context, error);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!context.watch<AuthProvider>().isSignedIn) return const SignInNotice();
    final provider = context.watch<ReportsProvider>();
    final items = provider.notifications ?? const [];
    if (items.isEmpty) {
      return Notice(
        icon: Icons.notifications_none,
        text: context.tr('notificationsEmpty'),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        if (provider.unread > 0)
          TextButton(
            onPressed: () => _markAll(context),
            child: Text(context.tr('markAllRead')),
          ),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.only(bottom: 96),
            itemCount: items.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (_, index) {
              final item = items[index];
              final status = context.tr('status_${item.status.value}');
              return ListTile(
                tileColor: item.isRead ? null : const Color(0xFFF5F5F5),
                leading: CircleAvatar(
                  backgroundColor: item.status.color,
                  child: Icon(item.status.icon, color: item.status.onColor),
                ),
                title: Text(
                  item.kind == 'new_report'
                      ? context.tr('notifNew')
                      : context.tr('notifStatus', {'status': status}),
                  style: TextStyle(
                    fontWeight: item.isRead ? FontWeight.w400 : FontWeight.w700,
                  ),
                ),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    UserText(item.title, maxLines: 1),
                    Text(
                      formatDate(context, item.createdAt, time: true),
                      style: const TextStyle(fontSize: 12, color: grey),
                    ),
                  ],
                ),
                onTap: () => _open(context, item),
              );
            },
          ),
        ),
      ],
    );
  }
}
