<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Validates a three-octet IPv4 subnet prefix such as 192.168.10.
 *
 * Rejects CIDR notation (192.168.10.0/24), full host addresses (192.168.10.1),
 * incomplete prefixes (192.168), and out-of-range octets (999.168.10).
 */
class ValidSubnetPrefix implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $value = trim((string) $value);

        if (! preg_match('/^\d{1,3}(\.\d{1,3}){2}$/', $value)) {
            $fail('The :attribute must be a valid IPv4 subnet prefix (e.g. 192.168.10).');

            return;
        }

        foreach (explode('.', $value) as $octet) {
            if ((int) $octet > 255) {
                $fail('The :attribute must contain octets between 0 and 255.');

                return;
            }
        }
    }
}
