import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DistanceUnit } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format phone number for display
 * Supports international formats based on country code
 */
export function formatPhoneNumber(
  phone: string | null | undefined,
  countryCode: string = 'US'
): string {
  if (!phone) return '';

  const digits = phone.replace(/\D/g, '');

  // US/Canada format
  if (countryCode === 'US' || countryCode === 'CA') {
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    } else if (digits.length === 11 && digits.startsWith('1')) {
      return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
    }
  }

  // UK format
  if (countryCode === 'GB') {
    if (digits.length === 11 && digits.startsWith('0')) {
      return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    }
  }

  // For other countries, return as-is or with basic formatting
  return phone;
}

/**
 * Format date for display (locale-aware)
 */
export function formatDate(date: string | Date, locale: string = 'en-US'): string {
  const d = new Date(date);
  return d.toLocaleDateString(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Format date and time for display (locale-aware)
 */
export function formatDateTime(date: string | Date, locale: string = 'en-US'): string {
  const d = new Date(date);
  return d.toLocaleString(locale, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Format time for display
 */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

/**
 * Format distance with unit (international support)
 */
export function formatDistance(distance: number, unit: DistanceUnit = 'mi'): string {
  if (unit === 'km') {
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }
    return `${distance.toFixed(1)} km`;
  }

  // Miles
  if (distance < 0.1) {
    return `${Math.round(distance * 5280)} ft`;
  }
  return `${distance.toFixed(1)} mi`;
}

/**
 * Legacy formatDistance for backward compatibility (miles only)
 * @deprecated Use formatDistance(distance, unit) instead
 */
export function formatDistanceMiles(miles: number): string {
  return formatDistance(miles, 'mi');
}

/**
 * Convert distance between units
 */
export function convertDistance(
  distance: number,
  from: DistanceUnit,
  to: DistanceUnit
): number {
  if (from === to) return distance;
  return from === 'mi' ? distance * 1.60934 : distance * 0.621371;
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(date: string | Date, locale: string = 'en'): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes === 0) {
        return getRelativeTimeString('just_now', locale);
      }
      return getRelativeTimeString('minutes_ago', locale, diffMinutes);
    }
    return getRelativeTimeString('hours_ago', locale, diffHours);
  }

  if (diffDays === 1) {
    return getRelativeTimeString('yesterday', locale);
  }

  if (diffDays < 7) {
    return getRelativeTimeString('days_ago', locale, diffDays);
  }

  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return getRelativeTimeString('weeks_ago', locale, weeks);
  }

  return formatDate(d, locale);
}

// Relative time strings for different locales
function getRelativeTimeString(
  key: string,
  locale: string,
  value?: number
): string {
  const strings: Record<string, Record<string, string>> = {
    en: {
      just_now: 'Just now',
      minutes_ago: `${value} minute${value === 1 ? '' : 's'} ago`,
      hours_ago: `${value} hour${value === 1 ? '' : 's'} ago`,
      yesterday: 'Yesterday',
      days_ago: `${value} days ago`,
      weeks_ago: `${value} week${value === 1 ? '' : 's'} ago`,
    },
    es: {
      just_now: 'Ahora mismo',
      minutes_ago: `hace ${value} minuto${value === 1 ? '' : 's'}`,
      hours_ago: `hace ${value} hora${value === 1 ? '' : 's'}`,
      yesterday: 'Ayer',
      days_ago: `hace ${value} días`,
      weeks_ago: `hace ${value} semana${value === 1 ? '' : 's'}`,
    },
    fr: {
      just_now: 'À l\'instant',
      minutes_ago: `il y a ${value} minute${value === 1 ? '' : 's'}`,
      hours_ago: `il y a ${value} heure${value === 1 ? '' : 's'}`,
      yesterday: 'Hier',
      days_ago: `il y a ${value} jours`,
      weeks_ago: `il y a ${value} semaine${value === 1 ? '' : 's'}`,
    },
    de: {
      just_now: 'Gerade eben',
      minutes_ago: `vor ${value} Minute${value === 1 ? '' : 'n'}`,
      hours_ago: `vor ${value} Stunde${value === 1 ? '' : 'n'}`,
      yesterday: 'Gestern',
      days_ago: `vor ${value} Tagen`,
      weeks_ago: `vor ${value} Woche${value === 1 ? '' : 'n'}`,
    },
    pt: {
      just_now: 'Agora mesmo',
      minutes_ago: `há ${value} minuto${value === 1 ? '' : 's'}`,
      hours_ago: `há ${value} hora${value === 1 ? '' : 's'}`,
      yesterday: 'Ontem',
      days_ago: `há ${value} dias`,
      weeks_ago: `há ${value} semana${value === 1 ? '' : 's'}`,
    },
    ja: {
      just_now: 'たった今',
      minutes_ago: `${value}分前`,
      hours_ago: `${value}時間前`,
      yesterday: '昨日',
      days_ago: `${value}日前`,
      weeks_ago: `${value}週間前`,
    },
  };

  const langCode = locale.split('-')[0] || 'en';
  const localeStrings = strings[langCode] || strings.en;
  return localeStrings[key] || strings.en[key];
}

/**
 * Get initials from a name
 */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Truncate a string
 */
export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate phone format (international support)
 */
export function validatePhone(phone: string, countryCode: string = 'US'): boolean {
  const digits = phone.replace(/\D/g, '');

  switch (countryCode) {
    case 'US':
    case 'CA':
      return digits.length === 10 || (digits.length === 11 && digits.startsWith('1'));
    case 'GB':
      return digits.length === 10 || digits.length === 11;
    case 'AU':
      return digits.length === 9 || digits.length === 10;
    case 'DE':
    case 'FR':
      return digits.length >= 9 && digits.length <= 12;
    default:
      return digits.length >= 7 && digits.length <= 15;
  }
}

/**
 * Get status color for bookings
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'confirmed':
      return 'success';
    case 'cancelled':
      return 'danger';
    case 'completed':
      return 'primary';
    default:
      return 'gray';
  }
}

/**
 * Get postal code placeholder based on country
 */
export function getPostalCodePlaceholder(countryCode: string): string {
  const placeholders: Record<string, string> = {
    US: 'ZIP code',
    CA: 'Postal code',
    GB: 'Postcode',
    AU: 'Postcode',
    DE: 'Postleitzahl',
    FR: 'Code postal',
    JP: '郵便番号',
    IN: 'PIN code',
    BR: 'CEP',
    MX: 'Código postal',
  };
  return placeholders[countryCode] || 'Postal code';
}

/**
 * Get postal code pattern based on country
 */
export function getPostalCodePattern(countryCode: string): string {
  const patterns: Record<string, string> = {
    US: '[0-9]{5}(-[0-9]{4})?',
    CA: '[A-Za-z][0-9][A-Za-z] ?[0-9][A-Za-z][0-9]',
    GB: '[A-Za-z]{1,2}[0-9][A-Za-z0-9]? ?[0-9][A-Za-z]{2}',
    AU: '[0-9]{4}',
    DE: '[0-9]{5}',
    FR: '[0-9]{5}',
    JP: '[0-9]{3}-?[0-9]{4}',
    IN: '[0-9]{6}',
    BR: '[0-9]{5}-?[0-9]{3}',
    MX: '[0-9]{5}',
  };
  return patterns[countryCode] || '.*';
}

/**
 * Get country flag emoji
 */
export function getCountryFlag(countryCode: string): string {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
