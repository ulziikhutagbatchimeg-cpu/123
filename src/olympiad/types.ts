import type { CategoryId, LevelId, ProblemTypeId, RecordStatus, SkillId, StageId, TopicId } from './taxonomy';

// One source file of the archive, as the registry («Файлын бүртгэл.csv») lists it. Only files that hold problems, solutions
// or mark schemes are kept here. Guidance, registration and results files are counted in the import report only, and a file
// with personal data never reaches the site.
export interface SourceFile {
  id: string;
  name: string; // the file's own name in the archive
  folder: string; // its folder in the archive
  format: 'pdf' | 'docx' | 'doc' | 'image' | 'other';
  year?: number;
  stage?: StageId;
  stageOriginal?: string; // the stage as the file names it («Хот», «Нийслэл», «Аймаг» ...)
  category?: CategoryId;
  categoryOriginal?: string; // the grade or category as the file names it
  role: 'problems' | 'solutions' | 'marking' | 'problems+solutions';
  copyOf?: string; // another file with the same problems (a PDF of a Word file, a scan, a copy split by grade)
}

// A problem's place in the source: the file, the page of the PDF and the problem's own number
export interface SourceRef {
  fileId: string;
  page?: number;
  number?: string;
}

// A number answer: checked with its unit and the rounding allowed
export interface NumericAnswer {
  kind: 'numeric';
  value: number;
  unit: string; // as written in the answer, such as «г», «моль/л», «л»; empty for a number with no unit
  unitAlternatives?: string[]; // other spellings of the same unit, such as «моль/дм³» for «моль/л»
  relTolerance: number; // the relative difference allowed, such as 0.02 for 2 %
  sigFigs?: number; // the significant figures expected in the final answer, when the source asks for them
  // The same quantity in a larger unit: a value typed in «кЖ/моль» is multiplied by 1000 before it is compared with «Ж/моль»
  scaled?: { unit: string; factor: number }[];
}

// An answer the site cannot mark reliably (an explanation, an equation, a structure): the student compares with the source
// answer or the mark scheme, or asks the teacher
export interface SelfCheckAnswer {
  kind: 'self';
  model: string;
}

export interface ProblemPart {
  id: string; // а, б, в ...
  prompt: string;
  answer?: NumericAnswer | SelfCheckAnswer;
  points?: number; // from the source mark scheme, when there is one
}

// One step of the worked solution, with why it is done
export interface SolutionStep {
  work: string;
  why: string;
}

export interface WorkedSolution {
  given: string[]; // Өгөгдсөн
  find: string; // Олох зүйл
  method: string; // Арга сонгосон үндэслэл
  relation: string; // Урвалын тэгшитгэл эсвэл хамаарал
  steps: SolutionStep[];
  final: string; // Нэгжтэй эцсийн хариу
  check: string; // Хариугаа шалгах арга
  // Who wrote it: the source's own solution, the site's explanation, or the teacher's addition
  origin: 'source' | 'site' | 'teacher';
  alternative?: string; // another correct method, shown once the teacher has checked it
}

// A link to the base lesson a problem needs: a Cambridge lesson or the Calculations page of a course
export interface BaseLink {
  course: 'igcse' | 'as' | 'a';
  kind: 'calculations' | 'lesson';
  target: string; // the Calculations chapter id (data/calcChapters) or the lesson topic id (data/curriculumData)
  label: string;
}

// A reference to a book, kept only when the chapter (and the page, when given) was checked in the book itself: the grade 11
// textbook «Хими XI» (2019), the teacher's book «Хими X–XII», and the Cambridge 9701 Coursebook (3rd edition). The Coursebook
// copy is an e-book without printed page numbers, so it is cited by section only.
export type BookId = 'textbook-11' | 'teacher-10-12' | 'coursebook-9701';

export interface BookRef {
  book: BookId;
  chapter: string;
  pages?: string;
  note?: string; // what the page holds, in a few words
}

export interface Problem {
  id: string;
  // An olympiad's own problem, or a problem written for the site («Нэмэлт дадлага»), kept apart from the source problems
  origin: 'archive' | 'practice';
  status: RecordStatus;
  title: string;
  // The source: files (every version of the same problem), year, stage, category, page and number
  sources: SourceRef[];
  year?: number;
  stage?: StageId;
  stageOriginal?: string;
  category?: CategoryId;
  sourceGroup?: CategoryId; // the group (А, Б) the paper was set for, when the site places it with a grade (taxonomy.GROUP_GRADE)
  confirmedGrade?: number; // for the groups А and Б: the grade the source paper confirms
  // For a site practice problem: the grades and categories it is written for, by the content it needs. Without it the
  // problem shows under every grade.
  forCategories?: CategoryId[];
  packetId?: string; // the exam packet (one paper of one olympiad) the problem belongs to
  statement: string[]; // the conditions, paragraph by paragraph
  data?: string[]; // the numbers given, one per line
  table?: { caption?: string; head: string[]; rows: string[][] };
  figures?: { src: string; caption: string; kind: 'image' | 'graph' | 'table' }[];
  parts: ProblemPart[];
  topic: TopicId;
  extraTopics: TopicId[];
  skills: SkillId[];
  type: ProblemTypeId;
  level: LevelId;
  sourceGrade?: string; // the source's own difficulty mark, if it has one
  sourcePoints?: number; // the problem's points in the source paper
  hints: [string, string]; // Санамж 1: the idea; Санамж 2: the first equation, ratio or scheme
  solution?: WorkedSolution;
  sourceAnswer?: string; // the source's own answer, as given
  markScheme?: { step: string; points: number }[]; // the source's own marking, as given
  teacherMarking?: { step: string; points: number }[]; // the teacher's added criteria, kept apart
  mistakes: string[]; // Түгээмэл алдаа
  examTip: string; // Шалгалтын зөвлөмж: one action for this problem
  base: BaseLink[]; // Суурь ойлголтоо давтах
  books?: BookRef[];
  extraIdea?: string; // «Олимпиадын нэмэлт ойлголт»: an idea beyond the core curriculum, tied to what the student knows
  readingNotes?: string[]; // doubtful readings of a scan (an index, a charge, a coefficient) still to check
  practical?: boolean; // a «Туршилтын даалгавар»: a table to fill, a graph to read, units and precision to check
  options?: string[]; // a multiple-choice question's answers, as the source lists them
  // A problem cut from the archive's text by scripts/olympiad-bank.mjs: the paper's folder in the archive (stage, category,
  // year: never a file name), its number there, the language of the paper, and whether it is a multiple-choice question
  imported?: { folder: string; number: string; lang: 'mn' | 'en'; choice?: boolean };
}

// One exam packet: one paper of one olympiad for one category at one stage, in one year. The topic counts use packets that
// the teacher has checked completely; a packet's topic counts once however many of its questions use it.
export interface ExamPacket {
  id: string;
  year: number;
  stage: StageId;
  stageOriginal?: string;
  category: CategoryId;
  sourceGroup?: CategoryId; // the group (А, Б) the paper was set for, when the site places it with a grade
  title: string;
  fileIds: string[];
  problemIds: string[];
  checked: boolean; // every problem of the packet read and classified by the teacher
  minutes?: number; // the source's own time, when given
  totalPoints?: number;
  imported?: boolean; // cut from the archive's text by scripts/olympiad-bank.mjs, not yet checked by the teacher
  note?: string; // what the packet is, when its stage and category alone do not say (the international olympiad's preparation)
}

// The bank of problems cut from the archive's text (data/archiveBank.json, written by scripts/olympiad-bank.mjs)
export interface ArchiveBank {
  summary: {
    builtAt: string;
    packets: number;
    problems: number;
    choiceQuestions: number;
    withSourceAnswer: number;
    packetsLeft: number;
    leftByReason: Record<string, number>;
  };
  packets: {
    id: string;
    year?: number;
    stage: StageId;
    category: CategoryId;
    stageOriginal?: string;
    title: string;
    folder: string;
    files: { format: string; role: string }[];
    problemIds: string[];
    minutes?: number;
    totalPoints?: number;
    note?: string;
  }[];
  problems: {
    id: string;
    packetId: string;
    number: string;
    title: string;
    sourceGrade?: string;
    points?: number;
    statement: string[];
    options?: string[];
    parts: { id: string; prompt: string; points?: number }[];
    sourceAnswer?: string;
    topic: TopicId;
    extraTopics: TopicId[];
    type: ProblemTypeId;
    level: LevelId;
    lang: 'mn' | 'en';
    choice?: boolean;
  }[];
}

// A topic as a preparation lesson: prior knowledge, short theory, one source example, same-method practice, an unfamiliar
// problem, and what to do next
export interface TopicLesson {
  topic: TopicId;
  priorChecks: { q: string; a: string }[];
  theory: { idea: string; formulas: string[]; units: string[]; conditions: string[] };
  books: BookRef[];
  exampleId?: string; // a source problem worked step by step
  sameMethodIds: string[]; // the same method, applied alone
  unfamiliarIds: string[]; // the method chosen by the student, in unfamiliar conditions
  mistakes: string[];
  extraIdeas?: string[]; // «Олимпиадын нэмэлт ойлголт»
}

// The real counts of the last import (scripts/olympiad-import.mjs writes data/importSummary.json), shown on the report page.
// Counts only: the list of files stays in the teacher's own folder (reports/), never on the site.
export interface ImportSummary {
  importedAt: string;
  archiveFiles: number; // files in the ZIP
  registryRows: number; // rows of «Файлын бүртгэл.csv»
  filesRead: number;
  problemFiles: number; // files that hold problems
  solutionFiles: number; // solution and mark-scheme files
  guidanceFiles: number; // guidance and other general material, kept apart from the problem bank
  privateFiles: number; // registration, results and award files with personal data, left out of the site
  exactCopies: number; // byte-for-byte copies of another file
  multiGradeOriginals: number; // PDFs of several grades that the archive also holds split by grade
  packets: number; // exam packets: one paper of one category at one stage in one year, with its versions
  packetsWithProblems: number; // packets whose problem numbers the import could read
  packetsToRead: number; // scans and pictures without text: to be read in by hand
  packetsGarbled: number; // PDFs whose text layer is in an old font encoding
  pictureFiles: number;
  problemsFound: number; // problems detected in the packets with text
  duplicatesMerged: number; // records of the same problem in another version of its packet, merged into one
  versionsMerged: number; // files merged as versions of a packet (a PDF of a Word file, a copy split by grade)
  needsCheck: number; // files the teacher still has to check
  byStage: Record<string, number>;
  // The files of the archive's folders 05 and 06 that the import placed in one of the four stages, by rule: the reason,
  // the stage, how sure (strong, medium or weak) and the number of files
  placed?: { files: number; rules: { why: string; to: string; sure: string; files: number }[] };
  byType: Record<string, number>;
}
