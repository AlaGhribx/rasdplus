<?php

return [
    'invalid_credentials' => 'E-mail ou mot de passe incorrect.',
    'logged_out' => 'Vous êtes déconnecté.',
    'forbidden' => "Votre compte n'a pas accès à cette action.",
    'invalid_image' => "Ce fichier n'est pas une image lisible.",
    'duplicate_found' => 'Un signalement similaire est déjà ouvert à proximité.',
    'cannot_upvote_own' => 'Vous ne pouvez pas confirmer votre propre signalement.',
    'report_closed' => 'Ce signalement est clôturé.',
    'invalid_transition' => "Ce changement de statut n'est pas autorisé depuis le statut actuel.",
    'rejection_needs_comment' => 'Expliquez au citoyen pourquoi le signalement est rejeté.',
    'service_has_reports' => 'Ce service a des signalements et ne peut pas être supprimé.',
    'deleted' => 'Supprimé.',
    'saved' => 'Enregistré.',
    'status' => ['received' => 'Reçu', 'in_progress' => 'En cours', 'resolved' => 'Résolu', 'rejected' => 'Rejeté'],
    'priority' => ['low' => 'Basse', 'medium' => 'Moyenne', 'high' => 'Haute'],
    'columns' => [
        'reference_code' => 'Référence', 'title' => 'Titre', 'service' => 'Service', 'status' => 'Statut',
        'priority' => 'Priorité', 'address' => 'Adresse', 'latitude' => 'Latitude', 'longitude' => 'Longitude',
        'upvotes' => 'Confirmations', 'responsible_agent' => 'Agent responsable', 'duplicate_of' => 'Doublon de',
        'created_at' => 'Signalé le', 'resolved_at' => 'Résolu le', 'total' => 'Total', 'received' => 'Reçus',
        'in_progress' => 'En cours', 'resolved' => 'Résolus', 'rejected' => 'Rejetés',
        'resolution_rate' => 'Taux de résolution (%)', 'average_resolution_hours' => 'Délai moyen de résolution (heures)',
    ],
];
