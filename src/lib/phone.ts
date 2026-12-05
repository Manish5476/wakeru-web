import type { MarketplaceRegionCode } from '@/stores/region.store';

export interface CountryDialCodeOption {
  iso2: string;
  name: string;
  dialCode: string;
  flag: string;
  minDigits: number;
  maxDigits: number;
}

export const COUNTRY_DIAL_CODES: CountryDialCodeOption[] = [
  { iso2: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', minDigits: 10, maxDigits: 10 },
  { iso2: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', minDigits: 10, maxDigits: 10 },
  { iso2: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', minDigits: 10, maxDigits: 10 },
  { iso2: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', minDigits: 9, maxDigits: 11 },
  { iso2: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', minDigits: 8, maxDigits: 8 },
  { iso2: 'AE', name: 'UAE', dialCode: '+971', flag: '🇦🇪', minDigits: 8, maxDigits: 9 },
  { iso2: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', minDigits: 9, maxDigits: 9 },
  { iso2: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', minDigits: 8, maxDigits: 12 },
  { iso2: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', minDigits: 9, maxDigits: 9 },
  { iso2: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', minDigits: 9, maxDigits: 9 },
  { iso2: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', minDigits: 9, maxDigits: 11 },
  { iso2: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', minDigits: 9, maxDigits: 9 },
  { iso2: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', minDigits: 9, maxDigits: 9 },
  { iso2: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', minDigits: 9, maxDigits: 9 },
  { iso2: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', minDigits: 9, maxDigits: 12 },
  { iso2: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', minDigits: 9, maxDigits: 10 },
  { iso2: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', minDigits: 9, maxDigits: 10 },
  { iso2: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', minDigits: 10, maxDigits: 10 },
  { iso2: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', minDigits: 9, maxDigits: 9 },
  { iso2: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', minDigits: 10, maxDigits: 10 },
  { iso2: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', minDigits: 9, maxDigits: 11 },
  { iso2: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', minDigits: 9, maxDigits: 9 },
];

export function getDefaultCountryIsoForRegion(region: MarketplaceRegionCode): string {
  if (region === 'US') return 'US';
  if (region === 'EU') return 'FR';
  if (region === 'SEA') return 'SG';
  return 'IN';
}

export function findCountryOptionByIso(iso2: string): CountryDialCodeOption {
  const upper = String(iso2 || 'IN').toUpperCase();
  return (
    COUNTRY_DIAL_CODES.find((c) => c.iso2 === upper) || COUNTRY_DIAL_CODES[0]
  );
}

export function splitPhoneNumber(
  rawValue: string,
  fallbackIso2 = 'IN',
): { iso2: string; nationalDigits: string } {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) {
    return { iso2: fallbackIso2, nationalDigits: '' };
  }

  if (trimmed.startsWith('+')) {
    const sorted = [...COUNTRY_DIAL_CODES].sort(
      (a, b) => b.dialCode.length - a.dialCode.length,
    );
    for (const option of sorted) {
      if (trimmed.startsWith(option.dialCode)) {
        const rest = trimmed
          .slice(option.dialCode.length)
          .replace(/\D/g, '');
        return { iso2: option.iso2, nationalDigits: rest };
      }
    }
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return { iso2: 'IN', nationalDigits: digits.slice(2) };
  }
  return { iso2: fallbackIso2, nationalDigits: digits };
}

export function formatE164Phone(iso2: string, nationalDigits: string): string {
  const digits = String(nationalDigits || '').replace(/\D/g, '');
  if (!digits) return '';
  const option = findCountryOptionByIso(iso2);
  return `${option.dialCode}${digits}`;
}

export function validatePhoneInput(
  rawValue: string,
  fallbackIso2 = 'IN',
): { valid: boolean; e164: string; error?: string } {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) {
    return { valid: true, e164: '' };
  }
  const { iso2, nationalDigits } = splitPhoneNumber(trimmed, fallbackIso2);
  const option = findCountryOptionByIso(iso2);

  if (nationalDigits.length < option.minDigits || nationalDigits.length > option.maxDigits) {
    return {
      valid: false,
      e164: formatE164Phone(iso2, nationalDigits),
      error: `Enter a valid ${option.name} phone number (${option.minDigits}${
        option.minDigits !== option.maxDigits ? `-${option.maxDigits}` : ''
      } digits after ${option.dialCode}).`,
    };
  }

  return {
    valid: true,
    e164: formatE164Phone(iso2, nationalDigits),
  };
}
