<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TicketStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('web')->check();
    }

    public function rules(): array
    {
        return [
            'code' => ['nullable', 'string', 'max:100', 'unique:tickets,code'],
            'title' => ['required', 'string', 'max:255'],
            'reporter' => ['nullable', 'string', 'max:255'],
            'reporter_employee_id' => ['nullable', 'string', 'max:36', 'exists:employees,id'],
            'department' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'category_id' => ['nullable', 'string', 'max:36', 'exists:problem_categories,id'],
            'technician_id' => ['nullable', 'string', 'max:36', 'exists:technicians,id'],
            'priority' => ['required', 'in:Low,Medium,High,Critical'],
            'status' => ['nullable', 'in:Pending,Open,Assigned,Progress,Done,Close'],
            'description' => ['nullable', 'string'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ];
    }
}
