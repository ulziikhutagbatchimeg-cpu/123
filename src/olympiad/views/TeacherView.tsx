import React, { useState } from 'react';
import { Copy, Printer } from 'lucide-react';
import { CATEGORIES, CATEGORY_OF, LEVELS, PROBLEM_TYPES, RECORD_STATUSES, STAGES, STAGE_OF, TOPICS, labelOf, type CategoryId, type StageId } from '../taxonomy';
import { PACKETS } from '../data/catalogue';
import { FEW_PACKETS, allProblems, readOverrides, saveOverrides, sortedPackets, topicFrequencies, type ProblemOverride } from '../bank';
import { useStored } from '../progress';
import { href } from '../router';
import type { Problem } from '../types';
import { Chem, Chip, DataTable, FilterSelect, Fold, Panel, SourceLine } from '../ui';

// The teacher area: the import, the classification and status of each problem, the solutions to check, the topic
// frequencies, and a packet to print. The site's teacher right (the teacher account) is not the olympiad category «Багш».
// The page is public (GitHub Pages), so it holds no protected data: counts, classifications and the problems already in the
// bank only. A registry file opened here is read in this browser and sent nowhere.

const PRIVATE_NAME = /дүн|нэрс|медаль|өргөмжлөл|батламж|тусгай|амжилт|бүртгэл/i;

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
    <h3 className="text-base font-bold">{n}. <Chem text={p.title} />{p.sourcePoints !== undefined ? ` (${p.sourcePoints} оноо)` : ''}</h3>
    <SourceLine problem={p} />
    {p.statement.map((s, i) => <p key={i}><Chem text={s} /></p>)}
    {p.data?.length ? <ul className="text-sm">{p.data.map((d, i) => <li key={i}><Chem text={d} /></li>)}</ul> : null}
    {p.table && <DataTable caption={p.table.caption} head={p.table.head} rows={p.table.rows} />}
    <ol className="list-[lower-alpha] space-y-1 pl-6">
      {p.parts.map(part => <li key={part.id}><Chem text={part.prompt} />{part.points !== undefined ? ` (${part.points})` : ''}</li>)}
    </ol>
    {answers && (p.sourceAnswer || p.markScheme?.length) && (
      <div className="mt-2 rounded border border-slate-300 p-2 text-sm">
        {p.sourceAnswer && <p><span className="font-bold">Эх хариу: </span><Chem text={p.sourceAnswer} /></p>}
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

  if (!teacher) {
    return (
      <Panel>
        <h1 className="text-xl font-extrabold text-slate-900">Багшийн хэсэг</h1>
        <p className="mt-2 text-sm text-slate-700">
          Энэ хэсэг сайтын багшийн эрхтэй бүртгэлээр нэвтэрсэн үед нээгдэнэ. Олимпиадын «Багш» ангиллын бодлого бол тусдаа зүйл: түүнийг «Сэдэв ба бодлого»-оос
          ангиллаар шүүж үзнэ.
        </p>
        <a href={href('report')} className="mt-3 inline-flex text-sm font-semibold text-amber-800 underline">Импортын тайлан</a>
      </Panel>
    );
  }

  const setOverride = (id: string, change: ProblemOverride) => {
    const next = { ...overrides, [id]: { ...(overrides[id] ?? {}), ...change } };
    saveOverrides(next);
  };
  const freq = topicFrequencies(freqCategory, freqStage);
  const doubtful = problems.filter(p => p.readingNotes?.length);
  const printList = printIds.map(id => problems.find(p => p.id === id)).filter((p): p is Problem => !!p);

  return (
    <>
      <div className="space-y-5 print:hidden">
        <header>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Багшийн хэсэг</h1>
          <p className="mt-1 text-sm text-slate-700">
            Энэ хуудас нийтийн GitHub Pages дээр байгаа тул хамгаалалттай мэдээлэл агуулахгүй: зөвхөн тоо, ангилал, сайтад орсон бодлого. Сайтын багшийн эрх олимпиадын
            «Багш» ангиллаас тусдаа.
          </p>
        </header>

        <Fold title="Импорт" summary="Архивыг хэсэгчлэн импортлох, бүртгэлийн CSV-г шалгах" defaultOpen>
          <p>Архивыг багшийн компьютер дээр импортолно. Хэсэгчлэн (шат эсвэл хавтсаар) оруулж болно:</p>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100">{`node scripts/olympiad-import.mjs --dir "<задалсан архив>"
node scripts/olympiad-import.mjs --dir "<задалсан архив>" --only "02 Нийслэл, хот"
node scripts/olympiad-import.mjs --dir "<задалсан архив>" --reset`}</pre>
          <p className="text-xs text-slate-600">
            Скрипт файлын нэрс бүхий тайланг reports/olympiad-import/-д (репод орохгүй), зөвхөн тоог src/olympiad/data/importSummary.json-д бичнэ. Хувийн мэдээлэлтэй файл
            (бүртгэл, дүн, шагнал, xlsx) сайтад орохгүй.
          </p>
          <label className="flex flex-col gap-1 text-sm font-semibold text-slate-800">
            «Файлын бүртгэл.csv»-г энэ хөтөчид шалгах (хаашаа ч илгээгдэхгүй)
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
              {registry.missingColumns.length > 0 && <p className="font-semibold text-rose-700">Багана дутуу: {registry.missingColumns.join(', ')}</p>}
              <p>Мөр: <span className="font-bold">{registry.rows}</span> · хувийн мэдээлэлтэй гэж таних файл: <span className="font-bold">{registry.privateNames.length}</span></p>
              <div className="grid gap-3 sm:grid-cols-2">
                <ul className="text-xs">{registry.byStage.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
                <ul className="text-xs">{registry.byCategory.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
              </div>
              {registry.privateNames.length > 0 && (
                <p className="text-xs text-slate-600">Сайтад орохгүй файл (зөвхөн энэ дэлгэцэд): {registry.privateNames.join('; ')}</p>
              )}
            </div>
          )}
        </Fold>

        <Fold title="Ангилал, төлөв засах" summary={`${problems.length} бодлого · өөрчлөлт энэ хөтөчид, JSON-оор хуулж санд нэмнэ`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-left">
                  <th className="px-2 py-1.5">Бодлого</th>
                  <th className="px-2 py-1.5">Төлөв</th>
                  <th className="px-2 py-1.5">Сэдэв</th>
                  <th className="px-2 py-1.5">Төрөл</th>
                  <th className="px-2 py-1.5">Түвшин</th>
                </tr>
              </thead>
              <tbody>
                {problems.map(p => (
                  <tr key={p.id} className={`border-b border-slate-100 align-top ${overrides[p.id] ? 'bg-amber-50' : ''}`}>
                    <td className="max-w-[18rem] px-2 py-1.5">
                      <a href={href(`problem/${encodeURIComponent(p.id)}`)} className="font-semibold text-amber-800 underline"><Chem text={p.title} /></a>
                      <span className="block text-slate-500">{p.origin === 'practice' ? 'Нэмэлт дадлага' : `${p.year ?? ''} · ${labelOf(STAGES, p.stage)} · ${labelOf(CATEGORIES, p.category)}`}</span>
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
                          {list.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
                        </select>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Өөрчлөлтийг JSON-оор хуулах
            </button>
            <button type="button" disabled={Object.keys(overrides).length === 0} onClick={() => saveOverrides({})} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40">
              Өөрчлөлтийг цуцлах
            </button>
            {copied && <span className="self-center text-xs text-emerald-700">Хуулсан</span>}
          </div>
          <p className="text-xs text-slate-600">Өөрчлөлт зөвхөн энэ хөтөчид харагдана. Бүх хүнд харагдуулахын тулд хуулсан JSON-ийг сайтын санд (data/catalogue.ts) нэмнэ.</p>
        </Fold>

        <Fold title="Бодолт шалгах" summary={`${doubtful.length} бодлогод эргэлзээтэй уншилт, зөрүү тэмдэглэгдсэн`}>
          <ul className="space-y-3">
            {doubtful.map(p => (
              <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-3">
                <a href={href(`problem/${encodeURIComponent(p.id)}`)} className="font-semibold text-amber-800 underline"><Chem text={p.title} /></a>
                <Chip tone="ml-2 border-slate-300 bg-slate-100 text-slate-800">{labelOf(RECORD_STATUSES, p.status)}</Chip>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700">{p.readingNotes!.map((n, i) => <li key={i}><Chem text={n} /></li>)}</ul>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-600">Өөр арга бодолтод зөвхөн багш шалгасны дараа нэмэгдэнэ.</p>
        </Fold>

        <Fold title="Сэдвийн давтамж шалгах" summary="Шалгасан багцаар, анги ба шат тус бүрээр">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FilterSelect label="Анги, ангилал" value={freqCategory} onChange={v => v && setFreqCategory(v as CategoryId)} options={CATEGORIES.map(c => ({ id: c.id, label: c.label }))} />
            <FilterSelect label="Шат" value={freqStage} onChange={v => v && setFreqStage(v as StageId)} options={STAGES.map(s => ({ id: s.id, label: s.label }))} />
          </div>
          <p>
            {CATEGORY_OF[freqCategory]} {STAGE_OF[freqStage]} шалгасан багц: <span className="font-bold">{freq.total}</span>
            {freq.total > 0 && freq.total < FEW_PACKETS && <Chip tone="ml-2 border-rose-300 bg-rose-50 text-rose-800">Мэдээлэл цөөн</Chip>}
          </p>
          {freq.rows.length > 0 && (
            <DataTable head={['Сэдэв', 'Багц', 'Бодлогын дугаар']} rows={freq.rows.map(r => [labelOf(TOPICS, r.topic), `${r.packets.length} / ${freq.total}`, r.problemNumbers.map(x => `${x.packet.year}: ${x.numbers.map(n => n.number).join(', ')}`).join('; ')])} />
          )}
          <p className="text-xs font-bold text-slate-600">Бүх багц</p>
          <ul className="space-y-1 text-xs">
            {sortedPackets(PACKETS).map(k => (
              <li key={k.id}>
                {labelOf(STAGES, k.stage)} · {labelOf(CATEGORIES, k.category)} · {k.year} · {k.title} — {k.checked ? 'шалгасан' : 'шалгаагүй'}
              </li>
            ))}
          </ul>
        </Fold>

        <Fold title="Хэвлэх багц" summary="Бодлого сонгоод хэвлэх, хариу шалгууртай эсвэл шалгуургүй">
          <ul className="space-y-1">
            {problems.map(p => (
              <li key={p.id}>
                <label className="flex items-start gap-2">
                  <input type="checkbox" checked={printIds.includes(p.id)} onChange={e => setPrintIds(ids => (e.target.checked ? [...ids, p.id] : ids.filter(x => x !== p.id)))} className="mt-1" />
                  <span><Chem text={p.title} /> <span className="text-xs text-slate-500">· {labelOf(RECORD_STATUSES, p.status)}</span></span>
                </label>
              </li>
            ))}
          </ul>
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={printAnswers} onChange={e => setPrintAnswers(e.target.checked)} /> Эх хариу, шалгуурыг хамт хэвлэх
          </label>
          <button type="button" disabled={printList.length === 0} onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            <Printer className="h-4 w-4" aria-hidden="true" /> Хэвлэх ({printList.length})
          </button>
        </Fold>

        <Fold title="Анхааруулга" summary="Архивын бүртгэлд анхаарах зүйл">
          <ul className="list-disc space-y-1 pl-5">
            <li>«2025–2026 Улсын химийн олимпиадын II даваа, А/Б бүлэг» PDF «01 Дүүрэг, аймаг»-д бүртгэгдсэн; 2023 оны II даваа «02 Нийслэл, хот»-д байна. Шатыг нягтлах.</li>
            <li>А, Б бүлгийн бодлогод анги өгөхгүй: эх баримт ангийг баталсан үед л ангиар шүүгдэнэ.</li>
            <li>2017, 2018 оны улсын, мөн зарим дүүргийн PDF-ийн текст хуучин фонтоор эвдэрсэн: зургаас нь уншиж оруулна.</li>
            <li>Сурах бичиг, багшийн ном, архивын эх файл эрх нь батлагдах хүртэл нийтийн репод орохгүй.</li>
          </ul>
        </Fold>
      </div>

      {/* The packet to print: only this part goes to paper */}
      <div className="hidden print:block">
        <h2 className="text-xl font-bold">Химийн олимпиадын бэлтгэл · {printList.length} бодлого</h2>
        {printList.map((p, i) => <PrintProblem key={p.id} p={p} n={i + 1} answers={printAnswers} />)}
      </div>
    </>
  );
};
