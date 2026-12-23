import { LESSONS, PACKETS, PROBLEMS } from './data/catalogue';
import { parseNumber, read, unitMatches, write, type Filters } from './progress';
import { CATEGORIES, STAGES, placeCategory, type CategoryId, type ErrorTag, type StageId, type TopicId } from './taxonomy';
import type { BaseLink, ExamPacket, NumericAnswer, Problem, TopicLesson } from './types';

// The problem bank as each screen needs it

// The teacher's changes to a problem's classification or status, made in the teacher area of this browser. They show here
// at once, and the teacher copies them out as JSON to add them to the bank for everyone (data/catalogue.ts).
const OVERRIDES_KEY = 'olymp_teacher_overrides_v1';

export type ProblemOverride = Partial<Pick<Problem, 'status' | 'topic' | 'extraTopics' | 'type' | 'level'>>;

export const readOverrides = (): Record<string, ProblemOverride> => read(OVERRIDES_KEY, {});
export const saveOverrides = (all: Record<string, ProblemOverride>) => write(OVERRIDES_KEY, all);

export const allProblems = (): Problem[] => {
  const overrides = readOverrides();
  return PROBLEMS.map(p => (overrides[p.id] ? { ...p, ...overrides[p.id] } : p));
};

// The problems the exam mode uses and the topic lessons build on: only the ones checked for use
export const readyProblems = (): Problem[] => allProblems().filter(p => p.status === 'ready');

// The problems a student can open: the ready ones, and those still to be checked by the teacher, which say so on their page
// (most are cut from the archive's text: data/archive.ts). A record with only its source registered stays hidden, and so
// does a problem the teacher sets back to it. The ready ones come first.
export const openProblems = (): Problem[] => {
  const all = allProblems().filter(p => p.status !== 'registered');
  return [...all.filter(p => p.status === 'ready'), ...all.filter(p => p.status !== 'ready')];
};

// The language of a problem's text: an imported paper's own, else Mongolian
export const problemLang = (p: Problem): 'mn' | 'en' => p.imported?.lang ?? 'mn';

export const problemById = (id: string): Problem | undefined => allProblems().find(p => p.id === id);

export const matchesText = (p: Problem, q: string): boolean => {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [p.title, ...p.statement, ...(p.data ?? []), ...(p.options ?? []), ...p.parts.map(x => x.prompt)].some(s => s.toLowerCase().includes(needle));
};

// The problems that pass every filter set. A group's paper (А, Б) sits under its grade (taxonomy.GROUP_GRADE); an old choice of a group means that grade. A site
// practice problem belongs to no stage or year; it stays under the grades it is written for (all, if none are named).
export const filterProblems = (list: Problem[], filters: Filters): Problem[] => {
  const f = { ...filters, category: placeCategory(filters.category) };
  return list.filter(p => {
    const practice = p.origin === 'practice';
    const practiceFits = practice && (!p.forCategories || p.forCategories.includes(f.category as CategoryId));
    return (
      (!f.topic || p.topic === f.topic || p.extraTopics.includes(f.topic as TopicId)) &&
      (!f.type || p.type === f.type) &&
      (!f.category || practiceFits || p.category === f.category || (p.confirmedGrade !== undefined && `g${p.confirmedGrade}` === f.category)) &&
      (!f.stage || practice || p.stage === f.stage) &&
      (!f.year || String(p.year ?? '') === f.year) &&
      (!f.level || p.level === f.level) &&
      (!f.skill || p.skills.includes(f.skill as never)) &&
      (!f.lang || problemLang(p) === f.lang) &&
      matchesText(p, f.q ?? '')
    );
  });
};

// Which of the filters set would each, if cleared, bring problems back: shown when nothing is found
export const filtersToWiden = (list: Problem[], f: Filters): { key: keyof Filters; found: number }[] =>
  (Object.keys(f) as (keyof Filters)[])
    .filter(k => f[k])
    .map(k => ({ key: k, found: filterProblems(list, { ...f, [k]: undefined }).length }))
    .filter(x => x.found > 0)
    .sort((a, b) => b.found - a.found);

// The years in the bank, newest first
export const yearsOf = (list: Problem[]): number[] => [...new Set(list.map(p => p.year).filter((y): y is number => !!y))].sort((a, b) => b - a);

// A numeric answer checked with its unit: the number within the tolerance, and the unit as written or one of its spellings.
// A value typed in a larger unit (кЖ for Ж) is scaled first. valueOk tells, when the unit is wrong, whether the number is.
export interface NumericVerdict {
  readable: boolean;
  valueOk: boolean;
  unitOk: boolean;
}

export const checkNumeric = (a: NumericAnswer, rawValue: string, rawUnit: string): NumericVerdict => {
  const v = parseNumber(rawValue);
  if (v === null) return { readable: false, valueOk: false, unitOk: false };
  const close = (x: number) => Math.abs(x - a.value) <= a.relTolerance * Math.abs(a.value) + 1e-12;
  if (!a.unit) return { readable: true, valueOk: close(v), unitOk: true };
  if (unitMatches(rawUnit, a.unit, a.unitAlternatives)) return { readable: true, valueOk: close(v), unitOk: true };
  const scaled = (a.scaled ?? []).find(s => unitMatches(rawUnit, s.unit));
  if (scaled) return { readable: true, valueOk: close(v * scaled.factor), unitOk: true };
  return { readable: true, valueOk: close(v), unitOk: false };
};

// The exam packets: in the order stage → grade or category → year (newest first)
const stageIndex = (s: StageId) => STAGES.findIndex(x => x.id === s);
const categoryIndex = (c: CategoryId) => CATEGORIES.findIndex(x => x.id === c);

export const sortedPackets = (list: ExamPacket[] = PACKETS): ExamPacket[] =>
  [...list].sort((a, b) => stageIndex(a.stage) - stageIndex(b.stage) || categoryIndex(a.category) - categoryIndex(b.category) || b.year - a.year);

export const packetById = (id: string): ExamPacket | undefined => PACKETS.find(k => k.id === id);

export const packetProblems = (k: ExamPacket): Problem[] => k.problemIds.map(problemById).filter((p): p is Problem => !!p);

export const lessonFor = (topic: string): TopicLesson | undefined => LESSONS.find(l => l.topic === topic);

// How often a topic came up: counted on the checked exam packets of one category at one stage. A packet counts once for a
// topic however many of its questions use it; copies of a file are one packet; site practice and packets not fully checked
// are left out. A year missing from the archive is not counted as a year without the topic.
export interface TopicFrequency {
  topic: TopicId;
  packets: ExamPacket[]; // the checked packets the topic is in
  problemNumbers: { packet: ExamPacket; numbers: { number: string; id: string }[] }[];
}

export const checkedPackets = (category: CategoryId, stage: StageId): ExamPacket[] =>
  PACKETS.filter(k => k.checked && k.category === category && k.stage === stage);

export const topicFrequencies = (category: CategoryId, stage: StageId): { total: number; rows: TopicFrequency[] } => {
  const packets = checkedPackets(category, stage);
  const rows = new Map<TopicId, TopicFrequency>();
  for (const packet of packets) {
    const problems = packetProblems(packet).filter(p => p.origin === 'archive');
    const byTopic = new Map<TopicId, { number: string; id: string }[]>();
    for (const p of problems) {
      for (const t of [p.topic, ...p.extraTopics]) {
        const numbers = byTopic.get(t) ?? [];
        const n = p.sources[0]?.number ?? '?';
        if (!numbers.some(x => x.id === p.id)) numbers.push({ number: n, id: p.id });
        byTopic.set(t, numbers);
      }
    }
    byTopic.forEach((numbers, topic) => {
      const row = rows.get(topic) ?? { topic, packets: [], problemNumbers: [] };
      row.packets.push(packet);
      row.problemNumbers.push({ packet, numbers });
      rows.set(topic, row);
    });
  }
  return { total: packets.length, rows: [...rows.values()].sort((a, b) => b.packets.length - a.packets.length) };
};

// Fewer checked packets than this, and the counts are marked «Мэдээлэл цөөн»
export const FEW_PACKETS = 3;

// The next exercise after a mistake of this kind: the lesson's theory for an idea, a problem whose method must be chosen
// for a wrong method, the same method again for an arithmetic slip, and the Cambridge base for an equation or a unit
export interface NextStep {
  label: string;
  path?: string; // a screen of the olympiad site
  base?: BaseLink; // or a Cambridge lesson or Calculations page
}

export const nextFor = (p: Problem, tag: ErrorTag): NextStep | null => {
  const lesson = lessonFor(p.topic);
  const pick = (ids: string[]) => ids.map(problemById).find((x): x is Problem => !!x && x.id !== p.id && x.status === 'ready');
  const calc = p.base.find(b => b.kind === 'calculations');
  switch (tag) {
    case 'concept':
      return lesson ? { label: 'Сэдвийн товч онол ба өмнөх мэдлэгийн асуулт', path: `topic/${p.topic}` } : p.base[0] ? { label: p.base[0].label, base: p.base[0] } : null;
    case 'method': {
      const x = lesson && pick(lesson.unfamiliarIds);
      return x ? { label: x.title, path: `problem/${x.id}` } : lesson ? { label: 'Сэдвийн хичээл', path: `topic/${p.topic}` } : null;
    }
    case 'calculation': {
      const x = lesson && pick(lesson.sameMethodIds);
      return x ? { label: x.title, path: `problem/${x.id}` } : null;
    }
    case 'equation':
    case 'unit':
      return calc ? { label: calc.label, base: calc } : lesson ? { label: 'Сэдвийн хичээл', path: `topic/${p.topic}` } : null;
  }
};
