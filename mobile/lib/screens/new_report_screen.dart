import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../providers/reports_provider.dart';
import '../providers/settings_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/report_map.dart';
import 'location_picker_screen.dart';
import 'report_detail_screen.dart';

/// Position, category, photo and description. Pops with `true` once sent.
class NewReportScreen extends StatefulWidget {
  const NewReportScreen({super.key});

  @override
  State<NewReportScreen> createState() => _NewReportScreenState();
}

class _NewReportScreenState extends State<NewReportScreen> {
  final _form = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _address = TextEditingController();
  final _picker = ImagePicker();
  final _map = MapController();

  late final ApiService _api = context.read<ApiService>();
  LatLng? _position;
  String? _suggestedAddress;
  String? _gpsMessage;
  bool _locating = false;
  bool _sending = false;
  int? _serviceId;
  Uint8List? _photo;
  String _photoType = 'jpeg';

  @override
  void initState() {
    super.initState();
    _detectPosition();
    _recoverPhoto();
  }

  @override
  void dispose() {
    _title.dispose();
    _description.dispose();
    _address.dispose();
    _map.dispose();
    super.dispose();
  }

  Future<void> _detectPosition() async {
    setState(() {
      _locating = true;
      _gpsMessage = null;
    });
    String? problem;
    Position? found;
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        problem = 'gpsDisabled';
      } else {
        var permission = await Geolocator.checkPermission();
        if (permission == LocationPermission.denied) {
          permission = await Geolocator.requestPermission();
        }
        if (permission == LocationPermission.denied ||
            permission == LocationPermission.deniedForever) {
          problem = 'gpsDenied';
        } else {
          found = await Geolocator.getCurrentPosition(
            locationSettings: const LocationSettings(
              accuracy: LocationAccuracy.high,
              timeLimit: Duration(seconds: 20),
            ),
          );
        }
      }
    } on Exception {
      problem = 'gpsFailed';
    }
    if (!mounted) return;
    setState(() {
      _locating = false;
      _gpsMessage = problem != null
          ? context.trOnce(problem)
          : context.trOnce('gpsAccuracy', {'n': found!.accuracy.round()});
    });
    if (found != null) {
      await _setPosition(LatLng(found.latitude, found.longitude));
    }
  }

  Future<void> _setPosition(LatLng position) async {
    final hadPreview = _position != null;
    setState(() => _position = position);
    if (hadPreview) _map.move(position, _map.camera.zoom);

    final address = await _api.addressAt(position.latitude, position.longitude);
    // Never replace what the citizen typed, nor answer for a former position.
    if (!mounted || address == null || position != _position) return;
    if (_address.text.isEmpty || _address.text == _suggestedAddress) {
      _suggestedAddress = address;
      _address.text = address;
    }
  }

  Future<void> _adjustPosition() async {
    final position = await Navigator.of(context).push<LatLng>(
      MaterialPageRoute(
        builder: (_) => LocationPickerScreen(initial: _position),
      ),
    );
    if (position == null || !mounted) return;
    setState(() => _gpsMessage = null);
    await _setPosition(position);
  }

  Future<void> _takePhoto(ImageSource source) async {
    try {
      await _usePhoto(
        await _picker.pickImage(
          source: source,
          maxWidth: 1600,
          maxHeight: 1600,
          imageQuality: 80,
        ),
      );
    } on PlatformException {
      if (mounted) showMessage(context, context.trOnce('photoFailed'));
    }
  }

  /// Android can close the application while the camera is open.
  Future<void> _recoverPhoto() async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    final lost = await _picker.retrieveLostData();
    await _usePhoto(lost.files?.firstOrNull);
  }

  Future<void> _usePhoto(XFile? file) async {
    if (file == null) return;
    final bytes = await file.readAsBytes();
    if (!mounted) return;
    setState(() {
      _photo = bytes;
      _photoType = _imageType(bytes);
    });
  }

  /// Read from the content, because the picker does not always keep the name.
  String _imageType(Uint8List bytes) {
    if (bytes.length > 12 && bytes[0] == 0x89 && bytes[1] == 0x50) return 'png';
    if (bytes.length > 12 && bytes[8] == 0x57 && bytes[9] == 0x45) {
      return 'webp';
    }
    return 'jpeg';
  }

  void _submit() {
    final problem = _position == null
        ? 'locationRequired'
        : _serviceId == null
        ? 'categoryRequired'
        : _photo == null
        ? 'photoRequired'
        : null;
    final formIsValid = _form.currentState!.validate();
    if (problem != null) {
      showMessage(context, context.trOnce(problem));
    } else if (formIsValid) {
      _send(confirmDuplicate: false);
    }
  }

  Future<void> _send({required bool confirmDuplicate}) async {
    setState(() => _sending = true);
    try {
      final report = await _api.submit(
        NewReport(
          title: _title.text.trim(),
          description: _description.text.trim(),
          address: _address.text.trim(),
          serviceId: _serviceId!,
          latitude: _position!.latitude,
          longitude: _position!.longitude,
          photo: _photo!,
          photoType: _photoType,
        ),
        confirmDuplicate: confirmDuplicate,
      );
      if (!mounted) return;
      showMessage(
        context,
        context.trOnce('submitted', {'ref': report.reference}),
      );
      Navigator.of(context).pop(true);
    } on DuplicateReportException catch (duplicate) {
      if (!mounted) return;
      setState(() => _sending = false);
      await _askAboutDuplicate(duplicate);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _sending = false);
      showError(context, error);
    }
  }

  Future<void> _askAboutDuplicate(DuplicateReportException duplicate) async {
    final report = duplicate.report;
    final canConfirm = !report.isMine && !report.hasUpvoted;
    final sendAnyway = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(context.tr('duplicateTitle')),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 12,
            children: [
              Text(context.tr('duplicateText', {'n': duplicate.distance})),
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: ReportPhoto(
                  report.imageUrl,
                  height: 130,
                  width: double.maxFinite,
                ),
              ),
              UserText(
                report.title,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
              StatusBadge(report.status),
            ],
          ),
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(
              context.tr(canConfirm ? 'duplicateConfirm' : 'duplicateFollow'),
            ),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(context.tr('duplicateNew')),
          ),
        ],
      ),
    );
    if (sendAnyway == null || !mounted) return;
    if (sendAnyway) return _send(confirmDuplicate: true);

    if (canConfirm) {
      try {
        await _api.upvote(report.id);
      } on ApiException catch (error) {
        if (mounted) showError(context, error);
        return;
      }
      if (!mounted) return;
      showMessage(context, context.trOnce('upvoted'));
    }
    await Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => ReportDetailScreen(reportId: report.id),
      ),
    );
  }

  Widget _heading(String key) => Padding(
    padding: const EdgeInsets.only(top: 26, bottom: 12),
    child: Text(
      context.tr(key),
      style: const TextStyle(
        fontSize: 17,
        fontWeight: FontWeight.w700,
        color: ink,
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final services = context.watch<ReportsProvider>().services;
    final required = context.tr('fieldRequired');
    String? validate(String? value) =>
        value == null || value.trim().isEmpty ? required : null;

    return Scaffold(
      appBar: AppBar(title: Text(context.tr('newReport'))),
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
          children: [
            _heading('location'),
            if (_position != null)
              Card(
                child: SizedBox(
                  height: 180,
                  child: FlutterMap(
                    mapController: _map,
                    options: MapOptions(
                      initialCenter: _position!,
                      initialZoom: 17,
                      onTap: (_, _) => _adjustPosition(),
                      interactionOptions: const InteractionOptions(
                        flags: InteractiveFlag.none,
                      ),
                    ),
                    children: mapLayers([
                      MarkerLayer(
                        markers: [
                          Marker(
                            point: _position!,
                            width: 50,
                            height: 50,
                            alignment: Alignment.topCenter,
                            child: const MapPin(
                              color: ink,
                              icon: Icons.add,
                              iconColor: brandBright,
                            ),
                          ),
                        ],
                      ),
                    ]),
                  ),
                ),
              ),
            if (_locating || _gpsMessage != null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Text(
                  _locating ? context.tr('locating') : _gpsMessage!,
                  style: const TextStyle(color: grey),
                ),
              ),
            const SizedBox(height: 4),
            Row(
              spacing: 10,
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _locating ? null : _detectPosition,
                    icon: const Icon(Icons.my_location),
                    label: Text(context.tr('detectGps')),
                  ),
                ),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: _adjustPosition,
                    icon: const Icon(Icons.edit_location_alt_outlined),
                    label: Text(context.tr('adjustPin')),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _address,
              maxLength: 255,
              decoration: InputDecoration(
                labelText: context.tr('address'),
                counterText: '',
              ),
            ),

            _heading('category'),
            for (final service in services)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  selected: _serviceId == service.id,
                  selectedTileColor: const Color(0xFFF5F5F5),
                  tileColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: BorderSide(
                      color: _serviceId == service.id ? brand : outline,
                      width: _serviceId == service.id ? 2 : 1,
                    ),
                  ),
                  leading: Icon(
                    serviceIcon(service.icon),
                    color: Color(service.color),
                  ),
                  title: Text(service.name(context.language)),
                  trailing: _serviceId == service.id
                      ? const Icon(Icons.check_circle, color: brand)
                      : null,
                  onTap: () => setState(() => _serviceId = service.id),
                ),
              ),

            _heading('photo'),
            if (_photo != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.memory(
                    _photo!,
                    height: 200,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),
                ),
              ),
            Row(
              spacing: 10,
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _takePhoto(ImageSource.camera),
                    icon: const Icon(Icons.photo_camera_outlined),
                    label: Text(context.tr('camera')),
                  ),
                ),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _takePhoto(ImageSource.gallery),
                    icon: const Icon(Icons.photo_library_outlined),
                    label: Text(context.tr('gallery')),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              context.tr('photoHint'),
              style: const TextStyle(fontSize: 12, color: grey),
            ),

            _heading('description'),
            TextFormField(
              controller: _title,
              maxLength: 150,
              validator: validate,
              decoration: InputDecoration(
                labelText: context.tr('title'),
                counterText: '',
              ),
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _description,
              maxLength: 2000,
              minLines: 3,
              maxLines: 6,
              validator: validate,
              decoration: InputDecoration(
                labelText: context.tr('description'),
                counterText: '',
              ),
            ),
            const SizedBox(height: 24),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: brand,
                foregroundColor: Colors.white,
              ),
              onPressed: _sending ? null : _submit,
              child: _sending
                  ? const SizedBox.square(
                      dimension: 22,
                      child: CircularProgressIndicator(strokeWidth: 2.5),
                    )
                  : Text(context.tr('submit')),
            ),
          ],
        ),
      ),
    );
  }
}
