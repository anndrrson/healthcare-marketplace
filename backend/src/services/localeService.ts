/**
 * Locale Service
 *
 * Provides internationalization (i18n) support for the healthcare marketplace:
 * - Localized specialty names
 * - Localized error messages
 * - Date and phone formatting per locale
 * - Currency formatting
 *
 * Supported locales: en-US, en-GB, en-AU, en-CA, de-DE, fr-FR, ja-JP, pt-BR, es-MX, es-ES
 */

import { logger } from '../utils/logger.js';
import * as fs from 'fs';
import * as path from 'path';

// Types
export type SupportedLocale =
  | 'en-US'
  | 'en-GB'
  | 'en-AU'
  | 'en-CA'
  | 'de-DE'
  | 'fr-FR'
  | 'ja-JP'
  | 'pt-BR'
  | 'es-MX'
  | 'es-ES'
  | 'it-IT'
  | 'nl-NL';

export type TranslationKey =
  | 'specialty'
  | 'error'
  | 'common'
  | 'search'
  | 'booking'
  | 'profile';

export interface LocaleConfig {
  locale: SupportedLocale;
  language: string;
  country: string;
  dateFormat: string;
  timeFormat: string;
  phoneFormat: string;
  distanceUnit: 'mi' | 'km';
  currencyCode: string;
  currencySymbol: string;
}

export interface TranslationData {
  specialties: Record<string, string>;
  errors: Record<string, string>;
  common: Record<string, string>;
  search: Record<string, string>;
  booking: Record<string, string>;
  profile: Record<string, string>;
}

// Locale configurations
const LOCALE_CONFIGS: Record<SupportedLocale, LocaleConfig> = {
  'en-US': {
    locale: 'en-US',
    language: 'en',
    country: 'US',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: 'h:mm A',
    phoneFormat: '(XXX) XXX-XXXX',
    distanceUnit: 'mi',
    currencyCode: 'USD',
    currencySymbol: '$',
  },
  'en-GB': {
    locale: 'en-GB',
    language: 'en',
    country: 'GB',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: 'XXXXX XXXXXX',
    distanceUnit: 'mi',
    currencyCode: 'GBP',
    currencySymbol: '£',
  },
  'en-AU': {
    locale: 'en-AU',
    language: 'en',
    country: 'AU',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'h:mm A',
    phoneFormat: 'XXXX XXX XXX',
    distanceUnit: 'km',
    currencyCode: 'AUD',
    currencySymbol: 'A$',
  },
  'en-CA': {
    locale: 'en-CA',
    language: 'en',
    country: 'CA',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: 'h:mm A',
    phoneFormat: '(XXX) XXX-XXXX',
    distanceUnit: 'km',
    currencyCode: 'CAD',
    currencySymbol: 'C$',
  },
  'de-DE': {
    locale: 'de-DE',
    language: 'de',
    country: 'DE',
    dateFormat: 'DD.MM.YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: 'XXXX XXXXXXX',
    distanceUnit: 'km',
    currencyCode: 'EUR',
    currencySymbol: '€',
  },
  'fr-FR': {
    locale: 'fr-FR',
    language: 'fr',
    country: 'FR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: 'XX XX XX XX XX',
    distanceUnit: 'km',
    currencyCode: 'EUR',
    currencySymbol: '€',
  },
  'ja-JP': {
    locale: 'ja-JP',
    language: 'ja',
    country: 'JP',
    dateFormat: 'YYYY年MM月DD日',
    timeFormat: 'HH:mm',
    phoneFormat: 'XXX-XXXX-XXXX',
    distanceUnit: 'km',
    currencyCode: 'JPY',
    currencySymbol: '¥',
  },
  'pt-BR': {
    locale: 'pt-BR',
    language: 'pt',
    country: 'BR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: '(XX) XXXXX-XXXX',
    distanceUnit: 'km',
    currencyCode: 'BRL',
    currencySymbol: 'R$',
  },
  'es-MX': {
    locale: 'es-MX',
    language: 'es',
    country: 'MX',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'h:mm A',
    phoneFormat: 'XX XXXX XXXX',
    distanceUnit: 'km',
    currencyCode: 'MXN',
    currencySymbol: '$',
  },
  'es-ES': {
    locale: 'es-ES',
    language: 'es',
    country: 'ES',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: 'XXX XX XX XX',
    distanceUnit: 'km',
    currencyCode: 'EUR',
    currencySymbol: '€',
  },
  'it-IT': {
    locale: 'it-IT',
    language: 'it',
    country: 'IT',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: 'XXX XXX XXXX',
    distanceUnit: 'km',
    currencyCode: 'EUR',
    currencySymbol: '€',
  },
  'nl-NL': {
    locale: 'nl-NL',
    language: 'nl',
    country: 'NL',
    dateFormat: 'DD-MM-YYYY',
    timeFormat: 'HH:mm',
    phoneFormat: 'XX XXXXXXXX',
    distanceUnit: 'km',
    currencyCode: 'EUR',
    currencySymbol: '€',
  },
};

// Country to default locale mapping
const COUNTRY_TO_LOCALE: Record<string, SupportedLocale> = {
  US: 'en-US',
  GB: 'en-GB',
  AU: 'en-AU',
  CA: 'en-CA',
  DE: 'de-DE',
  FR: 'fr-FR',
  JP: 'ja-JP',
  BR: 'pt-BR',
  MX: 'es-MX',
  ES: 'es-ES',
  IT: 'it-IT',
  NL: 'nl-NL',
  // Default English for other English-speaking countries
  NZ: 'en-AU',
  SG: 'en-GB',
  IN: 'en-GB',
  IE: 'en-GB',
};

class LocaleService {
  private translations: Map<SupportedLocale, TranslationData> = new Map();
  private defaultLocale: SupportedLocale = 'en-US';
  private localesPath: string;

  constructor() {
    // Resolve the locales directory path
    this.localesPath = path.resolve(__dirname, '../locales');
  }

  /**
   * Initialize the locale service by loading all translation files
   */
  async initialize(): Promise<void> {
    logger.info('Initializing locale service');

    for (const locale of Object.keys(LOCALE_CONFIGS) as SupportedLocale[]) {
      try {
        await this.loadTranslations(locale);
      } catch (error) {
        logger.warn({ locale, error }, 'Failed to load translations, using fallback');
      }
    }

    logger.info({ loadedLocales: this.translations.size }, 'Locale service initialized');
  }

  /**
   * Load translations for a specific locale
   */
  private async loadTranslations(locale: SupportedLocale): Promise<void> {
    const filePath = path.join(this.localesPath, `${locale.split('-')[0]}.json`);

    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        const data = JSON.parse(content) as TranslationData;
        this.translations.set(locale, data);
      } else {
        // If specific locale file doesn't exist, try to use a fallback
        const fallbackPath = path.join(this.localesPath, 'en.json');
        if (fs.existsSync(fallbackPath)) {
          const content = fs.readFileSync(fallbackPath, 'utf-8');
          const data = JSON.parse(content) as TranslationData;
          this.translations.set(locale, data);
        }
      }
    } catch (error) {
      logger.warn({ locale, filePath, error }, 'Error loading translation file');
    }
  }

  /**
   * Get the locale configuration for a country
   */
  getLocaleForCountry(countryCode: string): SupportedLocale {
    return COUNTRY_TO_LOCALE[countryCode] || this.defaultLocale;
  }

  /**
   * Get the locale configuration
   */
  getConfig(locale: SupportedLocale): LocaleConfig {
    return LOCALE_CONFIGS[locale] || LOCALE_CONFIGS[this.defaultLocale];
  }

  /**
   * Translate a key
   */
  translate(
    key: string,
    locale: SupportedLocale = this.defaultLocale,
    category: TranslationKey = 'common',
    params?: Record<string, string | number>
  ): string {
    const translations = this.translations.get(locale) || this.translations.get(this.defaultLocale);

    if (!translations) {
      return key;
    }

    const categoryData = translations[category === 'specialty' ? 'specialties' : `${category}s` as keyof TranslationData] as Record<string, string> | undefined;
    let text = categoryData?.[key] || key;

    // Replace parameters
    if (params) {
      for (const [param, value] of Object.entries(params)) {
        text = text.replace(new RegExp(`{{${param}}}`, 'g'), String(value));
      }
    }

    return text;
  }

  /**
   * Get localized specialty name
   */
  getSpecialtyName(specialty: string, locale: SupportedLocale = this.defaultLocale): string {
    return this.translate(specialty, locale, 'specialty');
  }

  /**
   * Get localized error message
   */
  getErrorMessage(errorKey: string, locale: SupportedLocale = this.defaultLocale, params?: Record<string, string | number>): string {
    return this.translate(errorKey, locale, 'error', params);
  }

  /**
   * Format a date according to locale
   */
  formatDate(date: Date, locale: SupportedLocale = this.defaultLocale): string {
    try {
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
    } catch {
      return date.toISOString().split('T')[0];
    }
  }

  /**
   * Format a time according to locale
   */
  formatTime(date: Date, locale: SupportedLocale = this.defaultLocale): string {
    try {
      const config = this.getConfig(locale);
      const is12Hour = config.timeFormat.includes('A') || config.timeFormat.includes('a');

      return new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: is12Hour,
      }).format(date);
    } catch {
      return date.toTimeString().slice(0, 5);
    }
  }

  /**
   * Format a date and time according to locale
   */
  formatDateTime(date: Date, locale: SupportedLocale = this.defaultLocale): string {
    return `${this.formatDate(date, locale)} ${this.formatTime(date, locale)}`;
  }

  /**
   * Format a phone number according to locale
   */
  formatPhone(phone: string, locale: SupportedLocale = this.defaultLocale): string {
    // Remove all non-digit characters
    const digits = phone.replace(/\D/g, '');
    const config = this.getConfig(locale);

    // Country-specific formatting
    switch (config.country) {
      case 'US':
      case 'CA':
        if (digits.length === 10) {
          return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
        } else if (digits.length === 11 && digits[0] === '1') {
          return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
        }
        break;

      case 'GB':
        if (digits.length === 11 && digits.startsWith('0')) {
          return `${digits.slice(0, 5)} ${digits.slice(5)}`;
        } else if (digits.length === 10) {
          return `${digits.slice(0, 4)} ${digits.slice(4)}`;
        }
        break;

      case 'DE':
        if (digits.length >= 10) {
          return `${digits.slice(0, 4)} ${digits.slice(4)}`;
        }
        break;

      case 'FR':
        if (digits.length === 10) {
          return digits.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');
        }
        break;

      case 'JP':
        if (digits.length === 11) {
          return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
        } else if (digits.length === 10) {
          return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
        }
        break;

      case 'BR':
        if (digits.length === 11) {
          return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
        }
        break;

      case 'MX':
        if (digits.length === 10) {
          return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
        }
        break;

      case 'AU':
        if (digits.length === 10) {
          return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
        }
        break;
    }

    // If no specific format matched, return with basic grouping
    return phone;
  }

  /**
   * Format a distance value according to locale
   */
  formatDistance(value: number, locale: SupportedLocale = this.defaultLocale): string {
    const config = this.getConfig(locale);
    const unit = config.distanceUnit;

    // Convert if needed (assuming input is in miles)
    let displayValue = value;
    if (unit === 'km') {
      displayValue = value * 1.60934;
    }

    const formatted = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 1,
    }).format(displayValue);

    return `${formatted} ${unit}`;
  }

  /**
   * Format a currency value according to locale
   */
  formatCurrency(value: number, locale: SupportedLocale = this.defaultLocale): string {
    const config = this.getConfig(locale);

    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: config.currencyCode,
      }).format(value);
    } catch {
      return `${config.currencySymbol}${value.toFixed(2)}`;
    }
  }

  /**
   * Get all supported locales
   */
  getSupportedLocales(): SupportedLocale[] {
    return Object.keys(LOCALE_CONFIGS) as SupportedLocale[];
  }

  /**
   * Check if a locale is supported
   */
  isSupported(locale: string): locale is SupportedLocale {
    return locale in LOCALE_CONFIGS;
  }

  /**
   * Get the distance unit for a country
   */
  getDistanceUnit(countryCode: string): 'mi' | 'km' {
    const locale = this.getLocaleForCountry(countryCode);
    return this.getConfig(locale).distanceUnit;
  }

  /**
   * Determine the best locale from Accept-Language header
   */
  parseAcceptLanguage(acceptLanguage: string): SupportedLocale {
    if (!acceptLanguage) {
      return this.defaultLocale;
    }

    // Parse Accept-Language header
    const languages = acceptLanguage
      .split(',')
      .map(lang => {
        const [locale, q = 'q=1'] = lang.trim().split(';');
        const quality = parseFloat(q.replace('q=', '')) || 1;
        return { locale: locale.trim(), quality };
      })
      .sort((a, b) => b.quality - a.quality);

    // Find the best match
    for (const { locale } of languages) {
      // Try exact match
      if (this.isSupported(locale)) {
        return locale;
      }

      // Try language-only match
      const langOnly = locale.split('-')[0];
      for (const supportedLocale of this.getSupportedLocales()) {
        if (supportedLocale.startsWith(langOnly)) {
          return supportedLocale;
        }
      }
    }

    return this.defaultLocale;
  }
}

// Singleton instance
export const localeService = new LocaleService();
