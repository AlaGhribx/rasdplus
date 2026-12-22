import 'package:material_ui/material_ui.dart';

import 'models/report.dart';

// Brand kit "D-black-red": red and ink of the logo, and the lighter red it uses
// on black.
const brand = Color(0xFFE11D2E);
const brandBright = Color(0xFFFF3B4B);
const ink = Color(0xFF111111);
const grey = Color(0xFF525252);
const outline = Color(0xFFD4D4D4);

ThemeData buildTheme(String language) {
  final scheme = ColorScheme.fromSeed(
    seedColor: brand,
    // Neutral greys; red is kept for the main actions.
    dynamicSchemeVariant: DynamicSchemeVariant.monochrome,
    primary: brand,
    onPrimary: Colors.white,
    secondary: ink,
    onSecondary: Colors.white,
    surface: Colors.white,
  );
  const radius = BorderRadius.all(Radius.circular(10));

  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: const Color(0xFFFAFAFA),
    fontFamily: language == 'ar' ? 'Cairo' : 'Inter',
    // Reports can be written in the other script.
    fontFamilyFallback: const ['Cairo', 'Inter'],
    appBarTheme: const AppBarThemeData(
      backgroundColor: ink,
      foregroundColor: Colors.white,
    ),
    cardTheme: const CardThemeData(
      color: Colors.white,
      elevation: 0,
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(14)),
        side: BorderSide(color: Color(0xFFE5E5E5)),
      ),
    ),
    inputDecorationTheme: const InputDecorationThemeData(
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(borderRadius: radius),
      enabledBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: outline),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(64, 50),
        shape: const RoundedRectangleBorder(borderRadius: radius),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(64, 48),
        side: const BorderSide(color: outline),
        shape: const RoundedRectangleBorder(borderRadius: radius),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
}

/// Same colours and symbols as the web portal; never shown without a label.
extension StatusStyle on ReportStatus {
  Color get color => switch (this) {
    ReportStatus.received => const Color(0xFFE11D2E),
    ReportStatus.inProgress => const Color(0xFFF59E0B),
    ReportStatus.resolved => const Color(0xFF059669),
    ReportStatus.rejected => grey,
  };

  IconData get icon => switch (this) {
    ReportStatus.received => Icons.priority_high,
    ReportStatus.inProgress => Icons.more_horiz,
    ReportStatus.resolved => Icons.check,
    ReportStatus.rejected => Icons.close,
  };

  /// Readable on [color].
  Color get onColor => this == ReportStatus.inProgress ? ink : Colors.white;
}

/// Icon names stored by the API, shared with the web portal.
IconData serviceIcon(String name) => switch (name) {
  'lightbulb' => Icons.lightbulb_outline,
  'road' => Icons.construction,
  'trash' => Icons.delete_outline,
  'droplet' => Icons.water_drop_outlined,
  'tree' => Icons.park_outlined,
  'bus' => Icons.directions_bus_outlined,
  'building' => Icons.apartment,
  'shield' => Icons.gpp_maybe_outlined,
  _ => Icons.build_outlined,
};
