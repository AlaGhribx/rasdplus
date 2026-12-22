<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('auth', fn (Request $request): array => [
            Limit::perMinute(30)->by($request->ip()),
            Limit::perMinute(10)->by($request->ip().'|'.mb_strtolower((string) $request->input('email'))),
        ]);

        // Slows down spam without blocking a citizen who reports several problems on the same walk.
        RateLimiter::for('submissions', fn (Request $request): Limit => Limit::perMinute(20)->by($request->user()->id));
    }
}
