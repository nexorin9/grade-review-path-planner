/**
 * 国际化工具
 * 支持中英文界面切换
 */

export type Locale = 'zh' | 'en';

let currentLocale: Locale = 'zh';

// Default translations (Chinese)
const translations: Record<Locale, Record<string, string>> = {
  zh: {},
  en: {}
};

/**
 * Load translations from locale files
 */
export async function loadTranslations(locale: Locale): Promise<void> {
  try {
    const response = await fetch(`/locales/${locale}.json`);
    if (response.ok) {
      translations[locale] = await response.json() as Record<string, string>;
    }
  } catch (error) {
    console.error(`Failed to load ${locale} translations:`, error);
  }
}

/**
 * Initialize i18n with default locale
 */
export async function initI18n(defaultLocale: Locale = 'zh'): Promise<void> {
  currentLocale = defaultLocale;
  await loadTranslations('zh');
  await loadTranslations('en');
}

/**
 * Get current locale
 */
export function getLocale(): Locale {
  return currentLocale;
}

/**
 * Set current locale
 */
export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

/**
 * Translate a key
 * @param key - dot notation key like 'common.submit' or 'gantt.task'
 * @param params - optional replacement parameters
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const keys = key.split('.');
  let value: any = translations[currentLocale];

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      // Fallback to Chinese if key not found
      value = translations.zh;
      for (const k2 of keys) {
        if (value && typeof value === 'object' && k2 in value) {
          value = value[k2];
        } else {
          return key; // Return key if not found
        }
      }
      break;
    }
  }

  if (typeof value !== 'string') {
    return key;
  }

  // Replace parameters
  if (params) {
    let result = value;
    for (const [paramKey, paramValue] of Object.entries(params)) {
      result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
    }
    return result;
  }

  return value;
}

/**
 * Get all translations for current locale
 */
export function getAllTranslations(): Record<string, string> {
  return translations[currentLocale];
}

/**
 * Export for use in Node.js/CLI context
 */
export const i18n = {
  t,
  setLocale,
  getLocale,
  initI18n,
  getAllTranslations
};

export default i18n;