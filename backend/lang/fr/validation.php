<?php

// Only the rules used by the API; any other rule falls back to English.
return [
    'alpha_dash' => 'Le champ :attribute ne peut contenir que des lettres, chiffres et tirets.',
    'between' => [
        'numeric' => 'Le champ :attribute doit être compris entre :min et :max.',
    ],
    'boolean' => 'Le champ :attribute doit être vrai ou faux.',
    'confirmed' => 'Les deux mots de passe ne correspondent pas.',
    'dimensions' => "Les dimensions de l'image sont trop grandes.",
    'email' => "L'adresse e-mail n'est pas valide.",
    'enum' => 'La valeur du champ :attribute est invalide.',
    'exists' => 'La valeur du champ :attribute est invalide.',
    'image' => 'Le fichier doit être une image.',
    'in' => 'La valeur du champ :attribute est invalide.',
    'integer' => 'Le champ :attribute doit être un nombre entier.',
    'max' => [
        'file' => 'Le fichier ne doit pas dépasser :max kilo-octets.',
        'string' => 'Le champ :attribute ne doit pas dépasser :max caractères.',
    ],
    'mimes' => "L'image doit être au format JPG, PNG ou WebP.",
    'min' => [
        'numeric' => 'Le champ :attribute doit valoir au moins :min.',
        'string' => 'Le champ :attribute doit contenir au moins :min caractères.',
    ],
    'numeric' => 'Le champ :attribute doit être un nombre.',
    'regex' => 'Le format du champ :attribute est invalide.',
    'required' => 'Le champ :attribute est obligatoire.',
    'string' => 'Le champ :attribute doit être un texte.',
    'unique' => 'Cette valeur est déjà utilisée pour le champ :attribute.',
    'uploaded' => "L'envoi du fichier a échoué. Il est peut-être trop volumineux.",
    'attributes' => [
        'name' => 'nom', 'email' => 'e-mail', 'phone' => 'téléphone', 'password' => 'mot de passe', 'title' => 'titre',
        'description' => 'description', 'service_id' => 'service', 'latitude' => 'latitude', 'longitude' => 'longitude',
        'address' => 'adresse', 'image' => 'photo', 'resolution_image' => 'photo après réparation', 'comment' => 'commentaire',
        'status' => 'statut', 'priority' => 'priorité', 'assigned_agent_id' => 'agent responsable', 'name_ar' => 'nom en arabe',
        'name_fr' => 'nom en français', 'name_en' => 'nom en anglais', 'icon' => 'icône', 'color' => 'couleur', 'search' => 'recherche',
    ],
];
