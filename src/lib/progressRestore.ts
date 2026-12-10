import { useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { isTeacher } from './cloud';
import { STATES_LESSONS } from '../data/statesLessons';
import { IGCSE_LESSON_SERIES } from '../data/igcseLessons';
import { ALEVEL_LESSON_SERIES } from '../data/latticeLessons';
import { CURRICULUM_CHAPTERS } from '../data/curriculumData';
import { markHistoryReady, restoreActivity, type ActivityKind, type ActivityRecord } from './activity';
import { noteResultsSynced } from './resultSync';

// The lessons open one after another by the exit-ticket scores, which each browser keeps for itself. Every exit ticket is also
// sent to the student's account (students/{uid}/results). When a student signs in, the best score of each lesson is read back
// from the account onto this browser, so the lessons a student has opened stay open on any device. Scores only go up here.
// The exit tickets, practice sets, games and escape rooms come back with them as the student's history (lib/activity), so the
// summary this browser sends the teacher counts the results of every device.

export const PROGRESS_RESTORED = 'chem-progress-restored';
const STATES_KEY = 'igcse-ch1-exit-scores';
const HISTORY_KINDS: ActivityKind[] = ['exit', 'game', 'escape', 'practice'];
const COURSES = ['igcse', 'as', 'a'];
// How long the summary waits for the history at most: past it, it goes with what this browser has, and again once it is back
const READY_WAIT = 10000;

// A result of the account as a history entry, or null when it is not one
const historyEntry = (id: string, data: Record<string, unknown>): ActivityRecord | null => {
  const kind = data.kind as ActivityKind;
  const course = String(data.course ?? '');
  const takenAt = Number(data.takenAt);
  const percent = Number(data.percent);
  if (!HISTORY_KINDS.includes(kind) || !COURSES.includes(course) || !Number.isFinite(takenAt) || !Number.isFinite(percent)) return null;
  const raw = data.label as { en?: unknown; mn?: unknown } | string | undefined;
  const label =
    typeof raw === 'string'
      ? { en: raw, mn: raw }
      : { en: typeof raw?.en === 'string' ? raw.en : '', mn: typeof raw?.mn === 'string' ? raw.mn : typeof raw?.en === 'string' ? raw.en : '' };
  return { id, kind, course: course as ActivityRecord['course'], takenAt, percent, label };
};

type Board = 'igcse' | 'alevel';
interface Target {
  key: string; // the browser storage key of the lesson's series
  lessonId: string;
}

const boardOf = (course: string): Board | null =>
  course === 'igcse' ? 'igcse' : course === 'as' || course === 'a' ? 'alevel' : null;

// Each lesson by its code (Ch2 / L3) and by its titles, for the older tickets saved before the codes
const buildTargets = () => {
  const byCode = new Map<string, Target>();
  const byTitle = new Map<string, Target>();
  const add = (board: Board, code: string, title: { en: string; mn: string }, target: Target) => {
    byCode.set(`${board}|${code}`, target);
    if (title.en) byTitle.set(`${board}|${title.en.trim()}`, target);
    if (title.mn) byTitle.set(`${board}|${title.mn.trim()}`, target);
  };
  STATES_LESSONS.forEach(l => add('igcse', `Ch1 / L${l.number}`, l.title, { key: STATES_KEY, lessonId: l.id }));
  Object.values(IGCSE_LESSON_SERIES).forEach(s => {
    if (s.chapterId === 'ch-states-of-matter') return;
    const no = CURRICULUM_CHAPTERS.find(c => c.id === s.chapterId)?.number;
    if (no === undefined) return;
    s.lessons.forEach(l => add('igcse', `Ch${no} / L${l.number}`, l.title, { key: s.storageKey, lessonId: l.id }));
  });
  Object.values(ALEVEL_LESSON_SERIES).forEach(s => {
    const no = s.chapterId.startsWith('al-ch-') ? s.chapterId.slice('al-ch-'.length) : '';
    if (!no) return;
    s.lessons.forEach(l => add('alevel', `Ch${no} / L${l.number}`, l.title, { key: s.storageKey, lessonId: l.id }));
  });
  return { byCode, byTitle };
};

const readMap = (key: string): Record<string, number> => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
};

// Reads the student's exit tickets, practice sets and games from the account: raises this browser's scores to the best of each
// lesson and brings back the history this browser does not have. Returns how many lesson scores went up.
export const restoreLessonProgress = async (uid: string): Promise<number> => {
  const firestore = db;
  if (!firestore) return 0;
  const snap = await getDocs(query(collection(firestore, 'students', uid, 'results'), where('kind', 'in', HISTORY_KINDS)));
  const { byCode, byTitle } = buildTargets();
  const best = new Map<string, Record<string, number>>();

  const history = snap.docs.map(d => historyEntry(d.id, d.data())).filter((r): r is ActivityRecord => r !== null);
  restoreActivity(uid, history);
  // They are in the account already, so the results sync does not send them again
  noteResultsSynced(history.map(r => r.id));

  snap.docs.forEach(d => {
    const data = d.data();
    if (data.kind !== 'exit') return;
    const board = boardOf(String(data.course ?? ''));
    const percent = Number(data.percent);
    if (!board || !Number.isFinite(percent)) return;
    const label = data.label as { en?: string; mn?: string } | string | undefined;
    const texts = typeof label === 'string' ? [label] : [label?.en ?? '', label?.mn ?? ''];
    let target: Target | undefined;
    for (const raw of texts) {
      const text = raw.trim();
      if (!text) continue;
      const titlePart = text.split(' · ').slice(1).join(' · ').trim();
      target = byCode.get(`${board}|${text}`) ?? byTitle.get(`${board}|${titlePart}`) ?? byTitle.get(`${board}|${text}`);
      if (target) break;
    }
    if (!target) return;
    const scores = best.get(target.key) ?? {};
    scores[target.lessonId] = Math.max(scores[target.lessonId] ?? -1, percent);
    best.set(target.key, scores);
  });

  let raised = 0;
  best.forEach((cloud, key) => {
    const local = readMap(key);
    let dirty = false;
    Object.entries(cloud).forEach(([lessonId, percent]) => {
      if ((local[lessonId] ?? -1) < percent) {
        local[lessonId] = percent;
        dirty = true;
        raised++;
      }
    });
    if (dirty) {
      try {
        window.localStorage.setItem(key, JSON.stringify(local));
      } catch {
        // Storage can be blocked; the lessons then open by this visit's tickets only
      }
    }
  });
  if (raised > 0) window.dispatchEvent(new Event(PROGRESS_RESTORED));
  return raised;
};

// Runs once a student signs in (the teacher sees every lesson anyway). The summary waits until the history is back, or a while.
export const useLessonProgressRestore = (user: Parameters<typeof isTeacher>[0]): void => {
  const uid = user?.uid;
  const teacher = !!user && isTeacher(user);
  useEffect(() => {
    if (!uid || teacher) return;
    let ready = false;
    const done = () => {
      if (ready) return;
      ready = true;
      markHistoryReady(uid);
    };
    const timer = window.setTimeout(done, READY_WAIT);
    restoreLessonProgress(uid)
      .catch(() => 0)
      .finally(() => {
        window.clearTimeout(timer);
        done();
      });
    return () => {
      // Signed out or another account: this sign-in's reading no longer decides anything
      ready = true;
      window.clearTimeout(timer);
    };
  }, [uid, teacher]);
};
