// Imports the chemistry olympiad archive (Chemistry_Olympiad_All_Materials.zip) for the olympiad site.
//
//   node scripts/olympiad-import.mjs --dir <the archive, unzipped> [--only "<folder prefix>"] [--reset]
//
// It reads «Файлын бүртгэл.csv» at the top of the archive and every file the registry lists, and works out, apart from one
// another: the files read, what each file is (problems, solutions, marking, guidance, registration and results), the exact
// copies and the versions of the same paper (PDF, Word, slides, a PDF split by grade), the exam packets, the problems found
// in the text of each packet, and what still needs the teacher (scans and pictures with no text, files with no category).
//
// A large archive can be imported in parts: --only takes the files whose path starts with the prefix (such as
// "03 Улс/12-р анги"), and each part is added to reports/olympiad-import/state.json; the report always covers every part
// imported so far. --reset starts again.
//
// Output:
//   reports/olympiad-import/report.md and files.json: every file with its classification. These stay in the teacher's own
//     folder (reports/ is never committed): file names can hold people's names, and results files hold students' marks.
//   src/olympiad/data/importSummary.json: the counts only, with no file names, for the site's import report.
//
// Reading PDFs needs pdfjs-dist, which the site itself does not use: install it without saving
// (npm install --no-save pdfjs-dist@4.10.38), or set PDFJS_DIST to the folder of an installed copy.

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { pathToFileURL, fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'reports', 'olympiad-import');
const SUMMARY_FILE = path.join(ROOT, 'src', 'olympiad', 'data', 'importSummary.json');

const args = process.argv.slice(2);
const arg = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const dir = arg('--dir');
const only = arg('--only') ?? '';
if (!dir) {
  console.error('Usage: node scripts/olympiad-import.mjs --dir <unzipped archive> [--only "<folder prefix>"] [--reset]');
  process.exit(1);
}

const loadPdfjs = async () => {
  const base = process.env.PDFJS_DIST;
  const target = base ? pathToFileURL(path.join(base, 'legacy', 'build', 'pdf.mjs')).href : 'pdfjs-dist/legacy/build/pdf.mjs';
  try {
    return await import(target);
  } catch {
    console.error('pdfjs-dist was not found: npm install --no-save pdfjs-dist@4.10.38, or set PDFJS_DIST.');
    process.exit(1);
  }
};
const pdfjs = await loadPdfjs();

// ---- the registry -------------------------------------------------------------------------------------------------------

const parseCsv = text => {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
};

const csvPath = path.join(dir, 'Файлын бүртгэл.csv');
const [head, ...registry] = parseCsv(fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, ''));
const col = name => head.indexOf(name);
const C = { stage: col('Шат'), category: col('Анги, ангилал'), year: col('Он'), note: col('Тайлбар'), path: col('Шинэ зам'), source: col('Эх архив дахь зам') };
if (Object.values(C).some(i => i < 0)) {
  console.error(`The registry's columns are not the expected ones: ${head.join(', ')}`);
  process.exit(1);
}
const archiveFiles = (() => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  return walk(dir).length;
})();

// ---- reading a file -----------------------------------------------------------------------------------------------------

// One file out of a ZIP container (a .docx or .pptx), from its central directory
const unzipEntries = (buf, test) => {
  const out = [];
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (test(name)) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      out.push({ name, data: method === 0 ? data : zlib.inflateRawSync(data) });
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
};

const xmlText = xml =>
  xml
    .replace(/<w:tab\/>|<a:tab\/>/g, '\t')
    .replace(/<\/w:p>|<\/a:p>|<w:br\/>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

const pdfPages = async buf => {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    pages.push(tc.items.map(it => it.str + (it.hasEOL ? '\n' : '')).join(''));
  }
  return pages;
};

// Whether a text can be read: Mongolian, English, or garbled. Old Mongolian fonts give Cyrillic as Latin look-alikes
// («OJIHMIIHA» for «ОЛИМПИАД»); such a text layer is no reading of the paper.
const EN_WORDS = new Set(['the', 'and', 'of', 'to', 'in', 'is', 'for', 'with', 'that', 'are', 'what', 'which', 'calculate', 'write']);
const readable = text => {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length < 200) return 'none';
  const cyrillic = (text.match(/\p{Script=Cyrillic}/gu) ?? []).length;
  if (cyrillic / letters.length > 0.4) return 'mn';
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const english = words.filter(w => EN_WORDS.has(w)).length;
  return words.length && english / words.length > 0.03 ? 'en' : 'garbled';
};

// The text of a file, and how many of its pages are scans with no text
const readText = async (file, ext) => {
  const buf = fs.readFileSync(file);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  if (ext === '.pdf') {
    try {
      const pages = await pdfPages(buf);
      return { hash, text: pages.join('\n'), pages: pages.length, scanPages: pages.filter(t => t.replace(/\s/g, '').length < 80).length };
    } catch (e) {
      return { hash, text: '', pages: 0, scanPages: 0, error: e.message };
    }
  }
  if (ext === '.docx') {
    const [doc] = unzipEntries(buf, n => n === 'word/document.xml');
    return { hash, text: doc ? xmlText(doc.data.toString('utf8')) : '', pages: null, scanPages: 0 };
  }
  if (ext === '.pptx') {
    const slides = unzipEntries(buf, n => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    return { hash, text: slides.map(s => xmlText(s.data.toString('utf8'))).join('\n'), pages: slides.length, scanPages: 0 };
  }
  return { hash, text: '', pages: null, scanPages: 0 };
};

// ---- what a file is ----------------------------------------------------------------------------------------------------

// Results, registration and award files: they hold students' names or marks, so they never reach the site. The test is on
// the file's own name; the folder «Ерөнхий, бүртгэл, дүн» alone does not decide it.
const PRIVATE_NAME = /дүн|нэрс|медаль|өргөмжлөл|батламж|тусгай|амжилт|бүртгэл/i;
const GUIDANCE_NAME = /удирдамж|журам|syllabus|хуваарь|хариултын хуудас|заавар|tabigdah/i;
const COMBINED_NAME = /bodlogo&bodolt|бодолттой|negdsen-bodolt/i;
const MARKING_NAME = /шалгуур|түлхүүр/i;
const SOLUTION_NAME = /bodolt|бодолт|(^|[-_ ])sol([-_ .]|$)|answer/i;

const classify = (row, ext) => {
  const name = path.basename(row[C.path]);
  const category = row[C.category];
  if (PRIVATE_NAME.test(name) || ext === '.xlsx') return 'private';
  if (GUIDANCE_NAME.test(name)) return 'guidance';
  if (category === 'Ерөнхий, бүртгэл, дүн' || category === 'Хот, улсын хамтарсан удирдамж') {
    // Pictures and documents in the general folder whose name does not say what they are: kept off the site until checked
    return /\.(png|jpe?g)$/i.test(name) ? 'private' : 'unsorted';
  }
  if (COMBINED_NAME.test(name)) return 'problems+solutions';
  if (MARKING_NAME.test(name)) return 'marking';
  if (SOLUTION_NAME.test(name)) return 'solutions';
  return 'problems';
};

// ---- the stage of the files the archive kept outside the stages ---------------------------------------------------------
//
// Besides its four stages (01–04), the archive has two folders: «05 Бэлтгэл, сорилго, ерөнхий материал» and «06 Шат
// тодорхойгүй». The teacher asked for each of their files to go to one of the four stages. The place of each was set by
// reading the files (2026-12-23), and the report gives the reason of each rule and how sure it is:
// - The coded tests («Кодтой сорилго») are the online «Сорилго» of the Mongolian Chemistry Olympiad Committee, not a round
//   of the olympiad. Its letter of 2022-10-13 gives it two stages. Stage 1 (1.1 and 1.2) is open to every pupil of the
//   aimags and districts. Stage 2 (2.1 and 2.2) takes the pupils who scored above the average; 2.2 is held in Ulaanbaatar,
//   and the first ten of each group go to the national round. So stage 1 goes with the district and aimag round, and
//   stage 2 with the capital-city round below the national one. The letter after the code is the group: А is grades 8–9,
//   Б grades 10–12.
// - A guidance that covers several rounds goes to the first round it covers.
// - The 2019 files come from the archive's «УХО 2019» folder, whose papers with a round on them are of the 30th national
//   olympiad's third round. Practical tasks are set only in the third round (the guidance for rounds 2 and 3 of 2022–2023).
const PREP = '05 Бэлтгэл, сорилго, ерөнхий материал/';
const UNKNOWN = '06 Шат тодорхойгүй/';
const DISTRICT = '01 Дүүрэг, аймаг';
const CITY = '02 Нийслэл, хот';
const NATIONAL = '03 Улс';

// The stage (1 or 2) and the group of a coded test, from the first folder or file name after the year that carries a code
const testCode = rel => {
  for (const part of rel.slice(`${PREP}Кодтой сорилго/`.length).split('/').slice(1)) {
    const m = part.match(/(?:УХО-22-|2022-2023 )([12])[.,]?\d?\s*([АAБB])/);
    if (m) return { round: m[1], group: /[АA]/.test(m[2]) ? 'А бүлэг' : 'Б бүлэг' };
  }
  return null;
};
const isTest = round => rel => rel.startsWith(`${PREP}Кодтой сорилго/`) && testCode(rel)?.round === round;

const PLACEMENT = [
  { test: isTest('1'), to: DISTRICT, sure: 'medium', group: true, why: 'Сорилгын 1-р шат (1.1, 1.2): бүх аймаг, дүүргийн сурагчдад нээлттэй' },
  { test: isTest('2'), to: CITY, sure: 'medium', group: true, why: 'Сорилгын 2-р шат (2.1, 2.2): шалгарсан сурагчид; 2.2-ын бүлэг бүрийн эхний 10 нь улсын даваанд орно' },
  { test: rel => rel.startsWith(`${PREP}Ерөнхий, бүртгэл, дүн/2023/`) && /сорилго/i.test(path.basename(rel)), to: DISTRICT, sure: 'medium', why: 'Сорилгын удирдамж: сорилго 1.1-ээс эхэлнэ' },
  { test: rel => rel.startsWith(`${PREP}Ерөнхий, бүртгэл, дүн/2023/`) && /juram|журам/i.test(path.basename(rel)), to: DISTRICT, sure: 'medium', why: 'Улсын төрөлжсөн олимпиадын ерөнхий удирдамж: сургууль, дүүргийн даваанаас эхэлнэ' },
  { test: rel => rel.startsWith(`${PREP}Ерөнхий, бүртгэл, дүн/2023/`) && /syllabus|силабус/i.test(path.basename(rel)), to: CITY, sure: 'medium', why: 'УХО-ын силабус: II давааны даалгавраас эхлэн мөрдөнө (2, 3-ын давааны удирдамжийн 4-р заалт)' },
  { test: rel => rel.startsWith(`${PREP}Ерөнхий, бүртгэл, дүн/2023/`), to: CITY, sure: 'medium', why: 'Сорилгын 2-р шатын зохион байгуулалтын зураг (хувийн мэдээлэлтэй)' },
  { test: rel => rel.startsWith(`${PREP}Хот, улсын хамтарсан удирдамж/`), to: CITY, sure: 'medium', why: '2, 3-ын давааны удирдамж: II даваанаас эхэлнэ' },
  { test: rel => rel.startsWith(`${PREP}Ерөнхий, бүртгэл, дүн/2019/`) && PRIVATE_NAME.test(path.basename(rel)), to: NATIONAL, sure: 'weak', why: 'УХО 2019 хавтасны дүн: даваа нь заагдаагүй, хавтасны бусад дүн улсын давааных' },
  { test: rel => rel.startsWith(`${PREP}12-р анги/2019/`) || rel.startsWith(`${PREP}Ерөнхий, бүртгэл, дүн/2019/`), to: NATIONAL, sure: 'medium', why: '2019 оны 12-р ангийн бэлтгэлийн цуврал: сорил туршилттай, сорил туршилт зөвхөн III даваанд байдаг' },
  { test: rel => rel.startsWith(`${PREP}Олон улсын олимпиадын бэлтгэл/`), to: NATIONAL, sure: 'medium', why: 'Олон улсын олимпиадын бэлтгэл: улсын шатнаас дээш шат сайтад байхгүй' },
  { test: rel => rel.startsWith(`${UNKNOWN}Багш/2019/`), to: NATIONAL, sure: 'strong', why: '«Улсын химийн XXX олимпиадын багш нарын сорил туршилтын тэмцээн», 2019.05.10: III даваа' },
  { test: rel => rel.startsWith(`${UNKNOWN}12-р анги/2019/`), to: NATIONAL, sure: 'weak', why: 'УХО 2019 хавтас, III давааны «зэрэглэл»-ийн хэлбэртэй; толгойд нь даваа заагаагүй' },
  { test: rel => rel.startsWith(`${UNKNOWN}Ерөнхий, бүртгэл, дүн/2019/`), to: NATIONAL, sure: 'weak', why: 'УХО 2019 хавтасны дүн: даваа нь заагдаагүй, хавтасны бусад дүн улсын давааных' }
];
const SURE_LABEL = { strong: 'тодорхой', medium: 'нотолгоотой', weak: 'нотолгоо сул: багш нягтална' };

// The stage and category a file takes, and the rule that placed it (null for a file the archive already placed)
const placeOf = row => {
  const rel = row[C.path];
  if (!rel.startsWith(PREP) && !rel.startsWith(UNKNOWN)) return { stage: row[C.stage], category: row[C.category], placement: null };
  const rule = PLACEMENT.find(r => r.test(rel));
  if (!rule) {
    console.warn(`Шат тогтоогоогүй: ${rel}`);
    return { stage: row[C.stage], category: row[C.category], placement: null };
  }
  return {
    stage: rule.to,
    category: rule.group ? testCode(rel).group : row[C.category],
    placement: { from: row[C.stage], why: rule.why, sure: rule.sure }
  };
};

// The problems a paper's text shows: the numbers of «N-р зэрэглэл» (the olympiad's own levels), else of «Бодлого N»,
// «Даалгавар N» or «Problem N». A number counts once however often it is written.
const problemNumbers = text => {
  const find = re => [...new Set([...text.matchAll(re)].map(m => Number(m[1])).filter(n => n > 0 && n < 60))].sort((a, b) => a - b);
  const levels = find(/(\d+)\s*-?\s*р\s+зэрэглэл/gi);
  if (levels.length) return { numbers: levels, by: 'зэрэглэл' };
  const named = find(/(?:Бодлого|БОДЛОГО|Даалгавар|ДААЛГАВАР|Problem|PROBLEM)\s*№?\s*(\d+)/g);
  if (named.length) return { numbers: named, by: 'бодлого' };
  return { numbers: [], by: null };
};

// The name of a paper without its version marks, so the question paper, its solutions and its other formats meet.
// (A lookahead stands for the word end: \b does not see Cyrillic letters.)
const paperStem = name =>
  name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/\s*\(түлхүүр\)\s*/gi, '-')
    .replace(/(^|[-_ ])(шалгуур|бодолттой|negdsen-bodolt|bodolt|бодолт|bodlogo&bodolt|bodlogo|бодлого|answer|sol|final)(?=$|[-_ .])/gi, '$1')
    .replace(/[-_ ]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();

// How alike two texts are: the share of their words (four letters or more) that both have
const wordSet = text => new Set((text.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? []));
const similarity = (a, b) => {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / Math.min(a.size, b.size);
};

// ---- the import --------------------------------------------------------------------------------------------------------

fs.mkdirSync(OUT_DIR, { recursive: true });
const stateFile = path.join(OUT_DIR, 'state.json');
const state = !args.includes('--reset') && fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { files: {} };

const part = registry.filter(r => r[C.path].startsWith(only));
let done = 0;
for (const row of part) {
  const rel = row[C.path];
  const file = path.join(dir, ...rel.split('/'));
  const ext = path.extname(rel).toLowerCase();
  const exists = fs.existsSync(file);
  const read = exists ? await readText(file, ext) : { hash: null, text: '', pages: null, scanPages: 0, error: 'missing' };
  const role = classify(row, ext);
  const reading = readable(read.text);
  const usable = role !== 'private' && (reading === 'mn' || reading === 'en');
  const found = usable ? problemNumbers(read.text) : { numbers: [], by: null };
  const placed = placeOf(row);
  state.files[rel] = {
    path: rel,
    stage: placed.stage,
    category: placed.category,
    placement: placed.placement,
    year: row[C.year],
    note: row[C.note],
    source: row[C.source],
    ext,
    role,
    hash: read.hash,
    pages: read.pages,
    scanPages: read.scanPages,
    reading,
    hasText: usable,
    words: usable ? [...wordSet(read.text)].slice(0, 2000) : [],
    numbers: found.numbers,
    numberedBy: found.by,
    error: read.error ?? null
  };
  done++;
  if (done % 50 === 0) console.log(`${done} / ${part.length}`);
}
fs.writeFileSync(stateFile, JSON.stringify(state, null, 1), 'utf8');

// ---- the counts over every part imported so far ---------------------------------------------------------------------------

const files = Object.values(state.files);
const byHash = new Map();
for (const f of files) if (f.hash) byHash.set(f.hash, [...(byHash.get(f.hash) ?? []), f]);
const exactCopies = [...byHash.values()].filter(g => g.length > 1);
const exactExtra = exactCopies.reduce((n, g) => n + g.length - 1, 0);

const PROBLEM_ROLES = ['problems', 'problems+solutions'];
const isPaper = f => ['problems', 'problems+solutions', 'solutions', 'marking'].includes(f.role);

// A packet: one paper of one category at one stage in one year. In each folder the files of the same paper join it: the
// same name in another format, a file whose text is the same paper, and the solutions and marking, which repeat the
// paper's conditions. The grade pages cut from a PDF of several grades are a packet each; the pictures of one folder are
// one packet of pages still to read.
const packets = new Map();
const byFolder = new Map();
for (const f of files.filter(isPaper)) {
  const folder = `${f.stage}|${f.category}|${f.year}|${path.dirname(f.path)}`;
  byFolder.set(folder, [...(byFolder.get(folder) ?? []), f]);
}
for (const [folder, group] of byFolder) {
  const pictures = group.filter(f => /\.(png|jpe?g)$/i.test(f.path));
  if (pictures.length) packets.set(`${folder}|pictures`, pictures);
  const clusters = [];
  for (const f of group.filter(x => !pictures.includes(x))) {
    const key = f.note.startsWith('Эх PDF-ийн хуудас') ? `split|${f.source}|${f.path}` : paperStem(path.basename(f.path));
    const words = new Set(f.words);
    // The same name, or (for two files with text) the same paper in their words
    const home = clusters.find(c => c.keys.has(key) || (words.size > 50 && c.files.some(o => o.words.length > 50 && similarity(words, new Set(o.words)) > 0.6)));
    if (home) {
      home.files.push(f);
      home.keys.add(key);
    } else clusters.push({ keys: new Set([key]), files: [f] });
  }
  // Solutions and marking that found no paper of their own join the most alike paper of the folder
  const isAnswers = c => c.files.every(f => f.role === 'solutions' || f.role === 'marking');
  for (const c of clusters.filter(isAnswers)) {
    const words = new Set(c.files.flatMap(f => f.words));
    const best = clusters
      .filter(o => o !== c && !isAnswers(o))
      .map(o => ({ o, s: similarity(words, new Set(o.files.flatMap(f => f.words))) }))
      .sort((a, b) => b.s - a.s)[0];
    const sole = clusters.filter(o => !isAnswers(o)).length === 1;
    if (best && (best.s > 0.3 || sole)) {
      best.o.files.push(...c.files);
      c.files = [];
    }
  }
  clusters.filter(c => c.files.length).forEach((c, i) => packets.set(`${folder}|${i}`, c.files));
}

// The multi-grade originals of the split PDFs are versions of those packets, not packets of their own
const splitSources = new Set(files.filter(f => f.note.startsWith('Эх PDF-ийн хуудас')).map(f => f.source));
const multiGradeOriginals = files.filter(f => f.category === 'Олон ангийн багц' && splitSources.has(f.source));

let problemsFound = 0;
let problemMentions = 0;
const packetRows = [];
for (const [key, group] of packets) {
  if (group.every(f => f.category === 'Олон ангийн багц')) continue;
  const problemFiles = group.filter(f => PROBLEM_ROLES.includes(f.role));
  const counted = problemFiles.length ? problemFiles : group;
  const best = Math.max(0, ...counted.map(f => f.numbers.length));
  problemsFound += best;
  problemMentions += group.reduce((n, f) => n + f.numbers.length, 0);
  const needsReading = group.every(f => !f.hasText);
  const garbled = needsReading && group.some(f => f.reading === 'garbled');
  packetRows.push({
    garbled,
    pictures: key.endsWith('|pictures'),
    key,
    stage: group[0].stage,
    category: group[0].category,
    year: group[0].year,
    files: group.length,
    problems: best,
    numberedBy: counted.find(f => f.numbers.length === best)?.numberedBy ?? null,
    hasSolutions: group.some(f => f.role !== 'problems'),
    needsReading,
    paths: group.map(f => f.path)
  });
}

const count = role => files.filter(f => f.role === role).length;
// The files that joined a paper as another version of it (another format, its solutions or marking), and the PDFs of
// several grades whose pages are counted in each grade's packet
const versionsMerged = packetRows.filter(p => !p.pictures).reduce((n, p) => n + p.files - 1, 0) + multiGradeOriginals.length;
const needsCheck = files.filter(
  f =>
    f.role !== 'private' &&
    f.role !== 'guidance' &&
    (!f.hasText || /тодорхойгүй/.test(f.category) || /тодорхойгүй/.test(f.stage) || f.role === 'unsorted' || f.placement?.sure === 'weak')
);

// The files placed in a stage by the rules above, by rule
const placedFiles = files.filter(f => f.placement);
const placedRules = [...new Set(placedFiles.map(f => f.placement.why))].map(why => {
  const group = placedFiles.filter(f => f.placement.why === why);
  return { why, from: [...new Set(group.map(f => f.placement.from))].join(', '), to: group[0].stage, sure: group[0].placement.sure, files: group.length };
}).sort((a, b) => a.to.localeCompare(b.to) || b.files - a.files);

const summary = {
  importedAt: new Date().toISOString(),
  archiveFiles,
  registryRows: registry.length,
  filesRead: files.length,
  problemFiles: files.filter(f => PROBLEM_ROLES.includes(f.role)).length,
  solutionFiles: count('solutions') + count('marking'),
  guidanceFiles: count('guidance') + count('unsorted'),
  privateFiles: count('private'),
  exactCopies: exactExtra,
  multiGradeOriginals: multiGradeOriginals.length,
  packets: packetRows.length,
  packetsWithProblems: packetRows.filter(p => p.problems > 0).length,
  packetsToRead: packetRows.filter(p => p.needsReading).length,
  packetsGarbled: packetRows.filter(p => p.garbled).length,
  pictureFiles: files.filter(f => /\.(png|jpe?g)$/i.test(f.path) && f.role !== 'private').length,
  problemsFound,
  duplicatesMerged: problemMentions - problemsFound,
  versionsMerged,
  needsCheck: needsCheck.length,
  byStage: Object.fromEntries([...new Set(files.map(f => f.stage))].sort().map(s => [s, files.filter(f => f.stage === s).length])),
  // Counts and reasons only: no file names
  placed: { files: placedFiles.length, rules: placedRules.map(({ why, to, sure, files: n }) => ({ why, to, sure, files: n })) },
  byType: Object.fromEntries([...new Set(files.map(f => f.ext))].sort().map(e => [e, files.filter(f => f.ext === e).length]))
};
fs.writeFileSync(SUMMARY_FILE, JSON.stringify(summary, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'files.json'), JSON.stringify({ files, packets: packetRows }, null, 1), 'utf8');

const lines = [
  '# Олимпиадын архивын импортын тайлан',
  '',
  `Импортолсон: ${summary.importedAt}. Энэ файл зөвхөн багшийн компьютерт үлдэнэ (reports/ репод орохгүй).`,
  '',
  `- ZIP дахь файл: ${archiveFiles} (бүртгэлийн ${registry.length} мөр, CSV ба унших заавар)`,
  `- Уншсан файл: ${summary.filesRead}`,
  `- Бодлоготой файл: ${summary.problemFiles}; бодолт, шалгуурын файл: ${summary.solutionFiles}`,
  `- Удирдамж, бусад ерөнхий материал: ${summary.guidanceFiles}; хувийн мэдээлэлтэй (бүртгэл, дүн, шагнал): ${summary.privateFiles}`,
  `- Яг ижил хуулбар: ${summary.exactCopies}; ангиар салгасан эх PDF: ${summary.multiGradeOriginals}`,
  `- Шалгалтын багц: ${summary.packets} (бодлого илэрсэн ${summary.packetsWithProblems}, текстгүй тул уншиж оруулах ${summary.packetsToRead})`,
  `- Илрүүлсэн бодлого: ${summary.problemsFound}; хувилбаруудад давтагдсан бичлэг нэгтгэсэн: ${summary.duplicatesMerged}`,
  `- Нягтлах шаардлагатай файл: ${summary.needsCheck}`,
  '',
  '## Багцууд',
  '',
  '| Шат | Анги, ангилал | Он | Файл | Бодлого | Бодолт | Тэмдэглэл | Файлууд |',
  '|---|---|---|---|---|---|---|---|',
  ...packetRows
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(p => `| ${p.stage} | ${p.category} | ${p.year} | ${p.files} | ${p.problems || '—'} | ${p.hasSolutions ? 'байна' : '—'} | ${p.garbled ? 'текст нь хуучин фонтоор эвдэрсэн: уншиж оруулах' : p.pictures ? 'зураг хуудас: уншиж оруулах' : p.needsReading ? 'текстгүй скан: уншиж оруулах' : p.problems ? `«${p.numberedBy}»-ээр илэрсэн` : 'дугаар илрээгүй: нягтлах'} | ${p.paths.map(x => path.basename(x)).slice(0, 4).join('; ')}${p.paths.length > 4 ? ' …' : ''} |`),
  '',
  '## 05, 06 хавтаснаас шатанд оруулсан файл',
  '',
  `Нийт ${placedFiles.length} файл. Дүрэм бүрийн шалтгаан, хэр итгэлтэй нь:`,
  '',
  '| Шалтгаан | Хаанаас | Шат | Итгэл | Файл |',
  '|---|---|---|---|---|',
  ...placedRules.map(r => `| ${r.why} | ${r.from} | ${r.to} | ${SURE_LABEL[r.sure]} | ${r.files} |`),
  '',
  'Нотолгоо сул файлууд (багш нягтална):',
  '',
  ...placedFiles.filter(f => f.placement.sure === 'weak').map(f => `- ${f.path} → ${f.stage}`),
  '',
  '## Нягтлах шаардлагатай файл',
  '',
  ...needsCheck.map(f => `- ${f.path} (${f.role}${f.hasText ? '' : ', текстгүй'})`),
  '',
  '## Хувийн мэдээлэлтэй, сайтад оруулахгүй файл',
  '',
  ...files.filter(f => f.role === 'private').map(f => `- ${f.path}`),
  ''
];
fs.writeFileSync(path.join(OUT_DIR, 'report.md'), lines.join('\n'), 'utf8');
console.log(JSON.stringify(summary, null, 2));
