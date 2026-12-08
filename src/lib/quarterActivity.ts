import type { Checklist } from './chapterChecklist';

// The teacher's activity mark for a school quarter, from 0 to 10, kept on the student's enrollment (lib/cloud
// saveQuarterActivity) and shown to the student on Home. The teacher's page suggests it from the student's checklist: the
// lessons passed in the chapters up to a chosen one (for 0620, chapter 4 Electrochemistry). Every lesson up to it passed is
// the full mark; otherwise the share of them passed, at most one below the full mark. The teacher may change any mark
// before saving it.

export const ACTIVITY_MAX = 10;
export const QUARTERS = [1, 2, 3, 4] as const;
export type Quarter = (typeof QUARTERS)[number];
export const quarterKey = (q: Quarter) => `q${q}`;
// The chapter the activity counts up to, by default: 0620 chapter 4 (Electrochemistry), and chapter 4 on 9701 as well
export const DEFAULT_UP_TO = 4;

export interface ActivitySuggestion {
  passed: number; // lessons passed in the chapters up to the chosen one
  total: number; // the lessons asked for there (a lesson of a chapter the teacher opened is optional, not counted)
  score: number; // 0 to ACTIVITY_MAX
}

// The mark from the lessons passed out of those asked for
export const markOf = (passed: number, total: number): number =>
  total === 0 ? 0 : passed >= total ? ACTIVITY_MAX : Math.min(ACTIVITY_MAX - 1, Math.round((ACTIVITY_MAX * passed) / total));

// The suggested mark from a student's checklist; null when the student's site has not sent a checklist yet
export const suggestActivity = (c: Checklist | null, upToChapter: number): ActivitySuggestion | null => {
  if (!c) return null;
  const lessons = c.chapters.filter(ch => ch.number <= upToChapter).flatMap(ch => ch.lessons);
  const asked = lessons.filter(r => r.passed || !r.optional);
  const passed = asked.filter(r => r.passed).length;
  const total = asked.length;
  return { passed, total, score: markOf(passed, total) };
};

// What a mark was given for, kept on the enrollment beside it (activityDetail.q<n>) so the student can open it on Home: for
// each chapter up to the chosen one, the lessons passed (the mark counts only these), the lesson steps a student must do
// (prediction, quick check, practice), the end-of-topic tests, and the bonus work that earns +BONUS_POINTS each.
export interface Tally {
  done: number;
  total: number;
}
export interface ActivityChapter {
  n: number; // the chapter's number
  lessons: Tally;
  steps: Tally;
  topics: Tally;
  bonus: Tally;
}
export interface ActivityDetail {
  upTo: number;
  savedAt: string; // ISO time the teacher saved the mark
  chapters: ActivityChapter[];
}
export const DETAIL_KINDS = ['lessons', 'steps', 'topics', 'bonus'] as const;

const tally = (items: { done: boolean }[]): Tally => ({ done: items.filter(i => i.done).length, total: items.length });

// The breakdown of a student's checklist up to a chapter, as the mark counts it (a lesson of a chapter the teacher opened is
// left out unless passed)
export const activityBreakdown = (c: Checklist, upToChapter: number): ActivityChapter[] =>
  c.chapters
    .filter(ch => ch.number <= upToChapter)
    .map(ch => {
      const asked = ch.lessons.filter(r => r.passed || !r.optional);
      return {
        n: ch.number,
        lessons: tally(asked.map(r => ({ done: r.passed }))),
        steps: tally(asked.flatMap(r => r.parts.filter(p => !p.bonus))),
        topics: tally(ch.topics.map(t => ({ done: t.passed }))),
        bonus: tally(ch.lessons.flatMap(r => r.parts.filter(p => p.bonus)))
      };
    });

// The sum of each kind over the chapters, and everything to do (lessons, steps and topic tests; the bonus work is not asked for)
export const breakdownTotals = (chapters: ActivityChapter[]) => {
  const sum = (kind: (typeof DETAIL_KINDS)[number]): Tally =>
    chapters.reduce((s, ch) => ({ done: s.done + ch[kind].done, total: s.total + ch[kind].total }), { done: 0, total: 0 });
  const lessons = sum('lessons');
  const steps = sum('steps');
  const topics = sum('topics');
  return {
    lessons,
    steps,
    topics,
    bonus: sum('bonus'),
    all: { done: lessons.done + steps.done + topics.done, total: lessons.total + steps.total + topics.total }
  };
};

// A breakdown as Firestore returns it, or null when it is not one
const tallyFrom = (v: unknown): Tally | null => {
  const t = v as { done?: unknown; total?: unknown } | null;
  return t && typeof t.done === 'number' && typeof t.total === 'number' ? { done: t.done, total: t.total } : null;
};
export const parseActivityDetail = (v: unknown): ActivityDetail | null => {
  const d = v as { upTo?: unknown; savedAt?: unknown; chapters?: unknown } | null;
  if (!d || typeof d.upTo !== 'number' || typeof d.savedAt !== 'string' || !Array.isArray(d.chapters)) return null;
  const chapters: ActivityChapter[] = [];
  for (const raw of d.chapters as unknown[]) {
    const ch = raw as Record<string, unknown> | null;
    if (!ch || typeof ch.n !== 'number') return null;
    const [lessons, steps, topics, bonus] = DETAIL_KINDS.map(k => tallyFrom(ch[k]));
    if (!lessons || !steps || !topics || !bonus) return null;
    chapters.push({ n: ch.n, lessons, steps, topics, bonus });
  }
  return { upTo: d.upTo, savedAt: d.savedAt, chapters };
};

// A mark as the teacher typed it: a whole number from 0 to ACTIVITY_MAX, or null when it is not one
export const parseMark = (text: string): number | null => {
  const t = text.trim();
  if (!/^\d{1,2}$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= ACTIVITY_MAX ? n : null;
};
