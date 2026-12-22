<?php

namespace App\Http\Requests;

use App\Enums\ReportStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReportStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', $this->route('report'));
    }

    /**
     * Only the next steps of the workflow are accepted, and a rejection must be explained to the citizen.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $allowed = $this->route('report')->status->transitionsFor($this->user()->role);

        return [
            'status' => ['required', Rule::in(array_column($allowed, 'value'))],
            'comment' => ['nullable', 'required_if:status,'.ReportStatus::Rejected->value, 'string', 'max:2000'],
            'resolution_image' => [
                'nullable', 'image', 'mimes:jpg,jpeg,png,webp',
                'max:'.config('rasdplus.photo.max_upload_kb'),
                Rule::dimensions()->maxWidth(8200)->maxHeight(8200),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'status.in' => __('messages.invalid_transition'),
            'comment.required_if' => __('messages.rejection_needs_comment'),
        ];
    }
}
