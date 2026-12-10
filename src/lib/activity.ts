import { useEffect, useState } from 'react';
import type { CourseChoice } from '../context/AppContext';

// The results a student earns outside the question bank: lesson exit tickets, the games, the escape room and the practice
// sets. Answered questions and full tests are already kept by the app, so the student's own check reads those from there.
export type ActivityKind = 'exit' | 'game' | 'escape' | 'practice';

export interface ActivityRecord {
  id: string;
  kind: ActivityKind;
  course: CourseChoice;
  takenAt: number; // when the result was saved, in milliseconds since 1970
  percent: number; // the result out of 100
  label: { en: string; mn: string }; // what was done, in both languages
}

const KEY = 'chem_activity';
const CAP = 1000; // the newest results kept
const EVENT = 'chem-activity-changed';
const OWNER_KEY = 'chem_activity_owner'; // the account the results on this browser belong to

const readActivity = (): ActivityRecord[] => {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ActivityRecord[]) : [];
  } catch {
    return [];
  }
};

// Saves one finished result, newest first, and tells the open views to show it
export const recordActivity = (entry: Omit<ActivityRecord, 'id' | 'takenAt'>) => {
  const record: ActivityRecord = {
    ...entry,
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    takenAt: Date.now()
  };
  try {
    window.localStorage.setItem(KEY, JSON.stringify([record, ...readActivity()].slice(0, CAP)));
  } catch {
    // Storage can be blocked; this result then is not kept
  }
  window.dispatchEvent(new Event(EVENT));
};

// The results kept on this browser joined with those read back from the student's account, newest first, each once by its id.
// replace: the results on this browser belong to another account and are left out, so one student's results never go into
// another's summary.
export const joinActivity = (local: ActivityRecord[], account: ActivityRecord[], replace: boolean): ActivityRecord[] => {
  const byId = new Map<string, ActivityRecord>();
  if (!replace) local.forEach(r => byId.set(r.id, r));
  account.forEach(r => {
    if (!byId.has(r.id)) byId.set(r.id, r);
  });
  return [...byId.values()].sort((a, b) => b.takenAt - a.takenAt).slice(0, CAP);
};

// Each browser keeps its own results, and every result also goes to the student's account (lib/resultSync). At sign-in the
// account's results are read back (lib/progressRestore) and joined here, so a new device, or a browser that has forgotten them,
// has the whole history again and the summary it sends the teacher counts every result. Results kept before any sign-in stay
// and go to this account; those of another account are replaced. Returns how many results were added.
export const restoreActivity = (uid: string, account: ActivityRecord[]): number => {
  let owner: string | null = null;
  try {
    owner = window.localStorage.getItem(OWNER_KEY);
  } catch {
    // Storage is blocked: nothing is kept on this browser
  }
  const local = readActivity();
  const replace = owner !== null && owner !== uid;
  const next = joinActivity(local, account, replace);
  const before = new Set((replace ? [] : local).map(r => r.id));
  const added = next.filter(r => !before.has(r.id)).length;
  try {
    if (added > 0 || replace) window.localStorage.setItem(KEY, JSON.stringify(next));
    window.localStorage.setItem(OWNER_KEY, uid);
  } catch {
    // Storage is blocked: the summary then counts this visit's results only
  }
  if (added > 0 || replace) window.dispatchEvent(new Event(EVENT));
  return added;
};

// Whether the account's results have been read back for this sign-in (or given up on), so the summary waits for them and a
// browser with no history of its own never sends an empty one
export const HISTORY_READY = 'chem-history-ready';
let historyReadyUid: string | null = null;
export const historyReadyFor = (uid: string) => historyReadyUid === uid;
export const markHistoryReady = (uid: string) => {
  historyReadyUid = uid;
  window.dispatchEvent(new Event(HISTORY_READY));
};

// The saved results, kept up to date while the page is open
export const useActivity = (): ActivityRecord[] => {
  const [records, setRecords] = useState<ActivityRecord[]>(readActivity);
  useEffect(() => {
    const refresh = () => setRecords(readActivity());
    window.addEventListener(EVENT, refresh);
    return () => window.removeEventListener(EVENT, refresh);
  }, []);
  return records;
};

export type Period = 'day' | 'week' | 'month';

// How many days, weeks or months the activity graph shows, the newest last
const PERIOD_COUNT: Record<Period, number> = { day: 30, week: 12, month: 12 };

// The first moment of the day, of the week (from Monday) or of the month that holds the given time
const periodStart = (time: number, period: Period): Date => {
  const d = new Date(time);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (period === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === 'month') start.setDate(1);
  return start;
};

// The period that lies `by` periods away from the given start
const shiftPeriod = (start: Date, period: Period, by: number): Date => {
  const next = new Date(start);
  if (period === 'day') next.setDate(next.getDate() + by);
  else if (period === 'week') next.setDate(next.getDate() + 7 * by);
  else next.setMonth(next.getMonth() + by);
  return next;
};

export interface PeriodBucket<K extends string> {
  start: Date; // the first moment of the period
  total: number;
  counts: Record<K, number>;
}

// Counts the events of each day, week or month of the graph, oldest first, up to the current period
export const periodBuckets = <K extends string>(
  events: { takenAt: number; kind: K }[],
  period: Period,
  kinds: K[]
): PeriodBucket<K>[] => {
  const current = periodStart(Date.now(), period);
  const buckets: PeriodBucket<K>[] = [];
  for (let back = PERIOD_COUNT[period] - 1; back >= 0; back--) {
    buckets.push({
      start: shiftPeriod(current, period, -back),
      total: 0,
      counts: Object.fromEntries(kinds.map(k => [k, 0])) as Record<K, number>
    });
  }
  const index = new Map(buckets.map((b, i) => [b.start.getTime(), i]));
  for (const event of events) {
    const i = index.get(periodStart(event.takenAt, period).getTime());
    if (i === undefined) continue;
    buckets[i].counts[event.kind] += 1;
    buckets[i].total += 1;
  }
  return buckets;
};
