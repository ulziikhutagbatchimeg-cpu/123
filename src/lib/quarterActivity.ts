import type { Checklist } from './chapterChecklist';

// The teacher's activity mark for a school quarter, from 0 to 10, kept on the student's enrollment (lib/cloud
// saveQuarterActivity) and shown to the student on Home. The teacher's page suggests it from the student's checklist: the
// lessons passed in the chapters up to a chosen one (for 0620, chapter 4 Electrochemistry). Every lesson up to it passed is
// the full mark; otherwise the share of them passed, at most one below the full mark. The teacher may change any mark
// before saving it. Once saved, the mark of the latest quarter follows the student's lessons live (liveMark).

export const ACTIVITY_MAX = 10;
export const QUARTERS = [1, 2, 3, 4] as const;
export type Quarter = (typeof QUARTERS)[number];
export const quarterKey = (q: Quarter) => `q${q}`;
// The chapter the activity counts up to, by default: the programme's 4th chapter (0620 chapter 4 Electrochemistry, AS
// chapter 4; the A Level site's chapters start at 23, so there it is chapter 26)
export const DEFAULT_UP_TO = 4;
export const defaultUpTo = (chapterNumbers: number[]): number =>
  chapterNumbers.length === 0 ? DEFAULT_UP_TO : chapterNumbers[Math.min(DEFAULT_UP_TO, chapterNumbers.length) - 1];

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

// The quarter going on for a student: the latest one the teacher has marked (null: none yet). Its mark is live: the
// student sees it rise on Home as soon as a lesson is passed, without the teacher saving it again. An earlier quarter
// keeps the mark the teacher saved.
export const liveQuarter = (activity: Record<string, number>): Quarter | null => {
  const marked = QUARTERS.filter(q => typeof activity[quarterKey(q)] === 'number');
  return marked.length > 0 ? marked[marked.length - 1] : null;
};

// The live mark of the quarter going on: the one the student's lessons give now, never below the one the teacher saved
// (on a new device whose progress has not come back yet, or when the teacher gave more)
export const liveMark = (saved: number, c: Checklist | null, upToChapter: number): number =>
  Math.max(saved, c && c.chapters.length > 0 ? (suggestActivity(c, upToChapter)?.score ?? 0) : 0);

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

// The teacher's word to the student with a mark (activityNote.q<n>): shown with the breakdown on Home and sent to the
// student's own bell as a notice at savedAt
export interface ActivityNote {
  text: string;
  savedAt: string;
}
export const NOTE_MAX = 500;
// The points of one piece of bonus work: lib/lessonGate's BONUS_POINTS, not imported because lessonGate reads lib/cloud,
// which reads this file
const BONUS_EACH = 10;
export const parseActivityNote = (v: unknown): ActivityNote | null => {
  const n = v as { text?: unknown; savedAt?: unknown } | null;
  return n && typeof n.text === 'string' && n.text.trim() !== '' && typeof n.savedAt === 'string' ? { text: n.text, savedAt: n.savedAt } : null;
};

// A word suggested for one student from their mark and breakdown (null: their site has sent no checklist): praise for the
// full mark, how few lessons are left and where to go on for the others, and how to start for a student with none. In
// Mongolian, as the teacher writes to the students; the teacher may change it before saving. from: the programme's first
// chapter (1, or 23 on the A Level site).
export const suggestNote = (score: number, chapters: ActivityChapter[] | null, upTo: number, from: number): string => {
  if (!chapters || chapters.length === 0)
    return `Сайтад ахиц чинь хараахан бүртгэгдээгүй байна. ${from}-р бүлгийн 1-р хичээлээс эхлээд өдөр бүр 40 минут гаргаарай. Эхний алхмаа хийвэл бусад нь амархан болно — чадна шүү!`;
  const sum = breakdownTotals(chapters);
  const left = sum.lessons.total - sum.lessons.done;
  const at = chapters.find(ch => ch.lessons.done < ch.lessons.total);
  const where = at ? `${at.n}-р бүлгийн ${at.lessons.done + 1}-р хичээл` : '';
  const bonusPoints = sum.bonus.done * BONUS_EACH;
  const bonusWord =
    sum.bonus.total > 0 && sum.bonus.done >= sum.bonus.total
      ? ' +10 ажлуудыг ч бүгдийг нь хийсэн нь гайхалтай.'
      : sum.bonus.done * 2 >= sum.bonus.total && sum.bonus.done > 0
        ? ` +10 ажлыг идэвхтэй хийсэн нь сайшаалтай (${bonusPoints} оноо).`
        : '';
  if (score >= ACTIVITY_MAX) {
    const topicsLeft = sum.topics.total - sum.topics.done;
    const topicWord = topicsLeft > 0 ? ` Сэдвийн тестээс ${topicsLeft} нь үлдсэн байна — тэдгээрийг өгвөл мэдлэгээ бүр баталгаажуулна.` : '';
    const moreBonus = bonusWord === '' && sum.bonus.total > 0 ? ' Симуляц, бүх дасгал зэрэг +10 ажлыг хийвэл ойлголт чинь улам гүнзгийрнэ.' : '';
    return `Баяр хүргэе! ${from}–${upTo}-р бүлгийн бүх ${sum.lessons.total} хичээлээ давж, улирлын идэвхийн дээд оноо авлаа.${bonusWord}${topicWord}${moreBonus} Ингээд үргэлжлүүлээрэй!`;
  }
  if (score >= 7)
    return `Сайн байна! ${sum.lessons.done}/${sum.lessons.total} хичээл давжээ. Дахиад ердөө ${left} хичээл үлдлээ — ${where}ээс үргэлжлүүлээд дуусгавал 10 оноо болно.${bonusWord} Дахиад жаахан хичээгээрэй!`;
  if (score >= 4) {
    const opening = sum.lessons.done * 2 >= sum.lessons.total ? 'Хагас замаа туулжээ' : 'Сайн ахиж байна';
    return `${opening} — ${sum.lessons.done}/${sum.lessons.total} хичээл давсан байна. Одоо ${where} дээр явж байна. Өдөр бүр нэг хичээл хийвэл үлдсэн ${left} хичээлээ ${left} хоногт дуусгана.${bonusWord} Хичээгээрэй, чадна!`;
  }
  if (sum.lessons.done > 0) {
    // A chapter whose every lesson is passed is named: a real first step
    const whole = chapters.filter(ch => ch.lessons.total > 0 && ch.lessons.done >= ch.lessons.total).map(ch => ch.n);
    const opening =
      whole.length > 0
        ? `${whole.join(', ')}-р бүлгээ бүрэн дуусгасан нь сайн эхлэл (${sum.lessons.done} хичээл).`
        : `Эхлэл тавьжээ — ${sum.lessons.done} хичээл давсан нь сайн.`;
    return `${opening} Одоо ${where}ээс үргэлжлүүлээрэй. Өдөр бүр тогтмол 40 минут гаргавал хурдан ахина.${bonusWord} Дахиад хичээгээрэй!`;
  }
  if (sum.steps.done > 0)
    return `Хичээлийн алхмуудаа хийж эхэлсэн нь сайн (${sum.steps.done} алхам). Одоо гарах билетээ өгч, эхний хичээлээ давахыг зорь. Чадна шүү!`;
  return `Одоогоор давсан хичээл алга байна. ${from}-р бүлгийн 1-р хичээлээс эхэлж, өдөр бүр 40 минут гаргаарай. Асуух зүйл байвал багшаасаа асуугаарай — чамд туслахад бэлэн!`;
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
