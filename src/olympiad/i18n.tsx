import React, { useSyncExternalStore } from 'react';
import { Languages } from 'lucide-react';
import { Dropdown } from './menu';

// The olympiad site's language: Монгол, English, or both together («Холимог»: the Mongolian text with the English after it).
// It changes the site's own words: menus, headings, buttons, notes and the names of grades, stages, topics and kinds. A
// problem's text and a lesson stay in the language of their source; most papers are in Mongolian, the international
// olympiad's preparatory problems in English. Kept in this browser.

export type Lang = 'mn' | 'en' | 'mixed';

const KEY = 'olymp_lang_v1';

export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'mn', label: 'Монгол', short: 'МН' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'mixed', label: 'Холимог · Mixed', short: 'МН+EN' }
];

const stored = (): Lang => {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'en' || v === 'mixed' ? v : 'mn';
  } catch {
    return 'mn';
  }
};

let current: Lang = typeof window === 'undefined' ? 'mn' : stored();
const listeners = new Set<() => void>();

export const getLang = (): Lang => current;

export const setLang = (lang: Lang) => {
  current = lang;
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // Storage can be blocked: the choice lasts until the page is closed
  }
  document.documentElement.lang = lang === 'en' ? 'en' : 'mn';
  listeners.forEach(f => f());
};

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

// The language now, re-rendering the component when it changes
export const useLang = (): Lang => useSyncExternalStore(subscribe, getLang, getLang);

// A plain text in the language chosen: for attributes, options of a select, the page title and short labels
export const tr = (mn: string, en: string): string => (current === 'mn' ? mn : current === 'en' ? en : `${mn} (${en})`);

// A text in the page. Mixed: a short label gets the English in brackets, a sentence (block) gets it on its own line under the
// Mongolian, a little lighter.
export const T: React.FC<{ mn: React.ReactNode; en: React.ReactNode; block?: boolean }> = ({ mn, en, block }) => {
  const lang = useLang();
  if (lang === 'mn') return <>{mn}</>;
  if (lang === 'en') return <>{en}</>;
  // One element, so a flex heading keeps the two languages together
  return block ? (
    <span>
      {mn}
      <span lang="en" className="mt-0.5 block text-[0.92em] opacity-75">{en}</span>
    </span>
  ) : (
    <span>
      {mn} <span lang="en" className="opacity-75">({en})</span>
    </span>
  );
};

// A short label for a button that has little room: the Mongolian one, or the English one alone. Mixed does not add the
// English here; the list the button opens shows both.
export const trShort = (mn: string, en: string): string => (current === 'en' ? en : mn);

const LANG_NOTES: Record<Lang, string> = {
  mn: 'Сайтын бүх үг монголоор',
  en: 'The site’s words in English',
  mixed: 'Монгол үгийн араас англи нь · Mongolian with the English after it'
};

// The language menu in the header: folded to the language chosen, with the three to choose from
export const LangSwitch: React.FC = () => {
  const lang = useLang();
  const now = LANGS.find(l => l.id === lang) ?? LANGS[0];
  return (
    <Dropdown<Lang>
      ariaLabel="Хэл · Language"
      align="right"
      width="w-60"
      value={lang}
      onSelect={setLang}
      button={
        <>
          <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{now.short}</span>
        </>
      }
      options={LANGS.map(l => ({ id: l.id, label: `${l.short} · ${l.label}`, note: LANG_NOTES[l.id] }))}
    />
  );
};
