<?php

// Only the rules used by the API; any other rule falls back to English.
return [
    'alpha_dash' => 'يجب أن يحتوي حقل :attribute على حروف وأرقام وشرطات فقط.',
    'between' => [
        'numeric' => 'يجب أن تكون قيمة :attribute بين :min و :max.',
    ],
    'boolean' => 'يجب أن تكون قيمة :attribute صحيحة أو خاطئة.',
    'confirmed' => 'كلمتا المرور غير متطابقتين.',
    'dimensions' => 'أبعاد الصورة كبيرة جدا.',
    'email' => 'البريد الإلكتروني غير صالح.',
    'enum' => 'قيمة :attribute غير صالحة.',
    'exists' => 'قيمة :attribute غير صالحة.',
    'image' => 'يجب أن يكون الملف صورة.',
    'in' => 'قيمة :attribute غير صالحة.',
    'integer' => 'يجب أن تكون قيمة :attribute عددا صحيحا.',
    'max' => [
        'file' => 'يجب ألا يتجاوز حجم الملف :max كيلوبايت.',
        'string' => 'يجب ألا يتجاوز حقل :attribute :max حرفا.',
    ],
    'mimes' => 'يجب أن تكون الصورة بصيغة JPG أو PNG أو WebP.',
    'min' => [
        'numeric' => 'يجب ألا تقل قيمة :attribute عن :min.',
        'string' => 'يجب ألا يقل حقل :attribute عن :min أحرف.',
    ],
    'numeric' => 'يجب أن تكون قيمة :attribute رقما.',
    'regex' => 'صيغة :attribute غير صالحة.',
    'required' => 'حقل :attribute مطلوب.',
    'string' => 'يجب أن يكون حقل :attribute نصا.',
    'unique' => 'قيمة :attribute مستعملة من قبل.',
    'uploaded' => 'فشل رفع الملف. قد يكون حجمه كبيرا جدا.',
    'attributes' => [
        'name' => 'الاسم', 'email' => 'البريد الإلكتروني', 'phone' => 'الهاتف', 'password' => 'كلمة المرور', 'title' => 'العنوان',
        'description' => 'الوصف', 'service_id' => 'المصلحة', 'latitude' => 'خط العرض', 'longitude' => 'خط الطول',
        'address' => 'الموقع', 'image' => 'الصورة', 'resolution_image' => 'صورة ما بعد الإصلاح', 'comment' => 'التعليق',
        'status' => 'الحالة', 'priority' => 'الأولوية', 'assigned_agent_id' => 'العون المسؤول', 'name_ar' => 'الاسم بالعربية',
        'name_fr' => 'الاسم بالفرنسية', 'name_en' => 'الاسم بالإنجليزية', 'icon' => 'الأيقونة', 'color' => 'اللون', 'search' => 'البحث',
    ],
];
