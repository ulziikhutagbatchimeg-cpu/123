import type { ArchiveBank, ExamPacket, Problem } from '../types';
import { placeCategory, type CategoryId } from '../taxonomy';
import bank from './archiveBank.json';

// The problems cut from the archive's text by scripts/olympiad-bank.mjs: every packet whose files have a text layer, problem
// by problem, with the stage and category of its folder and a topic, kind and level found from its words. None is checked
// by the teacher yet («Багш нягтлах»): the text can miss formulas, tables and figures, and the classification is a guess.
// They have no hints or worked solution; the source's own solution is kept when the archive has one.

const BANK = bank as unknown as ArchiveBank;

export const ARCHIVE_SUMMARY = BANK.summary;

const packetOf = new Map(BANK.packets.map(p => [p.id, p]));

// A group's paper (А, Б) goes under its grade, as the teacher placed them; the group stays beside it
const placed = (category: CategoryId) => {
  const grade = placeCategory(category);
  return grade === category ? { category } : { category: grade, sourceGroup: category };
};

const READING_NOTE =
  'Текстийг эх файлаас автоматаар уншиж, бодлого бүрээр хуваасан: томьёоны доод, дээд индекс, хүснэгт, зураг дутуу байж болно. Сэдэв, төрөл, түвшинг үгээр нь таамагласан.';

export const ARCHIVE_PROBLEMS: Problem[] = BANK.problems.map(x => {
  const k = packetOf.get(x.packetId)!;
  return {
    id: x.id,
    origin: 'archive',
    status: 'teacher-check',
    title: x.title,
    sources: [],
    year: k.year,
    stage: k.stage,
    stageOriginal: k.stageOriginal,
    ...placed(k.category),
    packetId: k.id,
    statement: x.statement,
    options: x.options,
    parts: x.parts,
    topic: x.topic,
    extraTopics: x.extraTopics,
    skills: [],
    type: x.type,
    level: x.level,
    sourceGrade: x.sourceGrade,
    sourcePoints: x.points,
    hints: ['', ''],
    sourceAnswer: x.sourceAnswer,
    mistakes: [],
    examTip: '',
    base: [],
    readingNotes: [READING_NOTE],
    practical: x.type === 'experiment' || undefined,
    imported: { folder: k.folder, number: x.number, lang: x.lang, choice: x.choice }
  };
});

export const ARCHIVE_PACKETS: ExamPacket[] = BANK.packets.map(k => ({
  id: k.id,
  year: k.year ?? 0,
  stage: k.stage,
  stageOriginal: k.stageOriginal,
  ...placed(k.category),
  title: k.title,
  fileIds: k.files.map((_, i) => `${k.id}-f${i + 1}`),
  problemIds: k.problemIds,
  checked: false,
  minutes: k.minutes,
  totalPoints: k.totalPoints,
  imported: true,
  note: k.note
}));
