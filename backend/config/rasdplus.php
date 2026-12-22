<?php

return [

    /*
    | Two open reports of the same service closer than this distance (in meters)
    | are treated as the same incident.
    */
    'duplicate_radius_m' => (int) env('RASD_DUPLICATE_RADIUS_M', 40),

    /*
    | Uploaded photos are re-encoded as JPEG, which bounds storage and strips
    | EXIF metadata (device, original GPS position).
    */
    'photo' => [
        'max_upload_kb' => 8192,
        'max_side_px' => 1600,
        'jpeg_quality' => 78,
    ],

];
