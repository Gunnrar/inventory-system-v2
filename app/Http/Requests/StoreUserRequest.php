<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'username' => ['required', 'string', 'max:100', 'unique:users,username'],
            // 'name' => ['required', 'string', 'max:255'],
            // 'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            // 'role' => ['required', 'in:IT Administrator,IT Support Staff'],
            // 'status' => ['required', 'in:Active,Inactive'],
            'password' => ['required', 'string', 'min:8'],
        ];
    }
}
