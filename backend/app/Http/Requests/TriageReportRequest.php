<?php

namespace App\Http\Requests;

use App\Enums\ReportPriority;
use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TriageReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', $this->route('report'));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        // The responsible agent must belong to the service that will handle the report.
        $serviceId = $this->integer('service_id') ?: $this->route('report')->service_id;

        return [
            'priority' => ['sometimes', 'required', Rule::enum(ReportPriority::class)],
            'service_id' => ['sometimes', 'required', 'integer', 'exists:services,id'],
            'assigned_agent_id' => [
                'sometimes', 'nullable', 'integer',
                Rule::exists('users', 'id')->where('role', UserRole::Agent->value)->where('service_id', $serviceId),
            ],
        ];
    }
}
