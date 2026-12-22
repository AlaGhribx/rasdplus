import 'package:material_ui/material_ui.dart';

import '../models/report.dart';
import '../screens/report_detail_screen.dart';
import '../theme.dart';
import 'common.dart';

class ReportCard extends StatelessWidget {
  const ReportCard(this.report, {super.key});

  final Report report;

  @override
  Widget build(BuildContext context) => Card(
    child: InkWell(
      onTap: () => Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => ReportDetailScreen(reportId: report.id),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: ReportPhoto(report.imageUrl, width: 84, height: 84),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 5,
                children: [
                  UserText(
                    report.title,
                    maxLines: 2,
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: ink,
                    ),
                  ),
                  ServiceLabel(report.service),
                  Wrap(
                    spacing: 10,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      StatusBadge(report.status),
                      Text(
                        formatDate(context, report.createdAt),
                        style: const TextStyle(fontSize: 12, color: grey),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
