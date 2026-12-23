// Builds the site's bank of imported problems from the olympiad archive.
//
//   node scripts/olympiad-bank.mjs --dir <the archive, unzipped>
//
// Run it after scripts/olympiad-import.mjs: it takes the exam packets of the last import (reports/olympiad-import/files.json)
// and, for each packet whose files have text, cuts the paper into its problems by their headings («1-р зэрэглэл»,
// «Зэрэглэл – 1», «1-р бодлого», «Бодлого 1», «Problem 1»), and each problem into its tasks («Даалгавар 1», «1.1», «a.»).
// A test with no headings is read as multiple-choice questions: a question followed by four or five short answers. The
// source's solution file, or the solution half of a paper with solutions, gives each problem its source answer.
//
// Each problem gets the packet's stage and category, and a topic, kind and level found from its words: the teacher checks
// them (status «Багш нягтлах»). The text is the file's own text layer: formulas, tables and figures can be incomplete.
// Lines that name people (the author, the marker, the cipher box) are left out, and no file name reaches the site.
//
// Output:
//   src/olympiad/data/archiveBank.json: the packets and problems for the site, with the counts.
//   reports/olympiad-import/bank.md: what was read from each packet and what was left, for the teacher (never committed).

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { loadPdfjs, readText, readable } from './olympiad-read.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES_JSON = path.join(ROOT, 'reports', 'olympiad-import', 'files.json');
const OUT_FILE = path.join(ROOT, 'src', 'olympiad', 'data', 'archiveBank.json');
const REPORT_FILE = path.join(ROOT, 'reports', 'olympiad-import', 'bank.md');

const args = process.argv.slice(2);
const dir = args[args.indexOf('--dir') + 1];
if (!args.includes('--dir') || !dir) {
  console.error('Usage: node scripts/olympiad-bank.mjs --dir <unzipped archive>');
  process.exit(1);
}
if (!fs.existsSync(FILES_JSON)) {
  console.error('Run scripts/olympiad-import.mjs first: reports/olympiad-import/files.json is missing.');
  process.exit(1);
}
const pdfjs = await loadPdfjs();
const { files, packets } = JSON.parse(fs.readFileSync(FILES_JSON, 'utf8'));
const byPath = new Map(files.map(f => [f.path, f]));

// ---- the site's ids for the registry's names ------------------------------------------------------------------------------

const STAGE_ID = { '01 Дүүрэг, аймаг': 'district', '02 Нийслэл, хот': 'city', '03 Улс': 'national', '04 Коллеж': 'college' };
const STAGE_LABEL = { district: 'Дүүрэг, аймаг', city: 'Нийслэл, хот', national: 'Улс', college: 'Коллеж' };
const categoryId = (category, stage) => {
  const grade = category.match(/^(9|10|11|12)-р анги/);
  if (grade) return `g${grade[1]}`;
  if (category === 'Багш') return stage === 'college' ? 'college-teacher' : 'teacher';
  if (category === 'Сурагч') return 'college-student';
  if (/^Оюутан/.test(category)) return 'university';
  if (/А бүлэг$/.test(category)) return 'group-a';
  if (/Б бүлэг$/.test(category)) return 'group-b';
  // The international olympiad's preparatory problems are for the national team, chosen from the top grades
  if (category === 'Олон улсын олимпиадын бэлтгэл') return 'g12';
  return null;
};
const CATEGORY_LABEL = {
  g9: '9-р анги', g10: '10-р анги', g11: '11-р анги', g12: '12-р анги', teacher: 'Багш', university: 'Оюутан',
  'college-student': 'Коллежийн сурагч', 'college-teacher': 'Коллежийн багш', 'group-a': 'А бүлэг', 'group-b': 'Б бүлэг'
};
// A school year «2025–2026» is the olympiad of its spring
const yearOf = y => {
  const m = String(y).match(/(\d{4})\D+(\d{4})/);
  return m ? Number(m[2]) : Number(String(y).match(/\d{4}/)?.[0] ?? 0) || undefined;
};

// The packet written into the site by hand (data/catalogue.ts) is not imported again
const HAND_MADE = /УХО-32-олимпиад-II-даваа-11-р анги/;

// ---- cleaning the text ---------------------------------------------------------------------------------------------------

// Lines that are no part of a problem: the cipher and marker boxes, the author's and checker's names, page marks, wishes
const DROP_LINE =
  /^=== PAGE \d+$|шифр|шалгагч|гарын үсэг|боловсруулсан|хянасан|зохиосон|бэлтгэсэн|зохиогч|амжилт хүсье|ажлын байрны дугаар|^авсан (оноо|хувь)|^(пойнт|хувь|нийлбэр|дундаж)\b|^шалгагчийн$/iu;
// A short line that is a person's initial and name («Б.Бат», «Ч. Нямгэрэл»)
const PERSON_LINE = /^[А-ЯӨҮЁ]\.\s?[А-ЯӨҮЁ][а-яөүё]+(\s|,|$)/u;

const cleanLines = (read, ext) => {
  // A PDF's running headers and page numbers: lines repeated on many pages, and a page's first or last line when it is a number
  let pages = read.pageTexts && read.pageTexts.length ? read.pageTexts.map(t => t.split('\n')) : [read.text.split('\n')];
  pages = pages.map(lines => lines.map(l => l.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim()));
  if (ext === '.pdf' && pages.length >= 3) {
    // The same line on many pages, its page number aside («51st IChO – Preparatory problems 23»)
    const key = l => l.replace(/^\d{1,3}\s+|\s+\d{1,3}$/g, '#');
    const seen = new Map();
    pages.forEach(lines => new Set(lines.filter(l => l.length > 6).map(key)).forEach(l => seen.set(l, (seen.get(l) ?? 0) + 1)));
    const running = new Set([...seen].filter(([, n]) => n >= Math.max(3, pages.length * 0.3)).map(([l]) => l));
    pages = pages.map(lines => lines.filter(l => !running.has(key(l))));
  }
  pages = pages.map(lines => {
    const out = [...lines];
    while (out.length && /^\d{1,3}$/.test(out[0])) out.shift();
    while (out.length && /^\d{1,3}$/.test(out[out.length - 1])) out.pop();
    return out;
  });
  const lines = [];
  for (const l of pages.flat()) {
    if (DROP_LINE.test(l) || (l.length < 40 && PERSON_LINE.test(l))) continue;
    // A PDF's raised or lowered characters come on lines of their own («г·л», «-1», «)»): joined to the line before
    if (ext === '.pdf' && lines.length && lines[lines.length - 1] && l && l.length <= 3 && !/\p{L}{2}/u.test(l)) {
      lines[lines.length - 1] += l;
      continue;
    }
    lines.push(l);
  }
  return lines;
};

// Lines into paragraphs: a line joins the one before unless that one ends a sentence or this one starts a list item
const reflow = lines => {
  const out = [];
  let cur = '';
  for (const l of lines) {
    if (!l) {
      if (cur) out.push(cur);
      cur = '';
      continue;
    }
    if (cur && (/[.?!:;]$/.test(cur) || /^([-•●▪*]|\d+[.)]\s|[a-zа-яөү][.)]\s)/iu.test(l))) {
      out.push(cur);
      cur = l;
    } else cur = cur ? `${cur} ${l}` : l;
  }
  if (cur) out.push(cur);
  return out.filter(p => /\p{L}|\d/u.test(p));
};

const letters = s => (s.match(/\p{L}/gu) ?? []).length;

// ---- cutting a paper into problems -----------------------------------------------------------------------------------------

const FAMILIES = [
  { id: 'зэрэглэл', re: /^(\d{1,2})\s*-?\s*р\s+зэрэглэл/iu, grade: true },
  { id: 'зэрэглэл', re: /^зэрэглэл\s*[–—-]\s*(\d{1,2})(?!\d)/iu, grade: true },
  { id: 'бодлого', re: /^(\d{1,2})\s*-?\s*р\s+бодлого/iu },
  { id: 'бодлого', re: /^(?:бодлого|задача)\s*№?\s*(\d{1,2})(?!\d)/iu },
  { id: 'problem', re: /^problem\s+(\d{1,2})(?!\d)/iu },
  { id: 'даалгавар', re: /^даалгавар\s*№?\s*(\d{1,2})(?!\d)/iu, fallback: true }
];
// A line with two headings of one kind is a table of marks («1-р зэрэглэл 2-р зэрэглэл …»), and a line with dot leaders is
// a table of contents. A heading of another kind may follow («Бодлого 1. 1-р зэрэглэл (5 оноо)»).
const TOC_LINE = /\.{4,}|…{2,}/;
const anywhere = re => new RegExp(re.source.replace(/^\^/, ''), 'giu');

const findHeadings = lines => {
  let best = null;
  for (const fam of FAMILIES) {
    if (fam.fallback && best) break;
    const occ = [];
    const any = anywhere(fam.re);
    lines.forEach((l, i) => {
      const m = l.match(fam.re);
      if (!m || TOC_LINE.test(l) || (l.match(any) ?? []).length > 1) return;
      occ.push({ line: i, number: Number(m[1]), tail: l.slice(m[0].length) });
    });
    const distinct = new Set(occ.map(o => o.number)).size;
    if (distinct >= (fam.fallback ? 2 : 1) && (!best || distinct > best.distinct)) best = { fam, occ, distinct };
  }
  return best;
};

const POINTS = /\(?\s*(\d+(?:[.,]\d+)?)\s*(?:оноо|пойнт|points?|pts)\s*\)?/iu;
const num = s => Number(String(s).replace(',', '.'));

// Each number's block: from its heading to the next heading; of several headings with one number, the longest block
const blocksOf = (lines, found) => {
  const occ = [...found.occ].sort((a, b) => a.line - b.line);
  const chosen = new Map();
  occ.forEach((o, i) => {
    const end = i + 1 < occ.length ? occ[i + 1].line : lines.length;
    const body = lines.slice(o.line + 1, end);
    const size = letters(body.join(' '));
    if (!chosen.has(o.number) || size > chosen.get(o.number).size) chosen.set(o.number, { ...o, body, size });
  });
  return [...chosen.values()].filter(b => b.size >= 30).sort((a, b) => a.number - b.number);
};

const PART_MARKERS = [
  { re: /^даалгавар\s*№?\s*(\d{1,2})\s*[.:)]?\s*(.*)$/iu, min: 1 },
  { re: /^(\d{1,2}\.\d{1,2})\.?\s+(.+)$/u, min: 2 },
  { re: /^([a-hа-е])\s*[.)]\s*(.+)$/iu, min: 2 },
  { re: /^(\d{1,2})[.)]\s+(.+)$/u, min: 2 }
];
const ANSWER_START = /^(бодолт|хариу|шийдэл|solution)\b/iu;

// One block into the problem's statement and tasks, with its points
const problemOf = (block, family, cutAnswer) => {
  let body = [...block.body];
  // A heading's words that run on to the next line («Problem 6. Deacidification and desulfurization of natural / gas»)
  const ownWords = block.tail.replace(POINTS, '').replace(/\d\s*-?\s*р\s+зэрэглэл/iu, '');
  if (/\p{L}{3}/u.test(ownWords) && body[0] && /^\p{Ll}/u.test(body[0]) && body[0].length < 60) {
    block = { ...block, tail: `${block.tail} ${body[0]}` };
    body = body.slice(1);
  }
  let answer = [];
  if (cutAnswer) {
    const i = body.findIndex(l => ANSWER_START.test(l));
    if (i > 0) {
      answer = body.slice(i);
      body = body.slice(0, i);
    }
  }
  let points = block.tail.match(POINTS) ? num(block.tail.match(POINTS)[1]) : undefined;
  body = body.filter(l => {
    const m = l.match(/^\(?\s*(\d+(?:[.,]\d+)?)\s*(оноо|пойнт)\s*\)?$/iu);
    if (m && points === undefined) points = num(m[1]);
    return !m;
  });
  const marker = PART_MARKERS.find(pm => !(family === 'даалгавар' && pm.min === 1) && body.filter(l => pm.re.test(l)).length >= pm.min);
  const parts = [];
  let statementLines = body;
  if (marker) {
    const first = body.findIndex(l => marker.re.test(l));
    statementLines = body.slice(0, first);
    let cur = null;
    for (const l of body.slice(first)) {
      const m = l.match(marker.re);
      if (m) {
        if (cur) parts.push(cur);
        cur = { id: m[1], lines: [m[2]] };
      } else cur.lines.push(l);
    }
    if (cur) parts.push(cur);
  }
  // The olympiad's own level when the heading gives it after the number («Бодлого 2. 3-р зэрэглэл (6 оноо)»)
  const grade = block.tail.match(/(\d)\s*-?\s*р\s+зэрэглэл/iu);
  const title = block.tail.replace(POINTS, '').replace(/\d\s*-?\s*р\s+зэрэглэл/iu, '').replace(/^[\s.:–—-]+|[\s.:–—-]+$/g, '');
  return {
    number: block.number,
    grade: grade ? Number(grade[1]) : undefined,
    headTitle: letters(title) >= 4 ? title : '',
    points,
    statement: reflow(statementLines),
    parts: parts.map(p => {
      const prompt = reflow(p.lines).join(' ');
      const pts = prompt.match(POINTS);
      return { id: p.id, prompt, ...(pts ? { points: num(pts[1]) } : {}) };
    }).filter(p => letters(p.prompt) >= 3),
    answer: reflow(answer)
  };
};

// A test with no headings: a question, then four or five short answers, between blank lines
const choiceQuestionsOf = lines => {
  const groups = [];
  let cur = [];
  for (const l of lines) {
    if (!l) {
      if (cur.length) groups.push(cur);
      cur = [];
    } else cur.push(l);
  }
  if (cur.length) groups.push(cur);
  const out = [];
  for (let i = 0; i + 1 < groups.length; i++) {
    const q = groups[i].filter(l => !/хэсэг\.|^санамж:|олимпиадын\s*$|даалгавар$/iu.test(l));
    const options = groups[i + 1];
    if (letters(q.join(' ')) >= 12 && options.length >= 4 && options.length <= 5 && options.every(o => o.length <= 140)) {
      out.push({ statement: reflow(q), options });
      i++;
    }
  }
  return out;
};

// ---- topic, kind and level from the words -----------------------------------------------------------------------------------

const TOPIC_WORDS = {
  equilibrium: [['тэнцвэр', 3], ['ле шательен', 3], [/\bk[cp]\b/i, 3], ['equilibri', 3]],
  'acids-bases': [[/\bph\b/i, 3], ['буфер', 3], ['диссоциац', 2], ['гидролиз', 2], ['шүлт', 2], ['хүчил', 1], ['суурь', 1], [/\bacid/i, 1], ['buffer', 3]],
  electrochemistry: [['электролиз', 3], ['потенциал', 2], ['гальван', 3], ['электрод', 2], ['катод', 2], ['анод', 2], ['нернст', 3], ['фарадей', 3], ['electroly', 3], ['electrode', 2], ['fuel cell', 3]],
  redox: [['исэлдэн ангижр', 3], ['исэлдэлтийн зэрэг', 3], ['исэлдүүлэгч', 2], ['ангижруулагч', 2], ['перманганат', 2], ['дихромат', 2], ['oxidation state', 3], ['redox', 3]],
  kinetics: [['хурдны', 3], ['хурд', 1], ['эрэмбэ', 3], ['идэвхжлийн энерги', 3], ['хагас задрал', 3], ['аррениус', 3], ['арениус', 3], ['катализ', 2], ['rate constant', 3], ['kinetic', 3], ['activation energy', 3], ['half-life', 3]],
  thermochemistry: [['энтальпи', 3], ['δh', 2], ['∆h', 2], ['дулаан', 1], ['гесс', 3], ['энтропи', 3], ['гиббс', 3], ['δg', 2], ['∆g', 2], ['enthalpy', 3], ['entropy', 3], ['gibbs', 3]],
  organic: [['органик', 2], ['алкан', 3], ['алкен', 3], ['алкин', 3], ['спирт', 2], ['эфир', 2], ['изомер', 3], ['бензол', 3], ['нүүрсустөрөгч', 3], ['альдегид', 3], ['кетон', 3], ['полимер', 2], ['этанол', 2], ['метан', 1], ['этен', 1], ['пропан', 1], ['бутан', 1], ['amine', 2], ['alkene', 3], ['benzene', 3], ['ester', 2], ['synthes', 2], ['polymer', 2]],
  gases: [['идеал хий', 3], ['клапейрон', 3], ['хийн холимог', 2], ['даралт', 1], ['эзлэхүүн', 1], [/\bpv\s*=/i, 3], ['ideal gas', 3], ['partial pressure', 2]],
  solutions: [['уусмал', 1], ['концентрац', 2], ['уусах чанар', 3], ['массын хувь', 2], ['ууссан бодис', 2], ['solubility', 3], ['concentration', 2]],
  'atomic-structure': [['электроны хуваарилалт', 3], ['электронт бүтэц', 3], ['орбитал', 3], ['изотоп', 3], ['квант', 3], ['спектр', 2], ['протон', 1], ['нейтрон', 2], ['цацраг идэвх', 3], ['orbital', 3], ['isotope', 3], ['quantum', 3], ['π-electron', 3]],
  bonding: [['химийн холбоо', 3], ['гибрид', 3], ['молекулын хэлбэр', 3], ['орон зайн бүтэц', 3], ['льюис', 3], ['туйлт', 2], ['hybrid', 3], ['lewis', 3], ['bond', 1]],
  inorganic: [['металл', 1], ['оксид', 1], ['давс', 1], ['комплекс', 2], ['нитрат', 1], ['сульфат', 1], ['хлорид', 1], ['карбонат', 1], ['элемент', 1], ['complex', 2], ['crystal', 2]],
  analysis: [['титрл', 3], ['шинжилгээ', 2], ['тунадас', 2], ['илрүүл', 2], ['индикатор', 3], ['хроматограф', 3], ['titrat', 3], ['spectroscop', 2], ['nmr', 3]],
  amount: [['моль', 1], ['молийн масс', 2], ['массын харьцаа', 2], ['томьёо', 1], ['томъёо', 1], ['стехиометр', 2], ['molar mass', 2]]
};
const countOf = (text, w) => (typeof w === 'string' ? text.split(w).length - 1 : (text.match(new RegExp(w.source, `${w.flags.replace('g', '')}g`)) ?? []).length);

const topicsOf = text => {
  const t = text.toLowerCase();
  const scores = Object.entries(TOPIC_WORDS)
    .map(([topic, words]) => [topic, words.reduce((n, [w, weight]) => n + Math.min(countOf(t, w), 4) * weight, 0) * (topic === 'amount' ? 0.5 : 1)])
    .sort((a, b) => b[1] - a[1]);
  const [top, topScore] = scores[0];
  if (!topScore) return { topic: 'amount', extraTopics: [] };
  return { topic: top, extraTopics: scores.slice(1, 3).filter(([, s]) => s >= Math.max(3, topScore * 0.5)).map(([x]) => x) };
};

const TYPE_WORDS = [
  ['experiment', /туршилт|experiment|titrat/iu],
  ['chain', /хувирлын|хувирал|схем|scheme/iu],
  ['formula', /томь?ъ?ёо(г|ыг)?\s*(тогтоо|ол)|молекулын томь?ъ?ёо|formula of/iu],
  ['mixture', /холимог|mixture/iu],
  ['yield', /гарц|цэвэршил|yield|purity/iu],
  ['limiting', /илүүдэл|хязгаарлагч|excess|limiting/iu],
  ['unknown', /таних|үл мэдэгдэх|identify|unknown/iu],
  ['equation', /тэгшитгэл(ийг|үүдийг)?\s*бич|тэнцүүл|balance/iu]
];
const typeOf = text => TYPE_WORDS.find(([, re]) => re.test(text))?.[0] ?? 'explain';

const levelOf = (gradeNumber, stage) => {
  if (gradeNumber) return gradeNumber <= 1 ? 'basic' : gradeNumber === 2 ? 'apply' : gradeNumber === 3 ? 'advanced' : 'multi';
  return stage === 'national' ? 'advanced' : 'apply';
};

// A short title: the heading's own words, else the first sentence of the statement
const titleOf = (headTitle, statement, parts) => {
  if (headTitle) return headTitle.slice(0, 100);
  const first = (statement[0] ?? parts[0]?.prompt ?? '').replace(/\s+/g, ' ');
  const cut = first.search(/[.?!:](\s|$)/);
  let t = cut >= 20 ? first.slice(0, cut) : first;
  if (t.length > 90) t = `${t.slice(0, 90).replace(/\s+\S*$/, '')}…`;
  return t;
};

// ---- the packets ----------------------------------------------------------------------------------------------------------

const readCache = new Map();
const readFileText = async f => {
  if (!readCache.has(f.path)) {
    const file = path.join(dir, ...f.path.split('/'));
    readCache.set(f.path, fs.existsSync(file) ? await readText(pdfjs, file, f.ext) : { text: '' });
  }
  return readCache.get(f.path);
};
const FORMAT_RANK = { '.docx': 0, '.pdf': 1, '.pptx': 2 };
const byFormat = (a, b) => (FORMAT_RANK[a.ext] ?? 9) - (FORMAT_RANK[b.ext] ?? 9);

const outPackets = [];
const outProblems = [];
const reportRows = [];
const left = [];

for (const p of packets) {
  const stage = STAGE_ID[p.stage];
  const category = categoryId(p.category, stage);
  const group = p.paths.map(x => byPath.get(x)).filter(Boolean);
  if (p.pictures || p.needsReading) {
    left.push({ p, why: p.garbled ? 'текст нь хуучин фонтоор эвдэрсэн' : p.pictures ? 'зураг хуудас' : 'текстгүй скан' });
    continue;
  }
  if (!stage || !category) {
    left.push({ p, why: 'шат эсвэл ангилал нь тодорхойгүй' });
    continue;
  }
  if (group.some(f => HAND_MADE.test(f.path))) continue;

  const textFiles = group.filter(f => f.hasText);
  const statementFiles = [...textFiles.filter(f => f.role === 'problems').sort(byFormat), ...textFiles.filter(f => f.role === 'problems+solutions').sort(byFormat)];
  const answerFiles = [
    ...textFiles.filter(f => f.role === 'solutions' || f.role === 'problems+solutions').sort(byFormat),
    ...textFiles.filter(f => f.role === 'marking').sort(byFormat)
  ];
  if (!statementFiles.length) {
    left.push({ p, why: 'бодлогын тексттэй файл алга' });
    continue;
  }

  const packetId = `a-${crypto.createHash('sha1').update(p.key).digest('hex').slice(0, 8)}`;
  const main = statementFiles[0];
  const mainRead = await readFileText(main);
  const lines = cleanLines(mainRead, main.ext);
  const lang = readable(mainRead.text) === 'en' ? 'en' : 'mn';
  const found = findHeadings(lines);
  const problems = [];

  if (found) {
    const combined = main.role === 'problems+solutions';
    const blocks = blocksOf(lines, found).map(b => problemOf(b, found.fam.id, combined));
    // The source answers: the solution file cut by the same headings, else the answer half of a paper with solutions
    const answers = new Map();
    for (const af of answerFiles.filter(f => f !== main)) {
      const aRead = await readFileText(af);
      const aLines = cleanLines(aRead, af.ext);
      const aFound = findHeadings(aLines);
      if (!aFound) continue;
      for (const b of blocksOf(aLines, aFound)) if (!answers.has(b.number)) answers.set(b.number, reflow(b.body));
      if (answers.size) break;
    }
    for (const b of blocks) {
      const text = [...b.statement, ...b.parts.map(x => x.prompt)].join(' ');
      const answer = answers.get(b.number) ?? (b.answer.length ? b.answer : null);
      const gradeNumber = found.fam.grade ? b.number : b.grade;
      problems.push({
        id: `${packetId}-${b.number}`,
        number: String(b.number),
        title: titleOf(b.headTitle, b.statement, b.parts),
        ...(gradeNumber ? { sourceGrade: `${gradeNumber}-р зэрэглэл` } : {}),
        ...(b.points !== undefined ? { points: b.points } : {}),
        statement: b.statement.length ? b.statement : b.parts.length ? [] : ['(Нөхцөлийн текст эх файлаас уншигдсангүй.)'],
        parts: b.parts.length ? b.parts : [{ id: '1', prompt: lang === 'en' ? 'Solve the problem.' : 'Бодлогыг бодно уу.' }],
        ...(answer ? { sourceAnswer: answer.join('\n').slice(0, 6000) } : {}),
        ...topicsOf(text),
        type: typeOf(text),
        level: levelOf(gradeNumber, stage),
        lang
      });
    }
  } else {
    // A multiple-choice test: every version of it, its questions counted once
    const seen = new Set();
    let k = 0;
    for (const f of statementFiles.filter(x => x.ext === '.docx').concat(statementFiles.filter(x => x.ext !== '.docx'))) {
      const r = await readFileText(f);
      for (const q of choiceQuestionsOf(cleanLines(r, f.ext))) {
        const key = q.statement.join(' ').toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(key)) continue;
        seen.add(key);
        k++;
        const text = [...q.statement, ...q.options].join(' ');
        problems.push({
          id: `${packetId}-q${k}`,
          number: String(k),
          title: titleOf('', q.statement, []),
          statement: q.statement,
          options: q.options,
          parts: [{ id: '1', prompt: lang === 'en' ? 'Choose the right answer.' : 'Зөв хариултыг сонгоно уу.' }],
          ...topicsOf(text),
          type: typeOf(text),
          level: levelOf(undefined, stage),
          lang,
          choice: true
        });
      }
    }
  }

  if (!problems.length) {
    left.push({ p, why: 'бодлогын гарчиг, сонгох асуулт илэрсэнгүй' });
    continue;
  }

  // The packet's title and time from the paper's first lines
  const headLines = lines.slice(0, found ? Math.min(...found.occ.map(o => o.line)) : 12);
  const header = headLines.filter(l => letters(l) >= 10 && !/анхаарах|бодолтоо|харандаа|бал(аар)? |тэмдэглэгээ|хугацаа|минут|санамж|хэсэг\./iu.test(l));
  const named = header.slice(0, 2).join(' · ').replace(/\s+/g, ' ');
  const title = /ОУХО|IChO/i.test(main.path)
    ? 'Олон улсын химийн 51-р олимпиадын (IChO 2019) бэлтгэл бодлого'
    : /олимпиад|тэмцээн|сорил|olympiad/iu.test(named)
      ? named.slice(0, 120)
      : `Химийн олимпиад · ${STAGE_LABEL[stage]} · ${CATEGORY_LABEL[category]}`;
  const minutes = Number(lines.slice(0, 40).join(' ').match(/(\d{2,3})\s*мин/iu)?.[1]) || undefined;
  const round = lines.slice(0, 12).join(' ').match(/(\b[IVX]{1,3}|\d)\s*-?\s*(?:р|ын|ийн)?\s*даваа/iu);
  const totalPoints = problems.every(x => x.points !== undefined) ? Math.round(problems.reduce((n, x) => n + x.points, 0) * 100) / 100 : undefined;

  outPackets.push({
    id: packetId,
    year: yearOf(p.year),
    stage,
    category,
    ...(round ? { stageOriginal: `${round[1].toUpperCase()} даваа` } : {}),
    title,
    folder: `${p.stage}/${p.category}/${p.year}`,
    files: group.map(f => ({ format: f.ext.replace('.', ''), role: f.role })),
    problemIds: problems.map(x => x.id),
    ...(minutes ? { minutes } : {}),
    ...(totalPoints ? { totalPoints } : {}),
    ...(p.category === 'Олон улсын олимпиадын бэлтгэл' ? { note: 'Олон улсын олимпиадын бэлтгэл' } : {})
  });
  outProblems.push(...problems.map(x => ({ ...x, packetId })));
  reportRows.push({ p, title, n: problems.length, choice: !found, main: main.path, answers: problems.filter(x => x.sourceAnswer).length });
}

const summary = {
  builtAt: new Date().toISOString(),
  packets: outPackets.length,
  problems: outProblems.filter(x => !x.choice).length,
  choiceQuestions: outProblems.filter(x => x.choice).length,
  withSourceAnswer: outProblems.filter(x => x.sourceAnswer).length,
  packetsLeft: left.length,
  leftByReason: Object.fromEntries([...new Set(left.map(x => x.why))].map(w => [w, left.filter(x => x.why === w).length]))
};
fs.writeFileSync(OUT_FILE, JSON.stringify({ summary, packets: outPackets, problems: outProblems }) + '\n', 'utf8');

const md = [
  '# Сайтад оруулсан импортын бодлого',
  '',
  `Үүсгэсэн: ${summary.builtAt}. Энэ файл зөвхөн багшийн компьютерт үлдэнэ.`,
  '',
  `- Багц: ${summary.packets}; бодлого: ${summary.problems}; сонгох асуулт: ${summary.choiceQuestions}; эх бодолттой: ${summary.withSourceAnswer}`,
  `- Оруулаагүй багц: ${summary.packetsLeft} (${Object.entries(summary.leftByReason).map(([w, n]) => `${w} ${n}`).join(', ')})`,
  '',
  '## Оруулсан багц',
  '',
  '| Шат | Анги, ангилал | Он | Гарчиг | Бодлого | Эх бодолт | Уншсан файл |',
  '|---|---|---|---|---|---|---|',
  ...reportRows.map(r => `| ${r.p.stage} | ${r.p.category} | ${r.p.year} | ${r.title} | ${r.n}${r.choice ? ' (сонгох)' : ''} | ${r.answers} | ${path.basename(r.main)} |`),
  '',
  '## Оруулаагүй багц',
  '',
  ...left.map(x => `- ${x.p.stage} · ${x.p.category} · ${x.p.year}: ${x.why} (${x.p.paths.map(q => path.basename(q)).slice(0, 3).join('; ')}${x.p.paths.length > 3 ? ' …' : ''})`),
  ''
];
fs.writeFileSync(REPORT_FILE, md.join('\n'), 'utf8');
console.log(JSON.stringify(summary, null, 2));
