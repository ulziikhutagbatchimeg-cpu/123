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

export interface ActivitySuggestion {
  passed: number; // lessons passed in the chapters up to the chosen one
  total: number; // the lessons asked for there (a lesson of a chapter the teacher opened is optional, not counted)
  score: number; // 0 to ACTIVITY_MAX
}

// The suggested mark from a student's checklist; null when the student's site has not sent a checklist yet
export const suggestActivity = (c: Checklist | null, upToChapter: number): ActivitySuggestion | null => {
  if (!c) return null;
  const lessons = c.chapters.filter(ch => ch.number <= upToChapter).flatMap(ch => ch.lessons);
  const asked = lessons.filter(r => r.passed || !r.optional);
  const passed = asked.filter(r => r.passed).length;
  const total = asked.length;
  if (total === 0) return { passed, total, score: 0 };
  const score = passed >= total ? ACTIVITY_MAX : Math.min(ACTIVITY_MAX - 1, Math.round((ACTIVITY_MAX * passed) / total));
  return { passed, total, score };
};

// A mark as the teacher typed it: a whole number from 0 to ACTIVITY_MAX, or null when it is not one
export const parseMark = (text: string): number | null => {
  const t = text.trim();
  if (!/^\d{1,2}$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= ACTIVITY_MAX ? n : null;
};
