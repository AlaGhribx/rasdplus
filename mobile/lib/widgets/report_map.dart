import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';

import '../config.dart';
import '../models/report.dart';
import '../providers/settings_provider.dart';
import '../theme.dart';

const elOued = LatLng(AppConfig.elOuedLatitude, AppConfig.elOuedLongitude);

/// OpenStreetMap background with the attribution required by its licence.
List<Widget> mapLayers(List<Widget> content) => [
  TileLayer(
    urlTemplate: AppConfig.mapTiles,
    userAgentPackageName: AppConfig.packageName,
    maxNativeZoom: 19,
  ),
  ...content,
  SimpleAttributionLayer(builder: (_) => const Text('© OpenStreetMap')),
];

class MapPin extends StatelessWidget {
  const MapPin({
    super.key,
    required this.color,
    required this.icon,
    this.iconColor = Colors.white,
  });

  final Color color;
  final IconData icon;
  final Color iconColor;

  @override
  Widget build(BuildContext context) => FittedBox(
    child: Stack(
      alignment: Alignment.topCenter,
      children: [
        const Icon(Icons.location_on, size: 48, color: Colors.white),
        Icon(Icons.location_on, size: 44, color: color),
        Positioned(
          top: 8,
          child: CircleAvatar(
            radius: 9,
            backgroundColor: color,
            child: Icon(icon, size: 16, color: iconColor),
          ),
        ),
      ],
    ),
  );
}

class ReportMap extends StatelessWidget {
  const ReportMap({super.key, required this.reports, required this.onSelect});

  final List<Report> reports;
  final ValueChanged<Report> onSelect;

  @override
  Widget build(BuildContext context) => FlutterMap(
    options: const MapOptions(initialCenter: elOued, initialZoom: 14),
    children: mapLayers([
      MarkerLayer(
        markers: [
          for (final report in reports)
            Marker(
              point: LatLng(report.latitude, report.longitude),
              width: 46,
              height: 46,
              alignment: Alignment.topCenter,
              child: Semantics(
                button: true,
                label:
                    '${report.title}, ${context.tr('status_${report.status.value}')}',
                child: GestureDetector(
                  onTap: () => onSelect(report),
                  child: MapPin(
                    color: report.status.color,
                    icon: report.status.icon,
                    iconColor: report.status.onColor,
                  ),
                ),
              ),
            ),
        ],
      ),
    ]),
  );
}
