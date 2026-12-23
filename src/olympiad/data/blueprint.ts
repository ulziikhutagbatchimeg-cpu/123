import raw from './blueprint.json';
import type { CategoryId, StageId, TopicId } from '../taxonomy';

// The olympiad blueprint: past papers coded question by question with the main topic, the marks and what it asks. Written by
// scripts/olympiad-blueprint.mjs from the teacher's blueprint page; the archive's file names are left out.

export type BlueprintKind = 'theory' | 'partial' | 'practical' | 'compilation';
export type BlueprintTopicId =
  | 'stoichiometry'
  | 'atoms-bonding'
  | 'energetics'
  | 'kinetics'
  | 'equilibrium-ph'
  | 'redox-electro'
  | 'organic'
  | 'analysis-practical';

export interface BlueprintQuestion {
  n: number;
  topic: BlueprintTopicId;
  marks: number | null;
  detail: string; // in Mongolian, as the blueprint has it
}

export interface BlueprintPaper {
  id: string;
  category: CategoryId;
  // The group the paper was set for, when the blueprint places it by grade instead (А бүлэг with grade 9, Б бүлэг with 12)
  sourceGroup?: CategoryId;
  stage: StageId | null; // null: the source does not say which stage
  year: string;
  kind: BlueprintKind;
  minutes: number | null;
  full: boolean; // every question coded: only these papers count in the topic frequency
  note: string;
  questions: BlueprintQuestion[];
}

const data = raw as { archiveFiles: number; papers: BlueprintPaper[] };
export const BLUEPRINT_PAPERS: BlueprintPaper[] = data.papers;
export const BLUEPRINT_ARCHIVE_FILES = data.archiveFiles;

// The blueprint's eight main topics, with the site's own topics each one leads to (the first opens from the blueprint)
export const BLUEPRINT_TOPICS: { id: BlueprintTopicId; mn: string; en: string; site: TopicId[] }[] = [
  { id: 'stoichiometry', mn: 'Стехиометр ба найрлага', en: 'Stoichiometry and composition', site: ['amount', 'gases', 'solutions'] },
  { id: 'atoms-bonding', mn: 'Атом ба химийн холбоо', en: 'Atoms and bonding', site: ['atomic-structure', 'bonding'] },
  { id: 'energetics', mn: 'Химийн энерги', en: 'Chemical energetics', site: ['thermochemistry'] },
  { id: 'kinetics', mn: 'Кинетик ба механизм', en: 'Kinetics and mechanism', site: ['kinetics'] },
  { id: 'equilibrium-ph', mn: 'Химийн тэнцвэр ба pH', en: 'Equilibrium and pH', site: ['equilibrium', 'acids-bases'] },
  { id: 'redox-electro', mn: 'Исэлдэн ангижрах, электрохими', en: 'Redox and electrochemistry', site: ['redox', 'electrochemistry'] },
  { id: 'organic', mn: 'Органик бүтэц ба синтез', en: 'Organic structure and synthesis', site: ['organic'] },
  { id: 'analysis-practical', mn: 'Аналитик хими, туршилт', en: 'Analytical chemistry and practical work', site: ['analysis', 'inorganic'] }
];

export const BLUEPRINT_KINDS: { id: BlueprintKind; mn: string; en: string }[] = [
  { id: 'theory', mn: 'Онол', en: 'Theory paper' },
  { id: 'partial', mn: 'Хэсэгчилсэн', en: 'Partly coded' },
  { id: 'practical', mn: 'Сорил', en: 'Practical round' },
  { id: 'compilation', mn: 'Эмхэтгэлийн тойм', en: 'From a compilation' }
];

export const blueprintTopic = (id: BlueprintTopicId) => BLUEPRINT_TOPICS.find(t => t.id === id)!;

// A paper's total marks, when every question has its marks
export const paperMarks = (p: BlueprintPaper): number | null =>
  p.full && p.questions.length > 0 && p.questions.every(q => q.marks !== null) ? p.questions.reduce((n, q) => n + (q.marks ?? 0), 0) : null;

export interface TopicFrequency {
  topic: BlueprintTopicId;
  papers: number; // the fully coded papers that have the topic at least once
  marks: number; // the marks of its questions in those papers
}

// The assessment weight of a share of marks, in per cent of the whole: 0 when there are no marks
export const weightOf = (marks: number, total: number): number => (total > 0 ? Math.round((marks / total) * 100) : 0);

// How often each main topic comes in the fully coded papers given: a topic counts once per paper. The marks of the whole are
// every question's marks in those papers, so that the topics' weights (topic marks ÷ all marks) make up the whole.
export const topicFrequency = (papers: BlueprintPaper[]): { full: number; marks: number; topics: TopicFrequency[] } => {
  const full = papers.filter(p => p.full);
  const by = new Map<BlueprintTopicId, TopicFrequency>();
  full.forEach(p => {
    new Set(p.questions.map(q => q.topic)).forEach(t => {
      const f = by.get(t) ?? { topic: t, papers: 0, marks: 0 };
      f.papers += 1;
      by.set(t, f);
    });
    p.questions.forEach(q => {
      const f = by.get(q.topic)!;
      f.marks += q.marks ?? 0;
    });
  });
  return {
    full: full.length,
    marks: full.reduce((n, p) => n + p.questions.reduce((m, q) => m + (q.marks ?? 0), 0), 0),
    topics: [...by.values()].sort((a, b) => b.papers - a.papers || b.marks - a.marks)
  };
};
