import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';

import '../providers/settings_provider.dart';
import '../theme.dart';
import '../widgets/report_map.dart';

/// The marker stays in the middle and the map moves under it, which is more
/// precise with a finger than dragging the marker itself.
class LocationPickerScreen extends StatefulWidget {
  const LocationPickerScreen({super.key, this.initial});

  final LatLng? initial;

  @override
  State<LocationPickerScreen> createState() => _LocationPickerScreenState();
}

class _LocationPickerScreenState extends State<LocationPickerScreen> {
  final _controller = MapController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(context.tr('location'))),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(14),
          child: Text(context.tr('moveMap')),
        ),
        Expanded(
          child: Stack(
            alignment: Alignment.center,
            children: [
              FlutterMap(
                mapController: _controller,
                options: MapOptions(
                  initialCenter: widget.initial ?? elOued,
                  initialZoom: widget.initial == null ? 14 : 17,
                  interactionOptions: const InteractionOptions(
                    flags: InteractiveFlag.all & ~InteractiveFlag.rotate,
                  ),
                ),
                children: mapLayers(const []),
              ),
              // Lifted by half its height so that its tip is on the centre.
              const IgnorePointer(
                child: Padding(
                  padding: EdgeInsets.only(bottom: 56),
                  child: SizedBox.square(
                    dimension: 56,
                    child: MapPin(
                      color: ink,
                      icon: Icons.add,
                      iconColor: brandBright,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: () =>
                    Navigator.of(context).pop(_controller.camera.center),
                child: Text(context.tr('usePosition')),
              ),
            ),
          ),
        ),
      ],
    ),
  );
}
