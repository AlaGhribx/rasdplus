<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_always_creates_a_citizen(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Amina Test', 'email' => 'amina@example.com', 'password' => 'password',
            'password_confirmation' => 'password', 'role' => 'admin', 'service_id' => 1,
        ])->assertCreated()->assertJsonPath('user.role', 'citizen')->assertJsonStructure(['token']);

        $user = User::firstWhere('email', 'amina@example.com');
        $this->assertSame(UserRole::Citizen, $user->role);
        $this->assertNull($user->service_id);
    }

    public function test_a_token_gives_access_until_logout(): void
    {
        User::factory()->create(['email' => 'user@example.com']);
        $token = $this->postJson('/api/login', ['email' => 'user@example.com', 'password' => 'password'])
            ->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('data.email', 'user@example.com');
        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_errors_follow_the_language_of_the_client(): void
    {
        $credentials = ['email' => 'nobody@example.com', 'password' => 'wrong'];

        $this->withHeader('Accept-Language', 'fr')->postJson('/api/login', $credentials)
            ->assertUnprocessable()->assertJsonPath('errors.email.0', 'E-mail ou mot de passe incorrect.');
        $this->withHeader('Accept-Language', 'ar')->postJson('/api/login', $credentials)
            ->assertJsonPath('errors.email.0', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }

    public function test_repeated_failed_logins_are_throttled(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/login', ['email' => 'target@example.com', 'password' => 'wrong'])->assertUnprocessable();
        }

        $this->postJson('/api/login', ['email' => 'target@example.com', 'password' => 'wrong'])->assertTooManyRequests();
    }
}
