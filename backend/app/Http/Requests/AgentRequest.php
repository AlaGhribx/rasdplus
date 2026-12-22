<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AgentRequest extends FormRequest
{
    /**
     * Used for creation and update; an empty password on update keeps the current one.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $agent = $this->route('agent');

        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($agent)],
            'phone' => ['nullable', 'string', 'regex:/^\+?[0-9 ]{8,18}$/'],
            'password' => [$agent ? 'nullable' : 'required', Password::min(8)],
            'service_id' => ['required', 'integer', 'exists:services,id'],
        ];
    }
}
