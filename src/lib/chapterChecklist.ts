import { useEffect, useState } from 'react';
import type { CourseChoice } from '../context/AppContext';
import { CURRICULUM_CHAPTERS } from '../data/curriculumData';
import { ALEVEL_CHAPTERS } from '../data/alevelCurriculum';
import { alevelCourse, visibleChapters } from '../data/alevelSyllabus';
import { STATES_LESSONS, type StatesLesson } from '../data/statesLessons';
import { QUICK_CHECKS } from '../data/statesLessonExtras';
import { STATES_PRACTICE } from '../data/statesLessonSupport';
import { IGCSE_LESSON_SERIES } from '../data/igcseLessons';
import { ALEVEL_LESSON_SERIES } from '../data/latticeLessons';
import { ALEVEL_INQUIRY } from '../data/alevelInquiry';
import { quickCheckFor } from './quickCheck';
import { BONUS_POINTS, labDoneKey, PRACTICE_MIN, practiceAllKey, practiceDoneKey, practiceLabel } from './lessonGate';
import { KEPT_CHANGED, KEPT_RESTORED } from './accountCopy';
import { SELF_CHECK_EVENT, type Level, type Tally3 } from './selfCheck';

// The checklist of a programme, chapter by chapter: every lesson with the parts a student must finish before its exit ticket
// opens, the exit ticket itself (passed above PASS_ABOVE), the end-of-topic tests and the self-check of the chapter's
// objectives and key words. Nothing is ticked by hand: each item is done when the site has recorded it. It also names what
// keeps the next lesson closed, so a student (and the teacher) sees exactly what is left.
//
// The same rules as the lessons themselves (components/InteractiveChapterOne.tsx for IGCSE chapter 1, LessonSeries.tsx for
// the other series, AlevelInquiryLesson.tsx for the 9701 inquiry lessons, CurriculumView.tsx for which lesson opens when).
// The student's browser reads the state (readChecklistState) and sends it with the results summary, so the teacher's copy
// builds the very same checklist (buildChecklist).

type Bi = { en: string; mn: string };

export const PASS_ABOVE = 60; // the exit-ticket score a lesson must pass to open the next one, as the lessons use
const PREDICTION_MIN = 10; // the prediction counts once it has this many characters, as the lessons use
const INQUIRY_SCORES = 'alevel-inquiry-scores'; // the 9701 inquiry lessons' exit-ticket scores, by chapter id
const STATES_SCORES = 'igcse-ch1-exit-scores'; // IGCSE chapter 1's exit-ticket scores, by lesson id
const DONE_EVENT = 'chem-done-changed';
const ACTIVITY_EVENT = 'chem-activity-changed';

// One part of a lesson: one to finish before its exit ticket, or bonus work that earns BONUS_POINTS and keeps nothing closed
export interface PartDef {
  id: string; // prediction, quick, practice, selfcheck (required); lab-<n>, practice-all (bonus)
  label: Bi;
  bonus?: boolean;
}

// One lesson of the programme, in the order the student meets it
export interface LessonDef {
  key: string; // the lesson's own id; for a 9701 inquiry lesson, alevel_<chapter id>
  chapterId: string;
  code: Bi; // L1, L2…, or "Inquiry lesson"
  title: Bi;
  parts: PartDef[];
  gated: boolean; // true: it opens only when the gated lesson before it is passed (every IGCSE lesson and the 9701 series)
}

// What the student has done, as the browser keeps it, and as it travels to the teacher with the summary
export interface ChecklistState {
  scores: Record<string, number>; // the best exit-ticket score of each lesson, by lesson key
  parts: Record<string, string[]>; // the parts done of each lesson (the self-check comes from the ratings instead)
  topics: string[]; // the topics whose end-of-topic test is passed
}

export type ChapterSelfCheck = Record<string, { lo: Tally3; kw: Tally3 }>;

const PART_LABEL: Record<string, Bi> = {
  prediction: { mn: 'Таамаглалаа бичих', en: 'Write the prediction' },
  quick: { mn: 'Түргэн шалгалтын бүх асуултад хариулах', en: 'Answer every quick-check question' },
  practiceAll: { mn: 'Бие даах дасгалыг бүгдийг хийх', en: 'Do all the practice' },
  selfcheck: { mn: 'Бүлгийн сурах зорилт, түлхүүр үгийг үнэлэх', en: 'Rate the chapter’s objectives and key words' }
};
const labLabel = (n: number, many: boolean): Bi => ({
  mn: many ? `${n}-р симуляцийг хийж «Илгээх» дарах` : 'Симуляцийг хийж «Илгээх» дарах',
  en: many ? `Do simulation ${n} and press Submit` : 'Do the simulation and press Submit'
});
// The practice of a lesson: at least PRACTICE_MIN tasks to go on, and the whole set as a bonus when it is longer
const practiceParts = (count: number): PartDef[] =>
  count === 0
    ? []
    : [
        { id: 'practice', label: practiceLabel(count) },
        ...(count > PRACTICE_MIN ? [{ id: 'practice-all', label: PART_LABEL.practiceAll, bonus: true }] : [])
      ];
// The required parts first, then the bonus work, as the lessons list them
const ordered = (parts: PartDef[]) => [...parts.filter(p => !p.bonus), ...parts.filter(p => p.bonus)];

export const chaptersOf = (course: CourseChoice) =>
  course === 'igcse' ? CURRICULUM_CHAPTERS : visibleChapters(ALEVEL_CHAPTERS, alevelCourse(course));

// The lessons of the programme in order, each with its parts. A Core IGCSE student skips the Extended lessons.
export const courseLessons = (course: CourseChoice, level: Level): LessonDef[] => {
  const shown = (l: StatesLesson) => level === 'extended' || l.tier !== 'extended';
  const out: LessonDef[] = [];
  chaptersOf(course).forEach(ch => {
    if (course === 'igcse' && ch.id === 'ch-states-of-matter') {
      STATES_LESSONS.forEach((l, i) => {
        if (!shown(l)) return;
        const parts: PartDef[] = [{ id: 'prediction', label: PART_LABEL.prediction }];
        if (l.id !== 'states-2') parts.push({ id: 'lab-0', label: labLabel(1, false), bonus: true });
        if ((QUICK_CHECKS[l.id] ?? []).length > 0) parts.push({ id: 'quick', label: PART_LABEL.quick });
        parts.push(...practiceParts((STATES_PRACTICE[l.id] ?? []).length));
        if (i === STATES_LESSONS.length - 1) parts.push({ id: 'selfcheck', label: PART_LABEL.selfcheck });
        out.push({ key: l.id, chapterId: ch.id, code: { mn: `L${l.number}`, en: `L${l.number}` }, title: l.title, parts: ordered(parts), gated: true });
      });
      return;
    }
    const series = (course === 'igcse' ? IGCSE_LESSON_SERIES : ALEVEL_LESSON_SERIES)[ch.id];
    if (series) {
      const lessons = series.lessons.filter(shown);
      lessons.forEach((l, i) => {
        const parts: PartDef[] = [{ id: 'prediction', label: PART_LABEL.prediction }];
        const widgets = ([] as { lab?: boolean }[]).concat(series.widgets?.[l.id] ?? []);
        const labs = widgets.flatMap((w, k) => (w.lab === false ? [] : [k]));
        labs.forEach((k, n) => parts.push({ id: `lab-${k}`, label: labLabel(n + 1, labs.length > 1), bonus: true }));
        if (quickCheckFor(l, series.glossary).length > 0) parts.push({ id: 'quick', label: PART_LABEL.quick });
        parts.push(...practiceParts((series.practice[l.id] ?? []).length));
        if (i === lessons.length - 1 && ch.topics.length > 0) parts.push({ id: 'selfcheck', label: PART_LABEL.selfcheck });
        out.push({ key: l.id, chapterId: ch.id, code: { mn: `L${l.number}`, en: `L${l.number}` }, title: l.title, parts: ordered(parts), gated: true });
      });
    }
    const plan = course === 'igcse' ? undefined : ALEVEL_INQUIRY[ch.id];
    if (plan) {
      const parts: PartDef[] = [{ id: 'prediction', label: PART_LABEL.prediction }];
      if ((plan.quick ?? []).length > 0) parts.push({ id: 'quick', label: PART_LABEL.quick });
      parts.push(...practiceParts(plan.practice.length));
      // The chapter's self-check is asked for once: in the last lesson of the series when the chapter has one
      if (ch.topics.length > 0 && !series) parts.push({ id: 'selfcheck', label: PART_LABEL.selfcheck });
      out.push({
        key: `alevel_${ch.id}`,
        chapterId: ch.id,
        code: { mn: 'Судалгааны хичээл', en: 'Inquiry lesson' },
        title: { mn: ch.titleMn, en: ch.titleEn },
        parts: ordered(parts),
        gated: false
      });
    }
  });
  return out;
};

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const readFlag = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};
const predictionWritten = (lessonKey: string): boolean => {
  try {
    return (window.localStorage.getItem(`chem_prediction_${lessonKey}`) ?? '').trim().length >= PREDICTION_MIN;
  } catch {
    return false;
  }
};
// Every quick-check question answered (or marked done), as the lessons read it
const quickAnswered = (lessonId: string, count: number): boolean => {
  if (count === 0) return true;
  if (readFlag(`chem_quick_${lessonId}_done`)) return true;
  const picked = readJson<Record<string, number | null | undefined>>(`chem_quick_${lessonId}`, {});
  return Array.from({ length: count }, (_, i) => picked[String(i)] !== undefined && picked[String(i)] !== null).every(Boolean);
};

// What this browser has recorded for the programme: exit-ticket scores, the parts done, and the passed end-of-topic tests
export const readChecklistState = (course: CourseChoice, level: Level, completedTopics: string[]): ChecklistState => {
  const scores: Record<string, number> = {};
  const parts: Record<string, string[]> = {};
  const seriesScores = new Map<string, Record<string, number>>();
  const inquiryScores = readJson<Record<string, number>>(INQUIRY_SCORES, {});
  const statesScores = readJson<Record<string, number>>(STATES_SCORES, {});
  courseLessons(course, level).forEach(l => {
    let score: number | undefined;
    if (l.key.startsWith('alevel_')) score = inquiryScores[l.chapterId];
    else if (l.chapterId === 'ch-states-of-matter') score = statesScores[l.key];
    else {
      const series = (course === 'igcse' ? IGCSE_LESSON_SERIES : ALEVEL_LESSON_SERIES)[l.chapterId];
      if (series) {
        if (!seriesScores.has(series.storageKey)) seriesScores.set(series.storageKey, readJson<Record<string, number>>(series.storageKey, {}));
        score = seriesScores.get(series.storageKey)?.[l.key];
      }
    }
    if (typeof score === 'number') scores[l.key] = score;
    const done = l.parts
      .filter(p => {
        if (p.id === 'prediction') return predictionWritten(l.key);
        if (p.id.startsWith('lab-')) return readFlag(labDoneKey(l.key, Number(p.id.slice(4))));
        if (p.id === 'quick') {
          const series = (course === 'igcse' ? IGCSE_LESSON_SERIES : ALEVEL_LESSON_SERIES)[l.chapterId];
          const lesson = series?.lessons.find(x => x.id === l.key);
          // A 9701 inquiry lesson keeps its quick check in its plan
          const count = l.key.startsWith('alevel_')
            ? (ALEVEL_INQUIRY[l.chapterId]?.quick ?? []).length
            : l.chapterId === 'ch-states-of-matter'
              ? (QUICK_CHECKS[l.key] ?? []).length
              : lesson && series
                ? quickCheckFor(lesson, series.glossary).length
                : 0;
          return quickAnswered(l.key, count);
        }
        if (p.id === 'practice') return readFlag(practiceDoneKey(l.key));
        if (p.id === 'practice-all') return readFlag(practiceAllKey(l.key));
        return false;
      })
      .map(p => p.id);
    if (done.length) parts[l.key] = done;
  });
  const own = new Set(chaptersOf(course).flatMap(c => c.topics.map(t => t.id)));
  return { scores, parts, topics: completedTopics.filter(t => own.has(t)) };
};

export type PartStatus = PartDef & { done: boolean };

export interface LessonRow {
  def: LessonDef;
  score: number | null; // null: the exit ticket has not been taken
  passed: boolean;
  open: boolean; // the lesson can be studied now
  optional: boolean; // a lesson of a chapter the teacher opened, not passed and not keeping the next chapter closed: not required
  parts: PartStatus[];
}

export interface TopicRow {
  id: string;
  label: Bi;
  passed: boolean;
}

export type ChapterStatus = 'done' | 'doing' | 'todo' | 'locked';

export interface ChapterRow {
  chapterId: string;
  number: number;
  title: Bi;
  firstTopicId: string;
  lessons: LessonRow[];
  topics: TopicRow[]; // the end-of-topic tests (IGCSE chapter 1 has none)
  lo: Tally3 | null;
  kw: Tally3 | null;
  done: number; // the items done: lessons passed and topic tests passed (the self-check is a part of the last lesson)
  total: number;
  bonus: number; // the bonus points earned in the chapter's lessons, BONUS_POINTS for each bonus part done
  bonusTotal: number;
  status: ChapterStatus;
}

// What the student must do next: the first lesson not passed yet, with each part and the exit ticket
export interface NextStep {
  chapter: ChapterRow;
  lesson: LessonRow | null; // null: every lesson is passed and the chapter's tests or self-check are left
  blocking: boolean; // true: the next lesson stays closed until this is done
}

export interface Checklist {
  chapters: ChapterRow[];
  next: NextStep | null;
  doneChapters: number;
  itemsLeft: number;
  bonus: number; // the bonus points earned in the programme
  bonusTotal: number;
}

const rated = (t: Tally3 | null | undefined) => !t || t.total === 0 || t.rated >= t.total;

// The chapters the teacher has opened, started or closed for one student (the enrollment's openChapters, startChapters and
// closedChapters)
export interface ChapterAccess {
  open: string[];
  closed: string[];
  start?: string[];
}

// The checklist of a programme from what was recorded. allOpen: the student may open every lesson (full access).
// chapterAccess: a closed chapter's lessons stay closed whatever the order; an opened chapter's lessons are all open; a
// started chapter's first lesson is open, and the lessons after it follow the usual order.
export const buildChecklist = (
  course: CourseChoice,
  level: Level,
  state: ChecklistState,
  selfCheck: ChapterSelfCheck,
  allOpen: boolean,
  chapterAccess?: ChapterAccess
): Checklist => {
  const lessons = courseLessons(course, level);
  const passedTopics = new Set(state.topics);
  const closedChapters = new Set(chapterAccess?.closed ?? []);
  const openedChapters = new Set((chapterAccess?.open ?? []).filter(id => !closedChapters.has(id)));
  const startedChapters = new Set((chapterAccess?.start ?? []).filter(id => !closedChapters.has(id) && !openedChapters.has(id)));
  // Which lessons are open: the first gated lesson of the course and of each started chapter, and each gated lesson whose
  // gated lesson before it is passed
  const openKeys = new Set<string>();
  const startSeen = new Set<string>();
  let previousPassed = true;
  lessons.forEach(l => {
    const passed = (state.scores[l.key] ?? -1) > PASS_ABOVE;
    const startsHere = l.gated && startedChapters.has(l.chapterId) && !startSeen.has(l.chapterId);
    if (startsHere) startSeen.add(l.chapterId);
    if (!closedChapters.has(l.chapterId) && (!l.gated || allOpen || openedChapters.has(l.chapterId) || startsHere || previousPassed)) openKeys.add(l.key);
    if (l.gated) previousPassed = passed;
  });
  // Whether a gated lesson keeps the gated lesson after it closed: that one is not open yet (no full access, its chapter not
  // opened by the teacher) and its chapter is not closed. A lesson outside the order keeps nothing closed.
  const keepsNextClosed = (key: string): boolean => {
    const at = lessons.findIndex(l => l.key === key);
    if (!lessons[at]?.gated) return false;
    const after = lessons.slice(at + 1).find(l => l.gated);
    return !!after && !openKeys.has(after.key) && !closedChapters.has(after.chapterId);
  };
  // In a chapter the teacher opened, the lessons are the student's choice: they are not counted as work left, and the student
  // is not sent back to them. Only its lesson that keeps the next chapter closed (its last one) is asked for.
  const optional = (chapterId: string, key: string, passed: boolean) => openedChapters.has(chapterId) && !passed && !keepsNextClosed(key);

  const chapters: ChapterRow[] = chaptersOf(course).map(ch => {
    const sc = selfCheck[ch.id];
    const chapterRated = rated(sc?.lo) && rated(sc?.kw);
    const rows: LessonRow[] = lessons
      .filter(l => l.chapterId === ch.id)
      .map(l => {
        const score = typeof state.scores[l.key] === 'number' ? state.scores[l.key] : null;
        const doneParts = new Set(state.parts[l.key] ?? []);
        const passed = (score ?? -1) > PASS_ABOVE;
        return {
          def: l,
          score,
          passed,
          open: openKeys.has(l.key),
          optional: optional(ch.id, l.key, passed),
          parts: l.parts.map(p => ({ ...p, done: p.id === 'selfcheck' ? chapterRated : doneParts.has(p.id) }))
        };
      });
    const topics: TopicRow[] =
      ch.id === 'ch-states-of-matter'
        ? []
        : ch.topics.map(t => {
            const topic = t as unknown as { id: string; number?: string; titleMn?: string; titleEn?: string };
            return {
              id: topic.id,
              label: { mn: `${topic.number ?? ''} ${topic.titleMn ?? ''}`.trim(), en: `${topic.number ?? ''} ${topic.titleEn ?? ''}`.trim() },
              passed: passedTopics.has(topic.id)
            };
          });
    const lo = sc?.lo && sc.lo.total > 0 ? sc.lo : null;
    const kw = sc?.kw && sc.kw.total > 0 ? sc.kw : null;
    // What the chapter asks for: its lessons passed and its topic tests passed (the self-check is a part of its last lesson,
    // asked for before that lesson's exit ticket). The simulations and the whole practice sets are bonus work, and so are the
    // lessons of a chapter the teacher opened (optional above).
    const required = rows.filter(r => !r.optional);
    const total = required.length + topics.length;
    const done = required.filter(r => r.passed).length + topics.filter(t => t.passed).length;
    const bonusParts = rows.flatMap(r => r.parts.filter(p => p.bonus));
    const bonus = bonusParts.filter(p => p.done).length * BONUS_POINTS;
    const bonusTotal = bonusParts.length * BONUS_POINTS;
    const started =
      done > 0 ||
      rows.some(r => r.score !== null || r.parts.some(p => p.done && p.id !== 'selfcheck')) ||
      (lo?.rated ?? 0) > 0 ||
      (kw?.rated ?? 0) > 0;
    const anyOpen = rows.length === 0 || rows.some(r => r.open);
    // An opened chapter whose lessons are all optional and which has no topic tests asks for nothing: it counts as done
    const finished = (total > 0 || openedChapters.has(ch.id)) && done >= total;
    const status: ChapterStatus = finished ? 'done' : closedChapters.has(ch.id) ? 'locked' : started ? 'doing' : anyOpen ? 'todo' : 'locked';
    return {
      chapterId: ch.id,
      number: ch.number,
      title: { mn: ch.titleMn, en: ch.titleEn },
      firstTopicId: ch.topics[0]?.id ?? '',
      lessons: rows,
      topics,
      lo,
      kw,
      done,
      total,
      bonus,
      bonusTotal,
      status
    };
  });

  // The next thing to do: the first open gated lesson not passed (it keeps the next one closed), else the first open lesson
  // not passed, else the first chapter not finished. When the teacher started a chapter, the search begins there. The lessons
  // of a chapter the teacher opened are skipped, except the one that keeps the next chapter closed.
  let next: NextStep | null = null;
  const startAt = chapters.findIndex(c => startedChapters.has(c.chapterId));
  for (const ch of startAt > 0 ? [...chapters.slice(startAt), ...chapters.slice(0, startAt)] : chapters) {
    const row = ch.lessons.find(r => r.def.gated && r.open && !r.passed && !r.optional);
    if (row) {
      // It keeps the next lesson closed only when that lesson is not open already (full access, or a chapter the teacher
      // opened) and the teacher has not closed its chapter
      next = { chapter: ch, lesson: row, blocking: keepsNextClosed(row.def.key) };
      break;
    }
  }
  if (!next) {
    for (const ch of chapters) {
      const row = ch.lessons.find(r => r.open && !r.passed && !r.optional);
      if (row) {
        next = { chapter: ch, lesson: row, blocking: false };
        break;
      }
    }
  }
  if (!next) {
    const ch = chapters.find(c => c.status !== 'done' && c.status !== 'locked' && c.total > 0);
    if (ch) next = { chapter: ch, lesson: null, blocking: false };
  }

  return {
    chapters,
    next,
    doneChapters: chapters.filter(c => c.status === 'done').length,
    itemsLeft: chapters.reduce((n, c) => n + (c.total - c.done), 0),
    bonus: chapters.reduce((n, c) => n + c.bonus, 0),
    bonusTotal: chapters.reduce((n, c) => n + c.bonusTotal, 0)
  };
};

// A number that changes whenever the student finishes something (a part, an exit ticket, a rating, a prediction or a
// quick-check answer kept, the account copy coming back), so a view or the results sync reads the checklist again
export const useChecklistTick = (): number => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick(t => t + 1);
    const names = [DONE_EVENT, ACTIVITY_EVENT, SELF_CHECK_EVENT, KEPT_RESTORED, KEPT_CHANGED, 'storage'];
    names.forEach(n => window.addEventListener(n, bump));
    return () => names.forEach(n => window.removeEventListener(n, bump));
  }, []);
  return tick;
};
