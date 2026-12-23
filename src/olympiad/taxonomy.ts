import { tr } from './i18n';

// The olympiad site's fixed lists: the grade or category of a paper, the stage of the olympiad, the topic, the kind of
// problem, the level, the record's status, and the student's own marks. The names follow the source registry
// («Файлын бүртгэл.csv»); the name a source file itself uses («Хот», «Нийслэл» and so on) is kept on the file's own record.

// Анги, ангилал: the grades 9–12, the teacher, university and college categories, and the groups А and Б. The site places
// a group's papers with a grade (GROUP_GRADE) and keeps the group they were set for beside it.
export type CategoryId = 'g9' | 'g10' | 'g11' | 'g12' | 'teacher' | 'university' | 'college-student' | 'college-teacher' | 'group-a' | 'group-b';

export const CATEGORIES: { id: CategoryId; label: string; en: string; short: string }[] = [
  { id: 'g9', label: '9-р анги', en: 'Grade 9', short: '9' },
  { id: 'g10', label: '10-р анги', en: 'Grade 10', short: '10' },
  { id: 'g11', label: '11-р анги', en: 'Grade 11', short: '11' },
  { id: 'g12', label: '12-р анги', en: 'Grade 12', short: '12' },
  { id: 'teacher', label: 'Багш', en: 'Teachers', short: 'Багш' },
  { id: 'university', label: 'Оюутан', en: 'University students', short: 'Оюутан' },
  { id: 'college-student', label: 'Коллежийн сурагч', en: 'College students', short: 'Колл. сурагч' },
  { id: 'college-teacher', label: 'Коллежийн багш', en: 'College teachers', short: 'Колл. багш' },
  { id: 'group-a', label: 'А бүлэг', en: 'Group A', short: 'А' },
  { id: 'group-b', label: 'Б бүлэг', en: 'Group B', short: 'Б' }
];

// The teacher's placement of the groups (А for grades 8–9, Б for 10–12): А with grade 9, Б with grade 12. A paper and its
// problems take the grade as their category and keep the group in sourceGroup, which the site shows beside the grade.
export const GROUP_GRADE: Partial<Record<CategoryId, CategoryId>> = { 'group-a': 'g9', 'group-b': 'g12' };
export const placeCategory = <T extends string | undefined>(c: T): T => ((c && GROUP_GRADE[c as CategoryId]) ?? c) as T;

// The choices a grade filter offers: the groups sit under their grades, so they are not offered apart
export const CHOOSABLE_CATEGORIES = CATEGORIES.filter(c => !GROUP_GRADE[c.id]);

// «9-р анги (эх: А бүлэг)»: the grade, and the group the paper was set for when it is placed by grade
export const categoryName = (category?: CategoryId, sourceGroup?: CategoryId): string => {
  const grade = labelOf(CATEGORIES, category);
  return sourceGroup ? `${grade} (${tr('эх', 'set for')}: ${labelOf(CATEGORIES, sourceGroup)})` : grade;
};

// Шат: the four stages of the registry. A file named «Хот» or «Нийслэл» keeps that word in its own record.
export type StageId = 'district' | 'city' | 'national' | 'college';

export const STAGES: { id: StageId; label: string; en: string }[] = [
  { id: 'district', label: 'Дүүрэг, аймаг', en: 'District, province' },
  { id: 'city', label: 'Нийслэл, хот', en: 'Capital, city' },
  { id: 'national', label: 'Улс', en: 'National' },
  { id: 'college', label: 'Коллеж', en: 'College' }
];

// Сэдэв: the main topic of a problem, and of its extra topics. The names are the terms the site uses throughout.
export type TopicId =
  | 'amount'
  | 'solutions'
  | 'gases'
  | 'atomic-structure'
  | 'bonding'
  | 'thermochemistry'
  | 'kinetics'
  | 'equilibrium'
  | 'acids-bases'
  | 'redox'
  | 'electrochemistry'
  | 'inorganic'
  | 'organic'
  | 'analysis';

export const TOPICS: { id: TopicId; label: string; en: string }[] = [
  { id: 'amount', label: 'Бодисын тоо хэмжээ', en: 'Amount of substance' },
  { id: 'solutions', label: 'Уусмал', en: 'Solutions' },
  { id: 'gases', label: 'Хийн хууль', en: 'Gas laws' },
  { id: 'atomic-structure', label: 'Атомын бүтэц', en: 'Atomic structure' },
  { id: 'bonding', label: 'Химийн холбоо', en: 'Chemical bonding' },
  { id: 'thermochemistry', label: 'Урвалын дулаан', en: 'Thermochemistry' },
  { id: 'kinetics', label: 'Урвалын хурд', en: 'Reaction kinetics' },
  { id: 'equilibrium', label: 'Химийн тэнцвэр', en: 'Chemical equilibrium' },
  { id: 'acids-bases', label: 'Хүчил, суурь', en: 'Acids and bases' },
  { id: 'redox', label: 'Исэлдэн ангижрах урвал', en: 'Redox reactions' },
  { id: 'electrochemistry', label: 'Цахилгаан хими', en: 'Electrochemistry' },
  { id: 'inorganic', label: 'Органик бус хими', en: 'Inorganic chemistry' },
  { id: 'organic', label: 'Органик хими', en: 'Organic chemistry' },
  { id: 'analysis', label: 'Чанарын шинжилгээ', en: 'Qualitative analysis' }
];

// The calculation skills that the Calculations page links to: a finer tag than the topic, so «Олимпиадын бодлого» on a
// worked example opens the olympiad problems that use the same calculation.
export type SkillId = 'mole' | 'mole-ratio' | 'concentration' | 'gas-volume';

export const SKILLS: { id: SkillId; label: string; en: string }[] = [
  { id: 'mole', label: 'Бодисын тоо хэмжээ ба молийн масс', en: 'Amount of substance and molar mass' },
  { id: 'mole-ratio', label: 'Урвалын молийн харьцаа', en: 'Mole ratios in reactions' },
  { id: 'concentration', label: 'Уусмалын молийн концентраци', en: 'Molar concentration of solutions' },
  { id: 'gas-volume', label: 'Хийн эзлэхүүн', en: 'Gas volume' }
];

// Бодлогын төрөл: what the problem asks the student to do
export type ProblemTypeId =
  | 'mixture'
  | 'limiting'
  | 'unknown'
  | 'chain'
  | 'experiment'
  | 'formula'
  | 'yield'
  | 'equation'
  | 'explain';

export const PROBLEM_TYPES: { id: ProblemTypeId; label: string; en: string }[] = [
  { id: 'mixture', label: 'Холимгийн найрлага олох', en: 'Composition of a mixture' },
  { id: 'limiting', label: 'Хязгаарлагч урвалж тогтоох', en: 'Limiting reagent' },
  { id: 'unknown', label: 'Үл мэдэгдэх бодис таних', en: 'Identifying an unknown substance' },
  { id: 'chain', label: 'Хувирлын хэлхээ тайлах', en: 'Reaction sequences' },
  { id: 'experiment', label: 'Туршилтын өгөгдөл боловсруулах', en: 'Processing experimental data' },
  { id: 'formula', label: 'Томьёо тогтоох', en: 'Finding a formula' },
  { id: 'yield', label: 'Гарц, цэвэршил тооцох', en: 'Yield and purity' },
  { id: 'equation', label: 'Урвалын тэгшитгэл бичих, тэнцүүлэх', en: 'Writing and balancing equations' },
  { id: 'explain', label: 'Ойлголт тайлбарлах', en: 'Explaining a concept' }
];

// Хүндрэлийн түвшин: how freely the student must choose the method, how unfamiliar the data is, and how many ideas it joins
export type LevelId = 'basic' | 'apply' | 'advanced' | 'multi';

export const LEVELS: { id: LevelId; label: string; en: string; note: string; noteEn: string }[] = [
  { id: 'basic', label: 'Суурь', en: 'Basic', note: 'Арга нь нөхцөлөөс шууд харагдана, нэг ойлголт', noteEn: 'The method is plain from the question; one idea' },
  { id: 'apply', label: 'Хэрэглэх', en: 'Apply', note: 'Танил аргыг шинэ өгөгдөлд хэрэглэнэ', noteEn: 'A familiar method on new data' },
  { id: 'advanced', label: 'Ахисан', en: 'Advanced', note: 'Аргаа өөрөө сонгоно, өгөгдөл нь танил бус', noteEn: 'You choose the method; the data is unfamiliar' },
  { id: 'multi', label: 'Олон сэдэв хосолсон', en: 'Multi-topic', note: 'Хэд хэдэн сэдвийн ойлголтыг холбоно', noteEn: 'Links ideas from several topics' }
];

// The status of a problem's record. Only «Дасгалд ашиглахад бэлэн» reaches the student's practice and the exam mode.
export type RecordStatus = 'registered' | 'teacher-check' | 'ready';

export const RECORD_STATUSES: { id: RecordStatus; label: string; en: string }[] = [
  { id: 'registered', label: 'Эх материал бүртгэгдсэн', en: 'Source registered' },
  { id: 'teacher-check', label: 'Багш нягтлах', en: 'Awaiting teacher check' },
  { id: 'ready', label: 'Дасгалд ашиглахад бэлэн', en: 'Ready for practice' }
];

// The student's own mark on a problem in «Миний бэлтгэл»
export type SelfStatus = 'independent' | 'with-hints' | 'redo';

export const SELF_STATUSES: { id: SelfStatus; label: string; en: string; tone: string }[] = [
  { id: 'independent', label: 'Бие дааж бодсон', en: 'Solved on my own', tone: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  { id: 'with-hints', label: 'Санамжтай бодсон', en: 'Solved with hints', tone: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: 'redo', label: 'Дахин бодох', en: 'Solve again', tone: 'bg-rose-100 text-rose-900 border-rose-300' }
];

// Where a mistake was: the idea, the choice of method, the equation, the arithmetic, or the unit
export type ErrorTag = 'concept' | 'method' | 'equation' | 'calculation' | 'unit';

export const ERROR_TAGS: { id: ErrorTag; label: string; en: string; next: string; nextEn: string }[] = [
  { id: 'concept', label: 'Ойлголт', en: 'Concept', next: 'Сэдвийн товч онол, өмнөх мэдлэгийн асуултыг дахин үзээрэй.', nextEn: 'Go over the short theory of the topic and its prior-knowledge questions again.' },
  { id: 'method', label: 'Арга сонголт', en: 'Choice of method', next: 'Ижил төрлийн бодлогоос аргаа өөрөө сонгох бодлогыг бодоорой.', nextEn: 'Solve a problem of the same kind in which you choose the method yourself.' },
  { id: 'equation', label: 'Тэгшитгэл', en: 'Equation', next: 'Урвалын тэгшитгэлээ тэнцүүлэх, молийн харьцааг шалгах дасгал хийгээрэй.', nextEn: 'Practise balancing the equation and checking the mole ratio.' },
  { id: 'calculation', label: 'Тооцоо', en: 'Arithmetic', next: 'Ижил аргаар бодох дасгалыг дахин бодож, алхам бүрээ шалгаарай.', nextEn: 'Solve the same-method exercise again and check every step.' },
  { id: 'unit', label: 'Нэгж', en: 'Units', next: 'Нэгж хувиргалт (см³ ↔ дм³, г ↔ кг) бүхий дасгалыг бодоорой.', nextEn: 'Do an exercise with unit conversions (cm³ ↔ dm³, g ↔ kg).' }
];

// The genitive forms, for sentences such as «11-р ангийн нийслэл, хотын шатны шалгасан 5 багц»
export const CATEGORY_OF: Record<CategoryId, string> = {
  g9: '9-р ангийн',
  g10: '10-р ангийн',
  g11: '11-р ангийн',
  g12: '12-р ангийн',
  teacher: 'багшийн',
  university: 'оюутны',
  'college-student': 'коллежийн сурагчийн',
  'college-teacher': 'коллежийн багшийн',
  'group-a': 'А бүлгийн',
  'group-b': 'Б бүлгийн'
};

export const STAGE_OF: Record<StageId, string> = {
  district: 'дүүрэг, аймгийн шатны',
  city: 'нийслэл, хотын шатны',
  national: 'улсын шатны',
  college: 'коллежийн шатны'
};

// The books that references point to (types.BookRef)
export const BOOKS: Record<'textbook-11' | 'teacher-10-12' | 'coursebook-9701', string> = {
  'textbook-11': 'Хими XI, 11-р ангийн сурах бичиг (2019)',
  'teacher-10-12': 'Багшийн ном, Хими X–XII',
  'coursebook-9701': 'Cambridge International AS & A Level Chemistry Coursebook, 3rd ed.'
};

export const BOOKS_EN: Record<keyof typeof BOOKS, string> = {
  'textbook-11': 'Chemistry XI, grade 11 textbook (Mongolia, 2019)',
  'teacher-10-12': "Teacher's book, Chemistry X–XII (Mongolia)",
  'coursebook-9701': 'Cambridge International AS & A Level Chemistry Coursebook, 3rd ed.'
};

// A list item's name in the language chosen (i18n): the Mongolian, the English, or both
export const nameOf = (x: { label: string; en?: string }): string => tr(x.label, x.en ?? x.label);

export const labelOf = <T extends string>(list: { id: T; label: string; en?: string }[], id: T | undefined | null): string => {
  const x = id ? list.find(y => y.id === id) : undefined;
  return x ? nameOf(x) : '';
};
