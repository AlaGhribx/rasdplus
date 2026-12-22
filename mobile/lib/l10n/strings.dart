/// Every entry is [Arabic, French, English], in the order of [languages].
const languages = ['ar', 'fr', 'en'];
const languageNames = {'ar': 'العربية', 'fr': 'Français', 'en': 'English'};

const strings = <String, List<String>>{
  'tagline': [
    'بلّغ عن مشاكل حيّك وتابع حلّها',
    'Signalez les problèmes de votre quartier',
    'Report problems in your neighbourhood',
  ],
  'chooseLanguage': ['اختر اللغة', 'Choisissez la langue', 'Choose a language'],
  'start': ['ابدأ', 'Commencer', 'Start'],
  'language': ['اللغة', 'Langue', 'Language'],
  'tabMap': ['الخريطة', 'Carte', 'Map'],
  'tabMine': ['بلاغاتي', 'Mes signalements', 'My reports'],
  'tabNotifications': ['الإشعارات', 'Notifications', 'Notifications'],
  'map': ['خريطة', 'Carte', 'Map'],
  'list': ['قائمة', 'Liste', 'List'],

  'login': ['تسجيل الدخول', 'Connexion', 'Sign in'],
  'register': ['إنشاء حساب', 'Créer un compte', 'Create account'],
  'logout': ['تسجيل الخروج', 'Déconnexion', 'Sign out'],
  'email': ['البريد الإلكتروني', 'E-mail', 'Email'],
  'password': ['كلمة المرور', 'Mot de passe', 'Password'],
  'passwordConfirm': [
    'تأكيد كلمة المرور',
    'Confirmer le mot de passe',
    'Confirm password',
  ],
  'fullName': ['الاسم واللقب', 'Nom et prénom', 'Full name'],
  'phone': ['الهاتف (اختياري)', 'Téléphone (facultatif)', 'Phone (optional)'],
  'noAccount': [
    'ليس لديك حساب؟ أنشئ حسابا',
    'Pas de compte ? Créez-en un',
    'No account? Create one',
  ],
  'demoTitle': ['دخول تجريبي', 'Accès démo', 'Demo sign-in'],
  'demoCitizen': ['المواطن {n}', 'Citoyen {n}', 'Citizen {n}'],
  'loginNeeded': [
    'سجّل الدخول لإرسال البلاغات ومتابعتها.',
    'Connectez-vous pour envoyer et suivre vos signalements.',
    'Sign in to send and follow your reports.',
  ],
  'fieldRequired': [
    'هذا الحقل مطلوب',
    'Ce champ est obligatoire',
    'This field is required',
  ],
  'emailInvalid': [
    'البريد الإلكتروني غير صالح',
    'E-mail non valide',
    'Email is not valid',
  ],
  'passwordShort': [
    '8 أحرف على الأقل',
    '8 caractères minimum',
    'At least 8 characters',
  ],
  'passwordMismatch': [
    'كلمتا المرور غير متطابقتين',
    'Les mots de passe ne correspondent pas',
    'The passwords do not match',
  ],

  'status_received': ['مستلم', 'Reçu', 'Received'],
  'status_in_progress': ['قيد المعالجة', 'En cours', 'In progress'],
  'status_resolved': ['تم الحل', 'Résolu', 'Resolved'],
  'status_rejected': ['مرفوض', 'Rejeté', 'Rejected'],
  'priority': ['الأولوية', 'Priorité', 'Priority'],
  'priority_low': ['منخفضة', 'Basse', 'Low'],
  'priority_medium': ['متوسطة', 'Moyenne', 'Medium'],
  'priority_high': ['عالية', 'Haute', 'High'],
  'allStatuses': ['كل الحالات', 'Tous les statuts', 'All statuses'],
  'allServices': ['كل المصالح', 'Tous les services', 'All services'],
  'noResults': ['لا توجد بلاغات.', 'Aucun signalement.', 'No reports.'],

  'reference': ['المرجع', 'Référence', 'Reference'],
  'service': ['المصلحة', 'Service', 'Service'],
  'address': ['الموقع', 'Adresse', 'Address'],
  'date': ['التاريخ', 'Date', 'Date'],
  'duplicateOf': ['بلاغ مكرر عن', 'Doublon de', 'Duplicate of'],
  'timeline': ['مراحل المعالجة', 'Suivi du traitement', 'Progress'],
  'municipality': ['البلدية', 'Commune', 'Municipality'],
  'citizen': ['مواطن', 'Citoyen', 'Citizen'],
  'afterPhoto': ['بعد الإصلاح', 'Après réparation', 'After repair'],
  'confirmations': [
    'التأكيدات: {n}',
    'Confirmations : {n}',
    'Confirmations: {n}',
  ],
  'upvote': [
    'أؤكد هذا المشكل',
    'Je confirme ce problème',
    'I confirm this problem',
  ],
  'upvoted': [
    'أكّدت هذا المشكل',
    'Problème confirmé',
    'You confirmed this problem',
  ],

  'newReport': ['بلاغ جديد', 'Nouveau signalement', 'New report'],
  'location': ['موقع المشكل', 'Lieu du problème', 'Location of the problem'],
  'locating': ['جارٍ تحديد الموقع…', 'Localisation…', 'Locating…'],
  'detectGps': ['موقعي الحالي', 'Ma position', 'My position'],
  'adjustPin': ['ضبط على الخريطة', 'Ajuster sur la carte', 'Adjust on the map'],
  'moveMap': [
    'حرّك الخريطة حتى تصبح العلامة فوق المشكل.',
    'Déplacez la carte pour placer le repère sur le problème.',
    'Move the map until the marker is on the problem.',
  ],
  'usePosition': [
    'اعتماد هذا الموقع',
    'Utiliser cette position',
    'Use this position',
  ],
  'gpsAccuracy': [
    'دقة الموقع: {n} متر تقريبا',
    'Précision : environ {n} m',
    'Accuracy: about {n} m',
  ],
  'gpsDisabled': [
    'خدمة الموقع متوقفة. فعّلها أو اختر المكان على الخريطة.',
    'La localisation est désactivée. Activez-la ou placez le repère sur la carte.',
    'Location is turned off. Turn it on or place the marker on the map.',
  ],
  'gpsDenied': [
    'لم يُسمح بالوصول إلى الموقع. اختر المكان على الخريطة.',
    'Accès à la position refusé. Placez le repère sur la carte.',
    'Location access was refused. Place the marker on the map.',
  ],
  'gpsFailed': [
    'تعذّر تحديد الموقع. اختر المكان على الخريطة.',
    'Position introuvable. Placez le repère sur la carte.',
    'Your position could not be found. Place the marker on the map.',
  ],
  'locationRequired': [
    'حدّد موقع المشكل.',
    'Indiquez le lieu du problème.',
    'Set the location of the problem.',
  ],
  'category': ['نوع المشكل', 'Type de problème', 'Kind of problem'],
  'categoryRequired': [
    'اختر المصلحة المعنية.',
    'Choisissez le service concerné.',
    'Choose the service concerned.',
  ],
  'photo': ['صورة المشكل', 'Photo du problème', 'Photo of the problem'],
  'camera': ['الكاميرا', 'Appareil photo', 'Camera'],
  'gallery': ['المعرض', 'Galerie', 'Gallery'],
  'photoHint': [
    'تجنّب تصوير الأشخاص ولوحات السيارات.',
    'Évitez les visages et les plaques.',
    'Avoid faces and number plates.',
  ],
  'photoRequired': [
    'أضف صورة للمشكل.',
    'Ajoutez une photo du problème.',
    'Add a photo of the problem.',
  ],
  'photoFailed': [
    'تعذّر فتح الصورة. تحقق من الأذونات.',
    "Impossible d'ouvrir la photo. Vérifiez les autorisations.",
    'The photo could not be opened. Check the permissions.',
  ],
  'title': ['العنوان', 'Titre', 'Title'],
  'description': ['الوصف', 'Description', 'Description'],
  'submit': ['إرسال البلاغ', 'Envoyer le signalement', 'Send report'],
  'submitted': [
    'وصل بلاغك. المرجع: {ref}',
    'Signalement reçu. Référence : {ref}',
    'Report received. Reference: {ref}',
  ],
  'duplicateTitle': [
    'هل هو نفس المشكل؟',
    "S'agit-il du même problème ?",
    'Is this the same problem?',
  ],
  'duplicateText': [
    'يوجد بلاغ مشابه مفتوح على بعد {n} متر.',
    'Un signalement similaire est ouvert à {n} m.',
    'A similar report is open {n} m away.',
  ],
  'duplicateConfirm': [
    'نعم، أؤكد البلاغ الموجود',
    'Oui, confirmer le signalement existant',
    'Yes, confirm the existing report',
  ],
  'duplicateFollow': [
    'متابعة البلاغ الموجود',
    'Suivre le signalement existant',
    'Follow the existing report',
  ],
  'duplicateNew': ['لا، أرسل بلاغي', 'Non, envoyer le mien', 'No, send mine'],

  'mineEmpty': [
    'لم ترسل أي بلاغ بعد.',
    "Vous n'avez encore rien signalé.",
    'You have not reported anything yet.',
  ],
  'notificationsEmpty': [
    'لا توجد إشعارات.',
    'Aucune notification.',
    'No notifications.',
  ],
  'markAllRead': [
    'تعليم الكل كمقروء',
    'Tout marquer comme lu',
    'Mark all as read',
  ],
  'notifNew': [
    'بلاغ جديد لمصلحتك',
    'Nouveau signalement pour votre service',
    'New report for your service',
  ],
  'notifStatus': [
    'الحالة الجديدة: {status}',
    'Nouveau statut : {status}',
    'New status: {status}',
  ],

  'retry': ['إعادة المحاولة', 'Réessayer', 'Try again'],
  'close': ['إغلاق', 'Fermer', 'Close'],
  'errorNetwork': [
    'تعذّر الاتصال بالخادم. تحقق من الشبكة ثم أعد المحاولة.',
    'Serveur injoignable. Vérifiez la connexion puis réessayez.',
    'The server cannot be reached. Check your connection and try again.',
  ],
  'errorServer': [
    'حدث خطأ في الخادم. أعد المحاولة بعد قليل.',
    'Une erreur est survenue sur le serveur. Réessayez dans un instant.',
    'The server had a problem. Try again in a moment.',
  ],
  'errorNotFound': [
    'هذا المحتوى غير موجود.',
    "Ce contenu n'existe pas.",
    'This content does not exist.',
  ],
  'errorTooMany': [
    'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.',
    'Trop de tentatives. Attendez une minute puis réessayez.',
    'Too many attempts. Wait a minute and try again.',
  ],
  'errorTooLarge': [
    'الصورة كبيرة جدا.',
    'La photo est trop volumineuse.',
    'The photo is too large.',
  ],
};

String translate(
  String language,
  String key, [
  Map<String, Object> values = const {},
]) {
  final entry = strings[key];
  assert(entry != null, 'Missing translation: $key');
  var text = entry?[languages.indexOf(language)] ?? key;
  values.forEach((name, value) => text = text.replaceAll('{$name}', '$value'));
  return text;
}
