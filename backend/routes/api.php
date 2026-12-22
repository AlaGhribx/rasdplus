<?php

use App\Http\Controllers\Api\AgentController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ServiceController;
use Illuminate\Support\Facades\Route;

// Public: anyone can follow the state of the city.
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::get('/services', [ServiceController::class, 'index']);
Route::get('/stats', [AnalyticsController::class, 'publicCounters']);
Route::get('/reports', [ReportController::class, 'index']);
Route::get('/reports/{report}', [ReportController::class, 'show'])->whereNumber('report');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Citizens
    Route::get('/my-reports', [ReportController::class, 'mine']);
    Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:submissions');
    Route::post('/reports/{report}/upvote', [ReportController::class, 'upvote'])->whereNumber('report');

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->whereUuid('notification');

    // Municipal staff: agents are limited to their own service, in the queries and in ReportPolicy.
    Route::middleware('role:agent,admin')->group(function () {
        Route::get('/dashboard/reports', [ReportController::class, 'manageable']);
        Route::get('/dashboard/reports/export', [AnalyticsController::class, 'exportReports']);
        Route::get('/analytics', [AnalyticsController::class, 'index']);
        Route::get('/analytics/export', [AnalyticsController::class, 'exportStatistics']);
        Route::patch('/reports/{report}/status', [ReportController::class, 'updateStatus'])->whereNumber('report');
        Route::patch('/reports/{report}/triage', [ReportController::class, 'triage'])->whereNumber('report');
    });

    Route::middleware('role:admin')->group(function () {
        Route::apiResource('services', ServiceController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('agents', AgentController::class)->only(['index', 'store', 'update', 'destroy']);
    });
});
