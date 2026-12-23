import { useEffect, useState } from 'react';
import { placeCategory, type CategoryId, type ErrorTag, type SelfStatus, type StageId } from './taxonomy';

// The student's olympiad preparation, kept in this browser only: the grade and stage chosen, each problem's status, the
// hints opened, the mistakes marked and the answers begun, the last filters and the last problem. There is no copy on an
// account yet, so the site says so instead of offering a sync it does not have.

const PROFILE_KEY = 'olymp_profile_v1';
const PROGRESS_KEY = 'olymp_progress_v1';
const FILTERS_KEY = 'olymp_filters_v1';
const LAST_KEY = 'olymp_last_v1';
const CHANGE = 'olymp-progress-change';

export interface Profile {
  category?: CategoryId;
  stage?: StageId;
}

export interface ProblemProgress {
  status?: SelfStatus;
  // How far the help was opened, in its order: 1 Санамж 1, 2 Санамж 2, 3 Алхамчилсан бодолт, 4 Түгээмэл алдаа, 5 Шалгалтын зөвлөмж
  hints: number;
  solutionOpened: boolean;
  errors: ErrorTag[];
  answers: Record<string, string>; // the answer begun for each part
  results: Record<string, 'right' | 'wrong' | 'self-right' | 'self-wrong'>;
  updatedAt: number;
  // Opened with hints: the problem comes back with the solution closed in the next review
  reviewDue?: boolean;
}

export interface Filters {
  q?: string;
  topic?: string;
  type?: string;
  category?: string;
  stage?: string;
  year?: string;
  level?: string;
  skill?: string;
  lang?: string; // the language of the problem's text: mn or en
}

export const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked (a private window): the work stays until the page is closed
  }
  window.dispatchEvent(new Event(CHANGE));
};

export const emptyProgress = (): ProblemProgress => ({
  hints: 0,
  solutionOpened: false,
  errors: [],
  answers: {},
  results: {},
  updatedAt: 0
});

// A group chosen before the groups were placed with grades (А, Б) means that grade now
export const readProfile = (): Profile => {
  const profile = read<Profile>(PROFILE_KEY, {});
  return profile.category ? { ...profile, category: placeCategory(profile.category) } : profile;
};
export const saveProfile = (profile: Profile) => write(PROFILE_KEY, profile);

export const readAllProgress = (): Record<string, ProblemProgress> => read(PROGRESS_KEY, {});
export const readProgress = (id: string): ProblemProgress => ({ ...emptyProgress(), ...(readAllProgress()[id] ?? {}) });
export const saveProgress = (id: string, change: (p: ProblemProgress) => ProblemProgress) => {
  const all = readAllProgress();
  all[id] = { ...change({ ...emptyProgress(), ...(all[id] ?? {}) }), updatedAt: Date.now() };
  write(PROGRESS_KEY, all);
};

export const readFilters = (): Filters => read<Filters>(FILTERS_KEY, {});
export const saveFilters = (filters: Filters) => write(FILTERS_KEY, filters);

export const readLast = (): string | null => read<string | null>(LAST_KEY, null);
export const saveLast = (id: string) => write(LAST_KEY, id);

// Re-reads a stored value whenever any of it changes, in this tab or another
export const useStored = <T,>(get: () => T): T => {
  const [value, setValue] = useState<T>(get);
  useEffect(() => {
    const again = () => setValue(get());
    window.addEventListener(CHANGE, again);
    window.addEventListener('storage', again);
    return () => {
      window.removeEventListener(CHANGE, again);
      window.removeEventListener('storage', again);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
};

// Reads a number as the student typed it: a comma or a point for the decimals, spaces ignored, and 1,5·10⁻³ or 1.5e-3
export const parseNumber = (raw: string): number | null => {
  const text = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/[−–]/g, '-')
    .replace(/,/g, '.')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, c => '0123456789-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(c)])
    .replace(/[·×x\*]10\^?(-?\d+)/i, 'e$1');
  const match = text.match(/^-?\d+(\.\d+)?(e-?\d+)?/i);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) ? value : null;
};

// A unit as typed, with spaces and case ignored and ³, ⁻¹ written as 3, -1, so «моль/дм³» and «моль/дм3» are the same
export const normaliseUnit = (raw: string): string =>
  raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/³/g, '3')
    .replace(/²/g, '2')
    .replace(/⁻¹/g, '-1')
    .replace(/[·∙*()]/g, '');

// Whether a typed unit is the answer's unit or one of its other spellings
export const unitMatches = (typed: string, unit: string, alternatives: string[] = []): boolean => {
  const t = normaliseUnit(typed);
  return [unit, ...alternatives].some(u => normaliseUnit(u) === t);
};
