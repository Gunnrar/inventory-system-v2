<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateEmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'mac_address' => [
                'nullable', 'string',
                'regex:/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/',
                Rule::unique('employees', 'mac_address')->ignore($this->route('employee')),
            ],
            'assigned_cpu' => ['nullable', 'string', 'max:255'],
            'assigned_ram' => ['nullable', 'string', 'max:255'],
            'assigned_gpu' => ['nullable', 'string', 'max:255'],
            'assigned_storage' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'mac_address.regex' => 'MAC address must be in the format 00:1A:2B:3C:4D:5E.',
            'mac_address.unique' => 'This MAC address is already assigned to another employee.',
        ];
    }
}
