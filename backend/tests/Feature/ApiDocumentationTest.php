<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Symfony\Component\Yaml\Yaml;
use Tests\TestCase;

class ApiDocumentationTest extends TestCase
{
    public function test_the_openapi_file_describes_exactly_the_routes_of_the_api(): void
    {
        $documented = [];
        foreach (Yaml::parseFile(public_path('docs/openapi.yaml'))['paths'] as $path => $operations) {
            foreach (array_intersect(array_keys($operations), ['get', 'post', 'put', 'patch', 'delete']) as $method) {
                $documented[] = strtoupper($method).' api'.$path;
            }
        }

        $registered = collect(Route::getRoutes()->getRoutes())
            ->filter(fn ($route): bool => str_starts_with($route->uri(), 'api/'))
            ->map(fn ($route): string => $route->methods()[0].' '.$route->uri())->values()->all();

        $this->assertEqualsCanonicalizing($registered, $documented);
    }
}
