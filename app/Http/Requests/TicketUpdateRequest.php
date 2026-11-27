<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TicketUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('web')->check();
    }

    public function rules(): array
    {
        $ticketId = $this->route('id') ?? $this->route('ticket') ?? $this->input('id');

        return [
            'code' => ['sometimes', 'nullable', 'string', 'max:100', 'unique:tickets,code,' . $ticketId . ',id'],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'reporter' => ['sometimes', 'nullable', 'string', 'max:255'],
            'reporter_employee_id' => ['sometimes', 'nullable', 'string', 'max:36', 'exists:employees,id'],
            'department' => ['sometimes', 'nullable', 'string', 'max:255'],
            'area' => ['sometimes', 'nullable', 'string', 'max:255'],
            'category_id' => ['sometimes', 'nullable', 'string', 'max:36', 'exists:problem_categories,id'],
            'technician_id' => ['sometimes', 'nullable', 'string', 'max:36', 'exists:technicians,id'],
            'priority' => ['sometimes', 'required', 'in:Low,Medium,High,Critical'],
            'status' => ['sometimes', 'required', 'in:Pending,Open,Assigned,Progress,Done,Close'],
            'description' => ['sometimes', 'nullable', 'string'],
            'notes' => ['sometimes', 'nullable', 'string'],
            'attachment' => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:2048'],
        ];
    }
}
