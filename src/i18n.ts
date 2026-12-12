// English is the default. Eleven more languages come from ?lang=, from the language menu, or from the saved choice.
import { DICTS } from './strings';

/** Same twelve languages as the EvoDev Solutions website. */
export const LANGS = ['en', 'fr', 'es', 'es-419', 'pt', 'it', 'de', 'sv', 'no', 'ar', 'ja', 'zh'] as const;
export type Lang = (typeof LANGS)[number];

/** Each language named in itself, for the language menu. */
export const LANG_NAMES: Readonly<Record<Lang, string>> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  'es-419': 'Español (Latinoamérica)',
  pt: 'Português',
  it: 'Italiano',
  de: 'Deutsch',
  sv: 'Svenska',
  no: 'Norsk',
  ar: 'العربية',
  ja: '日本語',
  zh: '中文',
};

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

const KEY = 'earth-timeline:lang';
let current: Lang = 'en';
const listeners: Array<() => void> = [];

function safeGet(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function detectLang(search = location.search, stored = safeGet()): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (isLang(q)) return q;
  if (isLang(stored)) return stored;
  return 'en';
}

export function setLang(l: Lang): void {
  current = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // storage may be blocked; the choice then lasts for this page only
  }
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  listeners.forEach((fn) => fn());
}

export function lang(): Lang {
  return current;
}

export function onLang(fn: () => void): void {
  listeners.push(fn);
}

export function t(key: string, vars: Record<string, string | number> = {}): string {
  let s = DICTS[current][key] ?? DICTS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Picks the text of the current language, English when a language lacks it. */
export function pick(text: Readonly<Partial<Record<Lang, string>>> & { en: string }): string {
  return text[current] ?? text.en;
}

/** Translates every element with data-i18n (text) and data-i18n-attr="attr:key;attr:key" (attributes). */
export function applyStatic(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset['i18n'] ?? '');
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset['i18nAttr'] ?? '').split(';')) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr, t(key));
    }
  });
}
