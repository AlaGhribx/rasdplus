import 'package:flutter_svg/flutter_svg.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../l10n/strings.dart';
import '../models/report.dart';
import '../models/service.dart';
import '../providers/settings_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';

/// Wordmark of the brand kit: black and red, or all white on dark surfaces.
///
/// In these copies the slant of the "+" is a matrix, because flutter_svg draws
/// the `skewX` of the original files at a wrong angle.
class Logo extends StatelessWidget {
  const Logo({super.key, this.height = 30, this.onDark = true});

  final double height;
  final bool onDark;

  @override
  Widget build(BuildContext context) => SvgPicture.asset(
    onDark ? 'assets/images/logo_dark.svg' : 'assets/images/logo.svg',
    height: height,
    semanticsLabel: 'Rasd+',
  );
}

class LanguageToggle extends StatelessWidget {
  const LanguageToggle({super.key});

  @override
  Widget build(BuildContext context) => SegmentedButton<String>(
    showSelectedIcon: false,
    style: SegmentedButton.styleFrom(
      foregroundColor: Colors.white,
      selectedForegroundColor: ink,
      selectedBackgroundColor: Colors.white,
      side: const BorderSide(color: Colors.white54),
    ),
    segments: [
      for (final code in languages)
        ButtonSegment(value: code, label: Text(languageNames[code]!)),
    ],
    selected: {context.language},
    onSelectionChanged: (selection) =>
        context.read<SettingsProvider>().setLanguage(selection.first),
  );
}

/// Compact language choice for the application bar.
class LanguageMenu extends StatelessWidget {
  const LanguageMenu({super.key});

  @override
  Widget build(BuildContext context) => PopupMenuButton<String>(
    icon: const Icon(Icons.language),
    tooltip: context.tr('language'),
    initialValue: context.language,
    onSelected: context.read<SettingsProvider>().setLanguage,
    itemBuilder: (_) => [
      for (final code in languages)
        PopupMenuItem(value: code, child: Text(languageNames[code]!)),
    ],
  );
}

class StatusBadge extends StatelessWidget {
  const StatusBadge(this.status, {super.key});

  final ReportStatus status;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    decoration: BoxDecoration(
      color: status.color.withValues(alpha: 0.12),
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: status.color.withValues(alpha: 0.5)),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(status.icon, size: 14, color: ink),
        const SizedBox(width: 6),
        Text(
          context.tr('status_${status.value}'),
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: ink,
          ),
        ),
      ],
    ),
  );
}

class ServiceLabel extends StatelessWidget {
  const ServiceLabel(this.service, {super.key});

  final Service service;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Icon(serviceIcon(service.icon), size: 16, color: Color(service.color)),
      const SizedBox(width: 6),
      Flexible(
        child: Text(
          service.name(context.language),
          style: const TextStyle(fontSize: 13, color: grey),
        ),
      ),
    ],
  );
}

/// Text written by a person: its own script decides the reading order, while
/// the alignment follows the interface.
class UserText extends StatelessWidget {
  const UserText(this.text, {super.key, this.style, this.maxLines});

  final String text;
  final TextStyle? style;
  final int? maxLines;

  static final _arabic = RegExp(r'[\u0600-\u06FF]');
  static final _letter = RegExp(r'[A-Za-zÀ-ÿ\u0600-\u06FF]');

  @override
  Widget build(BuildContext context) {
    final first = _letter.firstMatch(text)?.group(0) ?? '';
    return Text(
      text,
      style: style,
      maxLines: maxLines,
      overflow: maxLines == null ? null : TextOverflow.ellipsis,
      textDirection: _arabic.hasMatch(first)
          ? TextDirection.rtl
          : TextDirection.ltr,
      textAlign: Directionality.of(context) == TextDirection.rtl
          ? TextAlign.right
          : TextAlign.left,
    );
  }
}

class ReportPhoto extends StatelessWidget {
  const ReportPhoto(this.url, {super.key, this.width, this.height});

  final String? url;
  final double? width;
  final double? height;

  @override
  Widget build(BuildContext context) {
    final placeholder = Container(
      width: width,
      height: height,
      color: const Color(0xFFE5E5E5),
      child: const Icon(Icons.image_outlined, color: grey),
    );
    if (url == null) return placeholder;
    return Image.network(
      url!,
      // Lists shift when a report is added: never reuse the image of another one.
      key: ValueKey(url),
      width: width,
      height: height,
      fit: BoxFit.cover,
      // In a browser, photos come from a host without CORS headers.
      webHtmlElementStrategy: WebHtmlElementStrategy.fallback,
      errorBuilder: (_, _, _) => placeholder,
    );
  }
}

/// Error or empty state, with an optional action.
class Notice extends StatelessWidget {
  const Notice({
    super.key,
    required this.icon,
    required this.text,
    this.action,
    this.onAction,
  });

  final IconData icon;
  final String text;
  final String? action;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 44, color: grey),
          const SizedBox(height: 14),
          Text(text, textAlign: TextAlign.center),
          if (action != null) ...[
            const SizedBox(height: 18),
            FilledButton(onPressed: onAction, child: Text(action!)),
          ],
        ],
      ),
    ),
  );
}

String formatDate(BuildContext context, DateTime date, {bool time = false}) {
  final format = DateFormat.yMMMd(
    // Algerian Arabic uses the digits 0-9.
    context.language == 'ar' ? 'ar_DZ' : context.language,
  );
  return (time ? format.add_Hm() : format).format(date);
}

void showMessage(BuildContext context, String message) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(message)));
}

void showError(BuildContext context, ApiException error) =>
    showMessage(context, context.errorText(error));
