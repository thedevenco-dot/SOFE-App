/**
 * SOFE Phone Number Validation and E.164 Normalization Utilities
 */

export interface CountryCodeOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
}

export const SUPPORTED_COUNTRY_CODES: CountryCodeOption[] = [
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦' },
];

export interface PhoneValidationResult {
  isValid: boolean;
  e164: string;
  error?: string;
}

/**
 * Normalizes user input into standard E.164 format (+[country][national_number])
 * Defaults to India (+91) if no country dial code is provided.
 */
export function normalizePhoneNumber(
  rawInput: string,
  selectedDialCode = '+91',
): PhoneValidationResult {
  if (!rawInput || typeof rawInput !== 'string') {
    return {
      isValid: false,
      e164: '',
      error: 'Please enter a mobile number.',
    };
  }

  // Strip spaces, dashes, parentheses, dots
  let cleaned = rawInput.trim().replace(/[\s\-\(\)\.]/g, '');

  // Handle leading international '+'
  if (cleaned.startsWith('+')) {
    const digitsOnly = cleaned.slice(1).replace(/\D/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      return {
        isValid: false,
        e164: '',
        error: 'International phone numbers must contain between 8 and 15 digits.',
      };
    }
    const e164 = `+${digitsOnly}`;
    return { isValid: true, e164 };
  }

  // Strip leading zero if present in domestic national input (e.g., 09876543210 -> 9876543210)
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.slice(1);
  }

  const digits = cleaned.replace(/\D/g, '');

  if (digits.length < 8 || digits.length > 15) {
    return {
      isValid: false,
      e164: '',
      error: 'Please enter a valid mobile number (8 to 15 digits).',
    };
  }

  const dial = selectedDialCode.startsWith('+') ? selectedDialCode : `+${selectedDialCode}`;
  const e164 = `${dial}${digits}`;

  // Validate E.164 pattern: + followed by 8 to 15 non-zero-prefixed digits
  const e164Regex = /^\+[1-9]\d{7,14}$/;
  if (!e164Regex.test(e164)) {
    return {
      isValid: false,
      e164: '',
      error: 'The mobile number format is invalid.',
    };
  }

  return { isValid: true, e164 };
}

/**
 * Formats an E.164 phone number for readable user display
 */
export function formatPhoneForDisplay(e164: string): string {
  if (!e164) return '';
  if (e164.startsWith('+91') && e164.length === 13) {
    // +91 XXXXX XXXXX
    return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  }
  if (e164.startsWith('+1') && e164.length === 12) {
    // +1 (XXX) XXX-XXXX
    return `+1 (${e164.slice(2, 5)}) ${e164.slice(5, 8)}-${e164.slice(8)}`;
  }
  return e164;
}
