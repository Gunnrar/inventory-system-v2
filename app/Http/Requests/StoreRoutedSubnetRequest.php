<?php

namespace App\Http\Requests;

use App\Rules\ValidSubnetPrefix;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoutedSubnetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Trim whitespace before validating so ' 192.168.10 ' stores as '192.168.10'.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'subnet' => trim((string) $this->input('subnet')),
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'subnet' => ['required', 'string', 'max:15', new ValidSubnetPrefix, Rule::unique('routed_subnets', 'subnet')],
            'max_host' => ['required', 'integer', 'min:0', 'max:255'],
            'enabled' => ['boolean'],
        ];
    }
}
