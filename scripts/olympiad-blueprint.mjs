// The olympiad blueprint: reads the teacher's blueprint page (Chemistry_Olympiad_Blueprint.html, kept off the site) and
// writes src/olympiad/data/blueprint.json for the olympiad's «Олимпиадын блюпринт» screen.
//
//   node scripts/olympiad-blueprint.mjs "<path to Chemistry_Olympiad_Blueprint.html>"
//
// The page holds its data as JSON in <script id="source">: `sets`, the papers coded question by question (main topic, marks,
// content), and `rows`, the 653 archive files. Only the papers go to the site, and without their file names: some name a
// person. The archive list stays out; the site keeps only how many files it had. Any category, stage, kind or topic this
// script does not know stops it, so a changed blueprint is looked at before it is published.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = process.argv[2];
if (!source) {
  console.error('Give the path of the blueprint page: node scripts/olympiad-blueprint.mjs "<file>.html"');
  process.exit(1);
}

const html = readFileSync(source, 'utf8');
const match = html.match(/<script[^>]*id="source"[^>]*>([\s\S]*?)<\/script>/);
if (!match) throw new Error('No <script id="source"> in the page');
const data = JSON.parse(match[1]);

const CATEGORY = { '9-р анги': 'g9', '10-р анги': 'g10', '11-р анги': 'g11', '12-р анги': 'g12', Багш: 'teacher', 'А бүлэг': 'group-a', 'Б бүлэг': 'group-b' };
const STAGE = { 'Дүүрэг, аймаг': 'district', 'Нийслэл, хот': 'city', Улс: 'national', Коллеж: 'college', 'Шат тодорхойгүй': null };
const KIND = { Онол: 'theory', Хэсэгчилсэн: 'partial', Сорил: 'practical', 'Эмхэтгэлийн тойм': 'compilation' };
const TOPIC = {
  'Стехиометр ба найрлага': 'stoichiometry',
  'Атом ба химийн холбоо': 'atoms-bonding',
  'Химийн энерги': 'energetics',
  'Кинетик ба механизм': 'kinetics',
  'Химийн тэнцвэр ба pH': 'equilibrium-ph',
  'Исэлдэн ангижрах, электрохими': 'redox-electro',
  'Органик бүтэц ба синтез': 'organic',
  'Аналитик хими, туршилт': 'analysis-practical'
};
const known = (map, value, what) => {
  if (!(value in map)) throw new Error(`Unknown ${what}: «${value}». Add it to scripts/olympiad-blueprint.mjs first.`);
  return map[value];
};

// The 2025–2026 papers are set for А бүлэг and Б бүлэг rather than a grade. The teacher places them in the blueprint by grade:
// А бүлэг with grade 9, Б бүлэг with grade 12. The paper keeps the group it was set for, and the site shows it on the paper.
const GROUP_GRADE = { 'group-a': 'g9', 'group-b': 'g12' };

const papers = data.sets.map(x => {
  // A college teachers' paper is filed under Багш at the stage Коллеж; the site has its own category for it
  const stage = known(STAGE, x.s, 'stage');
  const filed = stage === 'college' && x.c === 'Багш' ? 'college-teacher' : known(CATEGORY, x.c, 'category');
  const category = GROUP_GRADE[filed] ?? filed;
  return {
    id: String(x.i),
    category,
    ...(category !== filed ? { sourceGroup: filed } : {}),
    stage,
    year: String(x.y),
    kind: known(KIND, x.k, 'kind'),
    minutes: typeof x.m === 'number' ? x.m : null,
    full: x.full === true,
    note: typeof x.note === 'string' ? x.note.trim() : '',
    questions: (x.q ?? []).map(q => ({
      n: q.n,
      topic: known(TOPIC, q.t, 'topic'),
      marks: typeof q.m === 'number' ? q.m : null,
      detail: String(q.d ?? '').trim()
    }))
  };
});

const out = {
  // What the site says of the source, in numbers only
  archiveFiles: Array.isArray(data.rows) ? data.rows.length : 0,
  papers
};

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, '../src/olympiad/data/blueprint.json');
writeFileSync(target, `${JSON.stringify(out, null, 1)}\n`, 'utf8');
const full = papers.filter(p => p.full);
console.log(
  `${papers.length} papers (${full.length} fully coded), ${papers.reduce((n, p) => n + p.questions.length, 0)} questions, ${out.archiveFiles} archive files → ${target}`
);
