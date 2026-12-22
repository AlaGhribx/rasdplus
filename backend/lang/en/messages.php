<?php

return [
    'invalid_credentials' => 'Incorrect email or password.',
    'logged_out' => 'You are signed out.',
    'forbidden' => 'Your account does not have access to this action.',
    'invalid_image' => 'This file is not a readable image.',
    'duplicate_found' => 'A similar report is already open nearby.',
    'cannot_upvote_own' => 'You cannot confirm your own report.',
    'report_closed' => 'This report is closed.',
    'invalid_transition' => 'This status change is not allowed from the current status.',
    'rejection_needs_comment' => 'Explain to the citizen why the report is rejected.',
    'service_has_reports' => 'This service has reports and cannot be deleted.',
    'deleted' => 'Deleted.',
    'saved' => 'Saved.',
    'status' => ['received' => 'Received', 'in_progress' => 'In progress', 'resolved' => 'Resolved', 'rejected' => 'Rejected'],
    'priority' => ['low' => 'Low', 'medium' => 'Medium', 'high' => 'High'],
    'columns' => [
        'reference_code' => 'Reference', 'title' => 'Title', 'service' => 'Service', 'status' => 'Status',
        'priority' => 'Priority', 'address' => 'Address', 'latitude' => 'Latitude', 'longitude' => 'Longitude',
        'upvotes' => 'Confirmations', 'responsible_agent' => 'Responsible agent', 'duplicate_of' => 'Duplicate of',
        'created_at' => 'Submitted on', 'resolved_at' => 'Resolved on', 'total' => 'Total', 'received' => 'Received',
        'in_progress' => 'In progress', 'resolved' => 'Resolved', 'rejected' => 'Rejected',
        'resolution_rate' => 'Resolution rate (%)', 'average_resolution_hours' => 'Average resolution time (hours)',
    ],
];
