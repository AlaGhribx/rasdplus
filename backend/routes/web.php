<?php

use Illuminate\Support\Facades\Route;

// The web portal is a separate application; this host only serves the API and its documentation.
Route::redirect('/', '/docs/index.html');
