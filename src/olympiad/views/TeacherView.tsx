import React, { useState } from 'react';
import { Copy, Printer } from 'lucide-react';
import { CATEGORIES, CHOOSABLE_CATEGORIES, CATEGORY_OF, LEVELS, PROBLEM_TYPES, RECORD_STATUSES, STAGES, STAGE_OF, TOPICS, categoryName, labelOf, nameOf, type CategoryId, type StageId } from '../taxonomy';
import { PACKETS } from '../data/catalogue';
import { FEW_PACKETS, allProblems, matchesText, readOverrides, saveOverrides, sortedPackets, topicFrequencies, type ProblemOverride } from '../bank';
import { useStored } from '../progress';
import { href } from '../router';
import { getLang, tr } from '../i18n';
import type { Problem } from '../types';
import { Chem, Chip, DataTable, FilterSelect, Fold, Panel, SourceLine } from '../ui';

// The teacher area: the import, the classification and status of each problem, the solutions to check, the topic
// frequencies, and a packet to print. The site's teacher right (the teacher account) is not the olympiad category «Багш».
// The page is public (GitHub Pages), so it holds no protected data: counts, classifications and the problems already in the
// bank only. A registry file opened here is read in this browser and sent nowhere.

const PRIVATE_NAME = /дүн|нэрс|медаль|өргөмжлөл|батламж|тусгай|амжилт|бүртгэл/i;

// Rows of the classification table and the print list shown at once
const PAGE = 30;

const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
};

interface RegistryCheck {
  rows: number;
  byStage: [string, number][];
  byCategory: [string, number][];
  privateNames: string[];
  missingColumns: string[];
}

const checkRegistry = (text: string): RegistryCheck => {
  const [head = [], ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
  const need = ['Шат', 'Анги, ангилал', 'Он', 'Шинэ зам'];
  const missingColumns = need.filter(n => !head.includes(n));
  const col = (n: string) => head.indexOf(n);
  const tally = (i: number) => {
    const m = new Map<string, number>();
    rows.forEach(r => m.set(r[i] || '—', (m.get(r[i] || '—') ?? 0) + 1));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  };
  const path = col('Шинэ зам');
  return {
    rows: rows.length,
    byStage: col('Шат') >= 0 ? tally(col('Шат')) : [],
    byCategory: col('Анги, ангилал') >= 0 ? tally(col('Анги, ангилал')) : [],
    privateNames: path >= 0 ? rows.map(r => r[path].split('/').pop() ?? '').filter(n => PRIVATE_NAME.test(n) || /\.xlsx$/i.test(n)) : [],
    missingColumns
  };
};

const PrintProblem: React.FC<{ p: Problem; n: number; answers: boolean }> = ({ p, n, answers }) => (
  <section className="break-inside-avoid space-y-2 border-b border-slate-300 py-4">
    <h3 className="text-base font-bold">
      {n}. <Chem text={p.title} />
      {p.sourcePoints !== undefined ? ` (${p.sourcePoints} ${tr('оноо', 'points')})` : ''}
    </h3>
    <SourceLine problem={p} />
    {p.statement.map((s, i) => <p key={i}><Chem text={s} /></p>)}
    {p.options?.length ? <ol className="list-[upper-alpha] space-y-0.5 pl-6">{p.options.map((o, i) => <li key={i}><Chem text={o} /></li>)}</ol> : null}
    {p.data?.length ? <ul className="text-sm">{p.data.map((d, i) => <li key={i}><Chem text={d} /></li>)}</ul> : null}
    {p.table && <DataTable caption={p.table.caption} head={p.table.head} rows={p.table.rows} />}
    {!p.options?.length && (
      <ol className="list-[lower-alpha] space-y-1 pl-6">
        {p.parts.map(part => <li key={part.id}><Chem text={part.prompt} />{part.points !== undefined ? ` (${part.points})` : ''}</li>)}
      </ol>
    )}
    {answers && (p.sourceAnswer || p.markScheme?.length) && (
      <div className="mt-2 rounded border border-slate-300 p-2 text-sm">
        {p.sourceAnswer && <p className="whitespace-pre-line"><span className="font-bold">{tr('Эх хариу', 'Source answer')}: </span><Chem text={p.sourceAnswer} /></p>}
        {p.markScheme?.length ? <ul className="mt-1">{p.markScheme.map((m, i) => <li key={i}><Chem text={m.step} /> — {m.points}</li>)}</ul> : null}
      </div>
    )}
  </section>
);

export const TeacherView: React.FC<{ teacher: boolean }> = ({ teacher }) => {
  const overrides = useStored(readOverrides);
  const problems = useStored(allProblems);
  const [registry, setRegistry] = useState<RegistryCheck | null>(null);
  const [freqCategory, setFreqCategory] = useState<CategoryId>('g11');
  const [freqStage, setFreqStage] = useState<StageId>('city');
  const [printIds, setPrintIds] = useState<string[]>([]);
  const [printAnswers, setPrintAnswers] = useState(false);
  const [copied, setCopied] = useState(false);
  // Which problems the table and the print list show: one paper, or a search; and how many rows
  const [packetFilter, setPacketFilter] = useState('');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  if (!teacher) {
    return (
      <Panel>
        <h1 className="text-xl font-extrabold text-slate-900">{tr('Багшийн хэсэг', 'Teacher area')}</h1>
        <p className="mt-2 text-sm text-slate-700">
          {tr(
            'Энэ хэсэг сайтын багшийн эрхтэй бүртгэлээр нэвтэрсэн үед нээгдэнэ. Олимпиадын «Багш» ангиллын бодлого бол тусдаа зүйл: түүнийг «Сэдэв ба бодлого»-оос ангиллаар шүүж үзнэ.',
            "This area opens when you sign in with the site's teacher account. The olympiad category «Teachers» is another thing: filter it by category in «Topics and problems»."
          )}
        </p>
        <a href={href('report')} className="mt-3 inline-flex text-sm font-semibold text-amber-800 underline">{tr('Импортын тайлан', 'Import report')}</a>
      </Panel>
    );
  }

  const setOverride = (id: string, change: ProblemOverride) => {
    const next = { ...overrides, [id]: { ...(overrides[id] ?? {}), ...change } };
    saveOverrides(next);
  };
  const freq = topicFrequencies(freqCategory, freqStage);
  const doubtful = problems.filter(p => p.readingNotes?.length && !p.imported);
  const imported = problems.filter(p => p.imported);
  const printList = printIds.map(id => problems.find(p => p.id === id)).filter((p): p is Problem => !!p);
  const listed = problems.filter(p => (!packetFilter || p.packetId === packetFilter || (packetFilter === 'practice' && p.origin === 'practice')) && matchesText(p, query));
  const freqWho = getLang() === 'en' ? `${labelOf(CATEGORIES, freqCategory)}, ${labelOf(STAGES, freqStage)} stage:` : `${CATEGORY_OF[freqCategory]} ${STAGE_OF[freqStage]} шалгасан багц:`;

  const listFilter = (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <FilterSelect
        label={tr('Багц', 'Paper')}
        value={packetFilter}
        onChange={v => {
          setPacketFilter(v);
          setShown(PAGE);
        }}
        options={[
          ...sortedPackets(PACKETS).map(k => ({ id: k.id, label: `${labelOf(STAGES, k.stage)} · ${categoryName(k.category, k.sourceGroup)} · ${k.year || '—'} · ${k.title}`.slice(0, 110), count: k.problemIds.length })),
          { id: 'practice', label: tr('Нэмэлт дадлага', 'Extra practice'), count: problems.filter(p => p.origin === 'practice').length }
        ]}
      />
      <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-700">
        {tr('Хайлт', 'Search')}
        <input
          type="search"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
          className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-900"
        />
      </label>
    </div>
  );
  const moreButton =
    listed.length > shown ? (
      <button type="button" onClick={() => setShown(n => n + PAGE)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700">
        {tr(`Дахиад харуулах (${listed.length - shown} үлдсэн)`, `Show more (${listed.length - shown} left)`)}
      </button>
    ) : null;

  return (
    <>
      <div className="space-y-5 print:hidden">
        <header>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{tr('Багшийн хэсэг', 'Teacher area')}</h1>
          <p className="mt-1 text-sm text-slate-700">
            {tr(
              'Энэ хуудас нийтийн GitHub Pages дээр байгаа тул хамгаалалттай мэдээлэл агуулахгүй: зөвхөн тоо, ангилал, сайтад орсон бодлого. Сайтын багшийн эрх олимпиадын «Багш» ангиллаас тусдаа.',
              "This page is on public GitHub Pages, so it holds no protected data: counts, classifications and the problems on the site only. The site's teacher right is not the olympiad category «Teachers»."
            )}
          </p>
        </header>

        <Fold title={tr('Импорт', 'Import')} summary={tr('Архивыг хэсэгчлэн импортлох, бодлого бүрээр хуваах, бүртгэлийн CSV-г шалгах', 'Import the archive in parts, cut it into problems, check the registry CSV')} defaultOpen>
          <p>{tr('Архивыг багшийн компьютер дээр импортолно. Хэсэгчлэн (шат эсвэл хавтсаар) оруулж болно, дараа нь бодлого бүрээр хуваана:', "The archive is imported on the teacher's computer, in parts if you like (a stage or a folder), then cut into problems:")}</p>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100">{`node scripts/olympiad-import.mjs --dir "<${tr('задалсан архив', 'unzipped archive')}>"
node scripts/olympiad-import.mjs --dir "<${tr('задалсан архив', 'unzipped archive')}>" --only "02 Нийслэл, хот"
node scripts/olympiad-import.mjs --dir "<${tr('задалсан архив', 'unzipped archive')}>" --reset
node scripts/olympiad-bank.mjs --dir "<${tr('задалсан архив', 'unzipped archive')}>"`}</pre>
          <p className="text-xs text-slate-600">
            {tr(
              'Скрипт файлын нэрс бүхий тайланг reports/olympiad-import/-д (репод орохгүй), зөвхөн тоог src/olympiad/data/importSummary.json-д, хуваасан бодлогыг src/olympiad/data/archiveBank.json-д бичнэ. Хувийн мэдээлэлтэй файл (бүртгэл, дүн, шагнал, xlsx) сайтад орохгүй.',
              'The scripts write the report with file names to reports/olympiad-import/ (never committed), the counts to src/olympiad/data/importSummary.json and the problems cut to src/olympiad/data/archiveBank.json. Files with personal data (registration, results, awards, xlsx) never reach the site.'
            )}
          </p>
          <label className="flex flex-col gap-1 text-sm font-semibold text-slate-800">
            {tr('«Файлын бүртгэл.csv»-г энэ хөтөчид шалгах (хаашаа ч илгээгдэхгүй)', 'Check «Файлын бүртгэл.csv» in this browser (sent nowhere)')}
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={async e => {
                const f = e.target.files?.[0];
                if (f) setRegistry(checkRegistry(await f.text()));
              }}
              className="text-sm"
            />
          </label>
          {registry && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              {registry.missingColumns.length > 0 && <p className="font-semibold text-rose-700">{tr('Багана дутуу', 'Missing columns')}: {registry.missingColumns.join(', ')}</p>}
              <p>
                {tr('Мөр', 'Rows')}: <span className="font-bold">{registry.rows}</span> · {tr('хувийн мэдээлэлтэй гэж таних файл', 'files taken as personal data')}:{' '}
                <span className="font-bold">{registry.privateNames.length}</span>
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <ul className="text-xs">{registry.byStage.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
                <ul className="text-xs">{registry.byCategory.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
              </div>
              {registry.privateNames.length > 0 && (
                <p className="text-xs text-slate-600">{tr('Сайтад орохгүй файл (зөвхөн энэ дэлгэцэд)', 'Files kept off the site (on this screen only)')}: {registry.privateNames.join('; ')}</p>
              )}
            </div>
          )}
        </Fold>

        <Fold
          title={tr('Ангилал, төлөв засах', 'Correct classification and status')}
          summary={tr(`${problems.length} бодлого · өөрчлөлт энэ хөтөчид, JSON-оор хуулж санд нэмнэ`, `${problems.length} problems · changes stay in this browser; copy them as JSON to add to the bank`)}
        >
          {listFilter}
          <p className="text-xs text-slate-600">
            {tr(
              'Архиваас уншсан бодлогыг «Дасгалд ашиглахад бэлэн» болговол шалгалтын горимд бүрэн орно; «Эх материал бүртгэгдсэн» болговол сурагчид нуугдана.',
              'Set a problem read from the archive to «Ready for practice» and it counts fully in the exam mode; set it to «Source registered» to hide it from students.'
            )}
          </p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-left">
                  <th className="px-2 py-1.5">{tr('Бодлого', 'Problem')}</th>
                  <th className="px-2 py-1.5">{tr('Төлөв', 'Status')}</th>
                  <th className="px-2 py-1.5">{tr('Сэдэв', 'Topic')}</th>
                  <th className="px-2 py-1.5">{tr('Төрөл', 'Kind')}</th>
                  <th className="px-2 py-1.5">{tr('Түвшин', 'Level')}</th>
                </tr>
              </thead>
              <tbody>
                {listed.slice(0, shown).map(p => (
                  <tr key={p.id} className={`border-b border-slate-100 align-top ${overrides[p.id] ? 'bg-amber-50' : ''}`}>
                    <td className="max-w-[18rem] px-2 py-1.5">
                      <a href={href(`problem/${encodeURIComponent(p.id)}`)} className="font-semibold text-amber-800 underline"><Chem text={p.title} /></a>
                      <span className="block text-slate-500">
                        {p.origin === 'practice' ? tr('Нэмэлт дадлага', 'Extra practice') : `${p.year ?? ''} · ${labelOf(STAGES, p.stage)} · ${categoryName(p.category, p.sourceGroup)}`}
                        {p.imported ? ` · ${tr('автоматаар уншсан', 'read automatically')}` : ''}
                      </span>
                    </td>
                    {(
                      [
                        ['status', RECORD_STATUSES],
                        ['topic', TOPICS],
                        ['type', PROBLEM_TYPES],
                        ['level', LEVELS]
                      ] as const
                    ).map(([field, list]) => (
                      <td key={field} className="px-2 py-1.5">
                        <select value={p[field] as string} onChange={e => setOverride(p.id, { [field]: e.target.value } as ProblemOverride)} className="rounded-lg border border-slate-300 bg-white px-1.5 py-1">
                          {list.map(x => <option key={x.id} value={x.id}>{nameOf(x)}</option>)}
                        </select>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {moreButton}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={Object.keys(overrides).length === 0}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(overrides, null, 2));
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> {tr('Өөрчлөлтийг JSON-оор хуулах', 'Copy the changes as JSON')}
            </button>
            <button type="button" disabled={Object.keys(overrides).length === 0} onClick={() => saveOverrides({})} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40">
              {tr('Өөрчлөлтийг цуцлах', 'Discard the changes')}
            </button>
            {copied && <span className="self-center text-xs text-emerald-700">{tr('Хуулсан', 'Copied')}</span>}
          </div>
          <p className="text-xs text-slate-600">
            {tr(
              'Өөрчлөлт зөвхөн энэ хөтөчид харагдана. Бүх хүнд харагдуулахын тулд хуулсан JSON-ийг сайтын санд (data/catalogue.ts) нэмнэ.',
              "Changes show only in this browser. To show them to everyone, add the copied JSON to the site's bank (data/catalogue.ts)."
            )}
          </p>
        </Fold>

        <Fold
          title={tr('Бодолт шалгах', 'Check the solutions')}
          summary={tr(
            `${doubtful.length} бодлогод эргэлзээтэй уншилт тэмдэглэгдсэн · архиваас автоматаар уншсан ${imported.length} бодлого бүгд нягтлах`,
            `${doubtful.length} problems with doubtful readings noted · all ${imported.length} problems read automatically to check`
          )}
        >
          <ul className="space-y-3">
            {doubtful.map(p => (
              <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-3">
                <a href={href(`problem/${encodeURIComponent(p.id)}`)} className="font-semibold text-amber-800 underline"><Chem text={p.title} /></a>
                <Chip tone="ml-2 border-slate-300 bg-slate-100 text-slate-800">{labelOf(RECORD_STATUSES, p.status)}</Chip>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700">{p.readingNotes!.map((n, i) => <li key={i}><Chem text={n} /></li>)}</ul>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-600">
            {tr(
              'Архиваас уншсан бодлогын текстийг эх цаастай нь харьцуулж, томьёо, хүснэгт, зургийг нөхөөд «Ангилал, төлөв засах»-аас төлөвийг нь өөрчилнө. Өөр арга бодолтод зөвхөн багш шалгасны дараа нэмэгдэнэ.',
              'Compare the text of each problem read from the archive with the source paper, add the formulas, tables and figures, then change its status in «Correct classification and status». Another method is added to a solution only after the teacher has checked it.'
            )}
          </p>
        </Fold>

        <Fold title={tr('Сэдвийн давтамж шалгах', 'Check the topic frequencies')} summary={tr('Шалгасан багцаар, анги ба шат тус бүрээр', 'By checked papers, for each grade and stage')}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FilterSelect label={tr('Анги, ангилал', 'Grade or category')} value={freqCategory} onChange={v => v && setFreqCategory(v as CategoryId)} options={CHOOSABLE_CATEGORIES.map(c => ({ id: c.id, label: nameOf(c) }))} />
            <FilterSelect label={tr('Шат', 'Stage')} value={freqStage} onChange={v => v && setFreqStage(v as StageId)} options={STAGES.map(s => ({ id: s.id, label: nameOf(s) }))} />
          </div>
          <p>
            {freqWho} <span className="font-bold">{freq.total}</span>
            {freq.total > 0 && freq.total < FEW_PACKETS && <Chip tone="ml-2 border-rose-300 bg-rose-50 text-rose-800">{tr('Мэдээлэл цөөн', 'Few data')}</Chip>}
          </p>
          {freq.rows.length > 0 && (
            <DataTable
              head={[tr('Сэдэв', 'Topic'), tr('Багц', 'Papers'), tr('Бодлогын дугаар', 'Problem numbers')]}
              rows={freq.rows.map(r => [labelOf(TOPICS, r.topic), `${r.packets.length} / ${freq.total}`, r.problemNumbers.map(x => `${x.packet.year}: ${x.numbers.map(n => n.number).join(', ')}`).join('; ')])}
            />
          )}
          <p className="text-xs font-bold text-slate-600">{tr('Бүх багц', 'All papers')}</p>
          <ul className="space-y-1 text-xs">
            {sortedPackets(PACKETS).map(k => (
              <li key={k.id}>
                {labelOf(STAGES, k.stage)} · {categoryName(k.category, k.sourceGroup)} · {k.year || '—'} · {k.title} — {k.checked ? tr('шалгасан', 'checked') : tr('шалгаагүй', 'not checked')}
              </li>
            ))}
          </ul>
        </Fold>

        <Fold title={tr('Хэвлэх багц', 'Print a set')} summary={tr('Бодлого сонгоод хэвлэх, хариу шалгууртай эсвэл шалгуургүй', 'Choose problems and print them, with or without answers')}>
          {listFilter}
          <ul className="space-y-1">
            {listed.slice(0, shown).map(p => (
              <li key={p.id}>
                <label className="flex items-start gap-2">
                  <input type="checkbox" checked={printIds.includes(p.id)} onChange={e => setPrintIds(ids => (e.target.checked ? [...ids, p.id] : ids.filter(x => x !== p.id)))} className="mt-1" />
                  <span>
                    <Chem text={p.title} /> <span className="text-xs text-slate-500">· {labelOf(RECORD_STATUSES, p.status)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {moreButton}
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={printAnswers} onChange={e => setPrintAnswers(e.target.checked)} /> {tr('Эх хариу, шалгуурыг хамт хэвлэх', 'Print the source answers and mark schemes too')}
          </label>
          <button type="button" disabled={printList.length === 0} onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            <Printer className="h-4 w-4" aria-hidden="true" /> {tr('Хэвлэх', 'Print')} ({printList.length})
          </button>
        </Fold>

        <Fold title={tr('Анхааруулга', 'Notes')} summary={tr('Архивын бүртгэлд анхаарах зүйл', 'Things to watch in the archive registry')}>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              {tr(
                '«2025–2026 Улсын химийн олимпиадын II даваа, А/Б бүлэг» PDF «01 Дүүрэг, аймаг»-д бүртгэгдсэн; 2023 оны II даваа «02 Нийслэл, хот»-д байна. Шатыг нягтлах.',
                'The «2025–2026 national olympiad round II, groups A/B» PDFs are filed under «01 Дүүрэг, аймаг»; the 2023 round II is under «02 Нийслэл, хот». Check the stage.'
              )}
            </li>
            <li>{tr('А бүлгийн багц 9-р ангид, Б бүлгийнх 12-р ангид харагдана; эх бүлэг нь ангийн хажууд «эх: А бүлэг» гэж бичигдэнэ.', 'Group A papers show under grade 9 and group B papers under grade 12; the group each was set for is written beside the grade.')}</li>
            <li>{tr('2017, 2018 оны улсын, мөн зарим дүүргийн PDF-ийн текст хуучин фонтоор эвдэрсэн: зургаас нь уншиж оруулна.', 'The text of the 2017 and 2018 national PDFs, and of some district ones, is broken by an old font: read them from the pictures.')}</li>
            <li>{tr('Сурах бичиг, багшийн ном, архивын эх файл эрх нь батлагдах хүртэл нийтийн репод орохгүй.', 'Textbooks, the teacher’s book and the archive files stay out of the public repository until the rights are confirmed.')}</li>
          </ul>
        </Fold>
      </div>

      {/* The packet to print: only this part goes to paper */}
      <div className="hidden print:block">
        <h2 className="text-xl font-bold">
          {tr('Химийн олимпиадын бэлтгэл', 'Chemistry Olympiad preparation')} · {printList.length} {tr('бодлого', 'problems')}
        </h2>
        {printList.map((p, i) => <PrintProblem key={p.id} p={p} n={i + 1} answers={printAnswers} />)}
      </div>
    </>
  );
};
