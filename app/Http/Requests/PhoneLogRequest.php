<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PhoneLogRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('web')->check();
    }

    public function rules(): array
    {
        return [
            'log_date' => ['nullable', 'date'],
            'log_time' => ['nullable', 'string', 'max:20'],
            'caller' => ['nullable', 'string', 'max:255'],
            'caller_number' => ['nullable', 'string', 'max:50'],
            'destination' => ['nullable', 'string', 'max:255'],
            'destination_number' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
            'officer_id' => ['nullable', 'string', 'max:36', 'exists:employees,id'],
        ];
    }
}
