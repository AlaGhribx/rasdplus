<?php

return [
    'invalid_credentials' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'logged_out' => 'تم تسجيل الخروج.',
    'forbidden' => 'حسابك لا يملك صلاحية القيام بهذا الإجراء.',
    'invalid_image' => 'هذا الملف ليس صورة قابلة للقراءة.',
    'duplicate_found' => 'يوجد بلاغ مشابه مفتوح بالقرب من هذا الموقع.',
    'cannot_upvote_own' => 'لا يمكنك تأكيد بلاغك الخاص.',
    'report_closed' => 'هذا البلاغ مغلق.',
    'invalid_transition' => 'لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية.',
    'rejection_needs_comment' => 'يرجى توضيح سبب رفض البلاغ للمواطن.',
    'service_has_reports' => 'هذه المصلحة لديها بلاغات ولا يمكن حذفها.',
    'deleted' => 'تم الحذف.',
    'saved' => 'تم الحفظ.',
    'status' => ['received' => 'مستلم', 'in_progress' => 'قيد المعالجة', 'resolved' => 'تم الحل', 'rejected' => 'مرفوض'],
    'priority' => ['low' => 'منخفضة', 'medium' => 'متوسطة', 'high' => 'عالية'],
    'columns' => [
        'reference_code' => 'المرجع', 'title' => 'العنوان', 'service' => 'المصلحة', 'status' => 'الحالة',
        'priority' => 'الأولوية', 'address' => 'الموقع', 'latitude' => 'خط العرض', 'longitude' => 'خط الطول',
        'upvotes' => 'التأكيدات', 'responsible_agent' => 'العون المسؤول', 'duplicate_of' => 'مكرر عن',
        'created_at' => 'تاريخ التبليغ', 'resolved_at' => 'تاريخ الحل', 'total' => 'المجموع', 'received' => 'مستلمة',
        'in_progress' => 'قيد المعالجة', 'resolved' => 'محلولة', 'rejected' => 'مرفوضة',
        'resolution_rate' => 'نسبة الحل (%)', 'average_resolution_hours' => 'متوسط مدة الحل (بالساعات)',
    ],
];
