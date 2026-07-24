<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreEmployeeRequest extends FormRequest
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
                'unique:employees,mac_address',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'mac_address.regex' => 'MAC address must be in the format 00:1A:2B:3C:4D:5E.',
        ];
    }
}
