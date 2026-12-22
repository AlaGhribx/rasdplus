<?php

namespace Tests;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /**
     * Guards keep the first user they resolve, so they are reset when a test switches accounts.
     */
    public function actingAs(Authenticatable $user, $guard = null): static
    {
        $this->app['auth']->forgetGuards();

        return parent::actingAs($user, $guard);
    }
}
