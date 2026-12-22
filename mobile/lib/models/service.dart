/// A municipal service, which is also the category chosen by the citizen.
class Service {
  const Service({
    required this.id,
    required this.names,
    required this.icon,
    required this.color,
  });

  factory Service.fromJson(Map<String, dynamic> json) => Service(
    id: json['id'] as int,
    names: {
      for (final language in ['ar', 'fr', 'en'])
        language: json['name_$language'] as String,
    },
    icon: json['icon'] as String,
    color: int.parse('FF${(json['color'] as String).substring(1)}', radix: 16),
  );

  final int id;
  final Map<String, String> names;
  final String icon;
  final int color;

  String name(String language) => names[language] ?? names['en']!;
}
