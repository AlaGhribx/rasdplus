import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../providers/auth_provider.dart';
import '../providers/settings_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/common.dart';

/// Sign in or create an account. Pops with `true` once a session is open.
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  static const _demoAccounts = ['citizen@rasdplus.dz', 'citizen2@rasdplus.dz'];

  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  final _confirmation = TextEditingController();
  bool _registering = false;
  bool _busy = false;

  @override
  void dispose() {
    for (final controller in [
      _name,
      _email,
      _phone,
      _password,
      _confirmation,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _run(Future<void> Function() open) async {
    setState(() => _busy = true);
    try {
      await open();
      if (mounted) Navigator.of(context).pop(true);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _busy = false);
      showError(context, error);
    }
  }

  void _submit() {
    if (!_form.currentState!.validate()) return;
    final auth = context.read<AuthProvider>();
    final email = _email.text.trim();
    _run(
      _registering
          ? () => auth.register({
              'name': _name.text.trim(),
              'email': email,
              'phone': _phone.text.trim(),
              'password': _password.text,
              'password_confirmation': _confirmation.text,
            })
          : () => auth.login(email, _password.text),
    );
  }

  String? _required(String? value) => value == null || value.trim().isEmpty
      ? context.trOnce('fieldRequired')
      : null;

  String? _validEmail(String? value) =>
      _required(value) ??
      (RegExp(r'^\S+@\S+\.\S+$').hasMatch(value!.trim())
          ? null
          : context.trOnce('emailInvalid'));

  Widget _field(
    TextEditingController controller,
    String label, {
    TextInputType? keyboard,
    bool secret = false,
    Iterable<String>? autofill,
    FormFieldValidator<String>? validator,
  }) => Padding(
    padding: const EdgeInsets.only(bottom: 16),
    child: TextFormField(
      controller: controller,
      decoration: InputDecoration(labelText: context.tr(label)),
      keyboardType: keyboard,
      obscureText: secret,
      autofillHints: autofill,
      validator: validator,
    ),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(context.tr(_registering ? 'register' : 'login')),
      actions: const [LanguageMenu()],
    ),
    body: Form(
      key: _form,
      child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          const Center(child: Logo(height: 64, onDark: false)),
          const SizedBox(height: 28),
          if (_registering)
            _field(
              _name,
              'fullName',
              autofill: const [AutofillHints.name],
              validator: _required,
            ),
          _field(
            _email,
            'email',
            keyboard: TextInputType.emailAddress,
            autofill: const [AutofillHints.email],
            validator: _validEmail,
          ),
          if (_registering)
            _field(
              _phone,
              'phone',
              keyboard: TextInputType.phone,
              autofill: const [AutofillHints.telephoneNumber],
            ),
          _field(
            _password,
            'password',
            secret: true,
            autofill: const [AutofillHints.password],
            validator: (value) =>
                _required(value) ??
                (_registering && value!.length < 8
                    ? context.trOnce('passwordShort')
                    : null),
          ),
          if (_registering)
            _field(
              _confirmation,
              'passwordConfirm',
              secret: true,
              validator: (value) => value == _password.text
                  ? null
                  : context.trOnce('passwordMismatch'),
            ),
          FilledButton(
            onPressed: _busy ? null : _submit,
            child: _busy
                ? const SizedBox.square(
                    dimension: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.5),
                  )
                : Text(context.tr(_registering ? 'register' : 'login')),
          ),
          const SizedBox(height: 8),
          TextButton(
            onPressed: _busy
                ? null
                : () => setState(() => _registering = !_registering),
            child: Text(context.tr(_registering ? 'login' : 'noAccount')),
          ),
          if (AppConfig.demoLogin && !_registering) ...[
            const Divider(height: 40),
            Text(
              context.tr('demoTitle'),
              textAlign: TextAlign.center,
              style: const TextStyle(color: grey),
            ),
            const SizedBox(height: 12),
            Row(
              spacing: 12,
              children: [
                for (final (index, email) in _demoAccounts.indexed)
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _busy
                          ? null
                          : () => _run(
                              () => context.read<AuthProvider>().login(
                                email,
                                'password',
                              ),
                            ),
                      child: Text(context.tr('demoCitizen', {'n': index + 1})),
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    ),
  );
}

/// Ask for an account when there is none. Returns whether a session is open.
Future<bool> ensureSignedIn(BuildContext context) async {
  if (context.read<AuthProvider>().isSignedIn) return true;
  final opened = await Navigator.of(context)
      .push<bool>(MaterialPageRoute(builder: (_) => const AuthScreen()));
  return opened ?? false;
}
