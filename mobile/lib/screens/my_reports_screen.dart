import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/reports_provider.dart';
import '../providers/settings_provider.dart';
import '../widgets/common.dart';
import '../widgets/report_card.dart';
import 'auth_screen.dart';

class MyReportsScreen extends StatelessWidget {
  const MyReportsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    if (!context.watch<AuthProvider>().isSignedIn) return const SignInNotice();
    final provider = context.watch<ReportsProvider>();
    final reports = provider.mine;

    if (reports == null) {
      return provider.error == null
          ? const Center(child: CircularProgressIndicator())
          : Notice(
              icon: Icons.cloud_off,
              text: context.errorText(provider.error!),
              action: context.tr('retry'),
              onAction: provider.refresh,
            );
    }
    if (reports.isEmpty) {
      return Notice(
        icon: Icons.assignment_outlined,
        text: context.tr('mineEmpty'),
      );
    }
    return RefreshIndicator(
      onRefresh: provider.refresh,
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 96),
        itemCount: reports.length,
        separatorBuilder: (_, _) => const SizedBox(height: 10),
        itemBuilder: (_, index) => ReportCard(reports[index]),
      ),
    );
  }
}

class SignInNotice extends StatelessWidget {
  const SignInNotice({super.key});

  @override
  Widget build(BuildContext context) => Notice(
    icon: Icons.lock_outline,
    text: context.tr('loginNeeded'),
    action: context.tr('login'),
    onAction: () => ensureSignedIn(context),
  );
}
