// The olympiad site's fixed lists: the grade or category of a paper, the stage of the olympiad, the topic, the kind of
// problem, the level, the record's status, and the student's own marks. The names follow the source registry
// («Файлын бүртгэл.csv»); the name a source file itself uses («Хот», «Нийслэл» and so on) is kept on the file's own record.

// Анги, ангилал: the grades 9–12, the teacher, university and college categories, and the groups А and Б. A group gets a
// grade number only when the source paper confirms it (Problem.source.confirmedGrade).
export type CategoryId = 'g9' | 'g10' | 'g11' | 'g12' | 'teacher' | 'university' | 'college-student' | 'college-teacher' | 'group-a' | 'group-b';

export const CATEGORIES: { id: CategoryId; label: string; short: string }[] = [
  { id: 'g9', label: '9-р анги', short: '9' },
  { id: 'g10', label: '10-р анги', short: '10' },
  { id: 'g11', label: '11-р анги', short: '11' },
  { id: 'g12', label: '12-р анги', short: '12' },
  { id: 'teacher', label: 'Багш', short: 'Багш' },
  { id: 'university', label: 'Оюутан', short: 'Оюутан' },
  { id: 'college-student', label: 'Коллежийн сурагч', short: 'Колл. сурагч' },
  { id: 'college-teacher', label: 'Коллежийн багш', short: 'Колл. багш' },
  { id: 'group-a', label: 'А бүлэг', short: 'А' },
  { id: 'group-b', label: 'Б бүлэг', short: 'Б' }
];

// Шат: the four stages of the registry. A file named «Хот» or «Нийслэл» keeps that word in its own record.
export type StageId = 'district' | 'city' | 'national' | 'college';

export const STAGES: { id: StageId; label: string }[] = [
  { id: 'district', label: 'Дүүрэг, аймаг' },
  { id: 'city', label: 'Нийслэл, хот' },
  { id: 'national', label: 'Улс' },
  { id: 'college', label: 'Коллеж' }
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

export const TOPICS: { id: TopicId; label: string }[] = [
  { id: 'amount', label: 'Бодисын тоо хэмжээ' },
  { id: 'solutions', label: 'Уусмал' },
  { id: 'gases', label: 'Хийн хууль' },
  { id: 'atomic-structure', label: 'Атомын бүтэц' },
  { id: 'bonding', label: 'Химийн холбоо' },
  { id: 'thermochemistry', label: 'Урвалын дулаан' },
  { id: 'kinetics', label: 'Урвалын хурд' },
  { id: 'equilibrium', label: 'Химийн тэнцвэр' },
  { id: 'acids-bases', label: 'Хүчил, суурь' },
  { id: 'redox', label: 'Исэлдэн ангижрах урвал' },
  { id: 'electrochemistry', label: 'Цахилгаан хими' },
  { id: 'inorganic', label: 'Органик бус хими' },
  { id: 'organic', label: 'Органик хими' },
  { id: 'analysis', label: 'Чанарын шинжилгээ' }
];

// The calculation skills that the Calculations page links to: a finer tag than the topic, so «Олимпиадын бодлого» on a
// worked example opens the olympiad problems that use the same calculation.
export type SkillId = 'mole' | 'mole-ratio' | 'concentration' | 'gas-volume';

export const SKILLS: { id: SkillId; label: string }[] = [
  { id: 'mole', label: 'Бодисын тоо хэмжээ ба молийн масс' },
  { id: 'mole-ratio', label: 'Урвалын молийн харьцаа' },
  { id: 'concentration', label: 'Уусмалын молийн концентраци' },
  { id: 'gas-volume', label: 'Хийн эзлэхүүн' }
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

export const PROBLEM_TYPES: { id: ProblemTypeId; label: string }[] = [
  { id: 'mixture', label: 'Холимгийн найрлага олох' },
  { id: 'limiting', label: 'Хязгаарлагч урвалж тогтоох' },
  { id: 'unknown', label: 'Үл мэдэгдэх бодис таних' },
  { id: 'chain', label: 'Хувирлын хэлхээ тайлах' },
  { id: 'experiment', label: 'Туршилтын өгөгдөл боловсруулах' },
  { id: 'formula', label: 'Томьёо тогтоох' },
  { id: 'yield', label: 'Гарц, цэвэршил тооцох' },
  { id: 'equation', label: 'Урвалын тэгшитгэл бичих, тэнцүүлэх' },
  { id: 'explain', label: 'Ойлголт тайлбарлах' }
];

// Хүндрэлийн түвшин: how freely the student must choose the method, how unfamiliar the data is, and how many ideas it joins
export type LevelId = 'basic' | 'apply' | 'advanced' | 'multi';

export const LEVELS: { id: LevelId; label: string; note: string }[] = [
  { id: 'basic', label: 'Суурь', note: 'Арга нь нөхцөлөөс шууд харагдана, нэг ойлголт' },
  { id: 'apply', label: 'Хэрэглэх', note: 'Танил аргыг шинэ өгөгдөлд хэрэглэнэ' },
  { id: 'advanced', label: 'Ахисан', note: 'Аргаа өөрөө сонгоно, өгөгдөл нь танил бус' },
  { id: 'multi', label: 'Олон сэдэв хосолсон', note: 'Хэд хэдэн сэдвийн ойлголтыг холбоно' }
];

// The status of a problem's record. Only «Дасгалд ашиглахад бэлэн» reaches the student's practice and the exam mode.
export type RecordStatus = 'registered' | 'teacher-check' | 'ready';

export const RECORD_STATUSES: { id: RecordStatus; label: string }[] = [
  { id: 'registered', label: 'Эх материал бүртгэгдсэн' },
  { id: 'teacher-check', label: 'Багш нягтлах' },
  { id: 'ready', label: 'Дасгалд ашиглахад бэлэн' }
];

// The student's own mark on a problem in «Миний бэлтгэл»
export type SelfStatus = 'independent' | 'with-hints' | 'redo';

export const SELF_STATUSES: { id: SelfStatus; label: string; tone: string }[] = [
  { id: 'independent', label: 'Бие дааж бодсон', tone: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  { id: 'with-hints', label: 'Санамжтай бодсон', tone: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: 'redo', label: 'Дахин бодох', tone: 'bg-rose-100 text-rose-900 border-rose-300' }
];

// Where a mistake was: the idea, the choice of method, the equation, the arithmetic, or the unit
export type ErrorTag = 'concept' | 'method' | 'equation' | 'calculation' | 'unit';

export const ERROR_TAGS: { id: ErrorTag; label: string; next: string }[] = [
  { id: 'concept', label: 'Ойлголт', next: 'Сэдвийн товч онол, өмнөх мэдлэгийн асуултыг дахин үзээрэй.' },
  { id: 'method', label: 'Арга сонголт', next: 'Ижил төрлийн бодлогоос аргаа өөрөө сонгох бодлогыг бодоорой.' },
  { id: 'equation', label: 'Тэгшитгэл', next: 'Урвалын тэгшитгэлээ тэнцүүлэх, молийн харьцааг шалгах дасгал хийгээрэй.' },
  { id: 'calculation', label: 'Тооцоо', next: 'Ижил аргаар бодох дасгалыг дахин бодож, алхам бүрээ шалгаарай.' },
  { id: 'unit', label: 'Нэгж', next: 'Нэгж хувиргалт (см³ ↔ дм³, г ↔ кг) бүхий дасгалыг бодоорой.' }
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

export const labelOf = <T extends string>(list: { id: T; label: string }[], id: T | undefined | null): string =>
  (id && list.find(x => x.id === id)?.label) || '';
