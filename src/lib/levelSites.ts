// The four choices of the level picker: the three Cambridge courses and the Chemistry Olympiad. Each Cambridge course is its
// own site on GitHub Pages (components/SiteAddresses), and the olympiad is the folder /123/olympiad/ of the IGCSE site. On
// the live sites a choice opens that site; in local development (the one app with the course switch) the Cambridge choices
// switch the course in the app, and the olympiad opens the olympiad page of the same server.

export type LevelChoice = 'igcse' | 'as' | 'a' | 'olympiad';

export const LEVEL_CHOICES: { id: LevelChoice; label: string }[] = [
  { id: 'igcse', label: 'IGCSE 0620' },
  { id: 'as', label: 'AS Level 9701' },
  { id: 'a', label: 'A Level 9701' },
  { id: 'olympiad', label: 'Химийн олимпиад' }
];

const LIVE_ORIGIN = 'https://ulziikhutagbatchimeg-cpu.github.io';

// The live address of each choice
export const LIVE_URL: Record<LevelChoice, string> = {
  igcse: `${LIVE_ORIGIN}/123/`,
  as: `${LIVE_ORIGIN}/123-as-9701/`,
  a: `${LIVE_ORIGIN}/123-a-9701/`,
  olympiad: `${LIVE_ORIGIN}/123/olympiad/`
};

// Whether this page is one of the live sites (GitHub Pages), not a local server
export const onLiveSite = (): boolean => {
  try {
    return window.location.hostname.endsWith('github.io');
  } catch {
    return false;
  }
};

// The olympiad's address from a Cambridge page: the live one, or the olympiad page of this local server
export const olympiadUrl = (hash = ''): string => {
  if (onLiveSite()) return `${LIVE_URL.olympiad}${hash}`;
  return `${window.location.origin}/olympiad/${hash}`;
};

// A Cambridge course's address from the olympiad page. Locally the app is the one site with the course switch, so the
// course is saved first (the keys AppContext reads) and the app opens on it.
export const cambridgeUrl = (course: Exclude<LevelChoice, 'olympiad'>, hash = ''): string => {
  if (onLiveSite()) return `${LIVE_URL[course]}${hash}`;
  try {
    if (course === 'igcse') {
      window.localStorage.setItem('chem_programme', 'igcse');
    } else {
      window.localStorage.setItem('chem_programme', 'alevel');
      window.localStorage.setItem('chem_alevel_level', course);
    }
  } catch {
    // Storage can be blocked; the app then opens on the course it last showed
  }
  return `${window.location.origin}/${hash}`;
};

// The way back from a Cambridge page to the olympiad problem that sent the student there (see components/OlympiadReturn).
// Kept in this browser: every site of the hub has the same origin, so the olympiad page and the three courses all read it.
export const OLYMPIAD_RETURN_KEY = 'olymp_return_v1';

export interface OlympiadReturn {
  problemId: string;
  title: string;
  at: number;
}

export const readOlympiadReturn = (): OlympiadReturn | null => {
  try {
    const raw = window.localStorage.getItem(OLYMPIAD_RETURN_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as OlympiadReturn;
    // A way back older than a day is no longer the problem the student is working on
    if (!value?.problemId || Date.now() - value.at > 24 * 3600 * 1000) return null;
    return value;
  } catch {
    return null;
  }
};

export const saveOlympiadReturn = (value: Omit<OlympiadReturn, 'at'>) => {
  try {
    window.localStorage.setItem(OLYMPIAD_RETURN_KEY, JSON.stringify({ ...value, at: Date.now() }));
  } catch {
    // Storage can be blocked; the olympiad still keeps the problem as the last one opened
  }
};

export const clearOlympiadReturn = () => {
  try {
    window.localStorage.removeItem(OLYMPIAD_RETURN_KEY);
  } catch {
    // nothing to clear
  }
};
