import { useEffect } from 'react';
import type { CourseChoice } from '../context/AppContext';
import type { Bi } from '../data/statesLessons';
import { isTeacher, saveWorkEntry, useAuthUser } from './cloud';
import type { WorkDetail, WorkEntry, WorkKind } from './workEntry';

// What the student hands in, writes and rates, kept as it was at that moment, with its time, so the teacher sees all of it:
// the answer picked for each exit-ticket question, each practice task (the choice, or the answer written), each prediction
// and written answer, and each self-rating. An entry is written once and never changed or removed, on this browser or on the
// account (students/{uid}/work, which the rules let the student create and the teacher read, and nobody change). Starting a
// ticket or practice again, or a newer copy from another device, leaves the entries before it as they were.
//  - Each entry waits on this browser (PENDING_KEY) until the account has it, so nothing is lost offline, before sign-in, or
//    while the rules for it are not published yet.
//  - Ratings given within a short time are joined into one entry, so a self-check of thirty objectives is one line.

const PENDING_KEY = 'chem_work_pending';
const TEXTS_KEY = 'chem_work_texts'; // the last text kept for each box, so a box left unchanged is not kept twice
const CAP = 1500; // the entries that can wait on this browser
const TEXT_MAX = 3000;
const SHORT_MAX = 400;
const JOIN_MS = 2 * 60 * 1000;
const SEND_DELAY = 20 * 1000; // a run of ratings goes as one entry, sent once the student pauses
export const WORK_EVENT = 'chem-work-changed';

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked: the entry goes with this visit only
  }
};

export const readPendingWork = (): WorkEntry[] => readJson<WorkEntry[]>(PENDING_KEY, []);

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);
const cutBi = (b: Bi | null | undefined, max = SHORT_MAX): Bi | undefined => (b ? { mn: cut(b.mn ?? '', max), en: cut(b.en ?? '', max) } : undefined);

// The course of the page (as lib/AppContext keeps it), for the parts that do not know it
const currentCourse = (): CourseChoice => {
  try {
    if (window.localStorage.getItem('chem_programme') !== 'alevel') return 'igcse';
    return window.localStorage.getItem('chem_alevel_level') === 'as' ? 'as' : 'a';
  } catch {
    return 'igcse';
  }
};

// The student signed in, and whether the teacher is (whose own trying out of the lessons is not kept)
let signedIn: string | null = null;
let teacherIn = false;
// The entries being sent now: a rating is never joined to one of them, as the account would keep it without the rating
const inFlight = new Set<string>();

// Keeps one piece of work. Ratings within a short time of the one before, of the same kind and label, join that entry.
export const logWork = (entry: { kind: WorkKind; course?: CourseChoice; label: Bi; detail: WorkDetail }) => {
  if (teacherIn) return;
  const now = Date.now();
  const pending = readPendingWork();
  const detail: WorkDetail = {
    ...entry.detail,
    ...(entry.detail.text !== undefined ? { text: cut(entry.detail.text, TEXT_MAX) } : {}),
    ...(entry.detail.items
      ? {
          items: entry.detail.items.map(i => ({
            q: cutBi(i.q) ?? { mn: '', en: '' },
            ...(i.picked !== undefined ? { picked: i.picked ? cutBi(i.picked) ?? null : null } : {}),
            ...(i.answer ? { answer: cutBi(i.answer) } : {}),
            ...(i.right !== undefined ? { right: i.right } : {}),
            ...(i.written !== undefined ? { written: cut(i.written, TEXT_MAX) } : {})
          }))
        }
      : {})
  };
  const course = entry.course ?? currentCourse();
  const last = pending[pending.length - 1];
  if (
    entry.kind === 'rating' &&
    last?.kind === 'rating' &&
    last.course === course &&
    last.label.en === entry.label.en &&
    now - last.savedAt <= JOIN_MS &&
    (last.uid ?? null) === signedIn &&
    !inFlight.has(last.id)
  ) {
    // The newest rating of each item counts; the entry keeps the time of its first rating
    const ratings = [...(last.detail.ratings ?? [])].filter(r => !(detail.ratings ?? []).some(n => n.code === r.code));
    last.detail = { ...last.detail, ratings: [...ratings, ...(detail.ratings ?? [])] };
  } else {
    pending.push({
      id: `w-${now}-${Math.random().toString(36).slice(2, 7)}`,
      kind: entry.kind,
      course,
      savedAt: now,
      label: cutBi(entry.label, 200) ?? { mn: '', en: '' },
      detail,
      ...(signedIn ? { uid: signedIn } : {})
    });
  }
  writeJson(PENDING_KEY, pending.slice(-CAP));
  window.dispatchEvent(new Event(WORK_EVENT));
};

// Keeps a written text (a prediction, a written answer) when the student leaves its box, once for each new text of that box.
// With q the text is kept as the answer to that question.
export const logText = (
  box: string,
  text: string,
  min: number,
  entry: { kind: 'prediction' | 'written' | 'practice'; course?: CourseChoice; label: Bi; q?: Bi }
) => {
  if (teacherIn) return;
  const clean = text.trim();
  if (clean.length < min) return;
  const texts = readJson<Record<string, string>>(TEXTS_KEY, {});
  if (texts[box] === clean) return;
  // Only the newest boxes are remembered, so the list stays small
  const kept = Object.entries({ ...texts, [box]: clean }).slice(-300);
  writeJson(TEXTS_KEY, Object.fromEntries(kept));
  const { q, ...rest } = entry;
  logWork({ ...rest, detail: q ? { items: [{ q, written: clean }] } : { text: clean } });
};

// Sends the entries waiting on this browser to the signed-in student's account. An entry done while another account was
// signed in stays for that account; one done before any sign-in goes to this one. An entry the account has is taken off.
let sending = false;
const send = async (uid: string) => {
  if (sending) return;
  sending = true;
  try {
    const mine = readPendingWork().filter(e => !e.uid || e.uid === uid);
    const sent = new Set<string>();
    const refused: string[] = [];
    for (const e of mine) {
      inFlight.add(e.id);
      try {
        await saveWorkEntry(uid, e.id, {
          kind: e.kind,
          course: e.course,
          savedAt: e.savedAt,
          label: e.label,
          detail: JSON.stringify(e.detail)
        });
        sent.add(e.id);
      } catch (err) {
        // Refused by the rules: the next ones are still tried. Offline or any other error: the rest wait for next time.
        if ((err as { code?: string }).code !== 'permission-denied') break;
        refused.push(e.id);
      }
    }
    // An entry refused while later ones went is one the rules will never take (they are published), so it is not tried
    // again. When none went, the rules are not published yet, and every entry waits here.
    if (sent.size > 0) refused.forEach(id => sent.add(id));
    if (sent.size > 0) {
      writeJson(
        PENDING_KEY,
        readPendingWork().filter(e => !sent.has(e.id))
      );
    }
  } finally {
    // An entry that did not go is free to take more ratings again; one that went is no longer here
    inFlight.clear();
    sending = false;
  }
};

// Sends the waiting entries while a student is signed in: at sign-in, and a moment after each new entry
export const useWorkSync = () => {
  const { user } = useAuthUser();
  const teacher = isTeacher(user);
  const uid = user && !teacher ? user.uid : null;
  useEffect(() => {
    signedIn = uid;
    teacherIn = teacher;
    if (!uid) return;
    let timer: number | undefined;
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void send(uid), SEND_DELAY);
    };
    void send(uid);
    window.addEventListener(WORK_EVENT, soon);
    window.addEventListener('online', soon);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(WORK_EVENT, soon);
      window.removeEventListener('online', soon);
    };
  }, [uid, teacher]);
};
