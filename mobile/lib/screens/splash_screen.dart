import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/settings_provider.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'home_screen.dart';

/// Restores the session, and asks for the language on the first launch.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  static const _minimumDisplay = Duration(milliseconds: 1200);

  late final bool _firstLaunch = !context
      .read<SettingsProvider>()
      .languageChosen;
  bool _ready = false;

  @override
  void initState() {
    super.initState();
    _prepare();
  }

  Future<void> _prepare() async {
    await Future.wait([
      context.read<AuthProvider>().restore(),
      Future<void>.delayed(_minimumDisplay),
    ]);
    if (!mounted) return;
    if (_firstLaunch) {
      setState(() => _ready = true);
    } else {
      _open();
    }
  }

  Future<void> _start() async {
    final settings = context.read<SettingsProvider>();
    // Records the choice even when the default language was kept.
    await settings.setLanguage(settings.language);
    if (mounted) _open();
  }

  void _open() => Navigator.of(context).pushReplacement(
    MaterialPageRoute<void>(builder: (_) => const HomeScreen()),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: ink,
    body: SafeArea(
      child: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const Logo(height: 84),
              const SizedBox(height: 20),
              const Text(
                'رصد بلس',
                style: TextStyle(
                  color: brandBright,
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  fontFamily: 'Cairo',
                ),
              ),
              const SizedBox(height: 14),
              Text(
                context.tr('tagline'),
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white70, fontSize: 16),
              ),
              const SizedBox(height: 44),
              if (_firstLaunch) ...[
                Text(
                  context.tr('chooseLanguage'),
                  style: const TextStyle(color: Colors.white70),
                ),
                const SizedBox(height: 12),
                const LanguageToggle(),
                const SizedBox(height: 28),
                FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: brand,
                    foregroundColor: Colors.white,
                    minimumSize: const Size(220, 52),
                  ),
                  onPressed: _ready ? _start : null,
                  child: Text(context.tr('start')),
                ),
              ] else
                const CircularProgressIndicator(color: brandBright),
            ],
          ),
        ),
      ),
    ),
  );
}
