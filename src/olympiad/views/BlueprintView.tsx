import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BarChart3, Search } from 'lucide-react';
import {
  BLUEPRINT_ARCHIVE_FILES,
  BLUEPRINT_KINDS,
  BLUEPRINT_PAPERS,
  BLUEPRINT_TOPICS,
  blueprintTopic,
  paperMarks,
  topicFrequency,
  weightOf,
  type BlueprintPaper
} from '../data/blueprint';
import { CATEGORIES, STAGES, categoryName, labelOf, nameOf } from '../taxonomy';
import { Dropdown } from '../menu';
import { href, replaceParams, type Route } from '../router';
import { getLang, T, tr } from '../i18n';
import { Chip, Fold, Panel } from '../ui';

// Олимпиадын блюпринт: the past papers question by question (main topic, marks, what it asks), filtered by category, stage,
// year and kind, and how often each main topic comes in the fully coded papers. From src/olympiad/data/blueprint.

const UNKNOWN = 'unknown'; // a paper whose source does not say the stage

const stageKey = (p: BlueprintPaper) => p.stage ?? UNKNOWN;
const stageName = (key: string) => (key === UNKNOWN ? tr('Шат тодорхойгүй', 'Stage not given') : labelOf(STAGES, key as never));
const kindName = (id: string) => {
  const k = BLUEPRINT_KINDS.find(x => x.id === id);
  return k ? tr(k.mn, k.en) : '';
};
const topicName = (id: string) => {
  const t = BLUEPRINT_TOPICS.find(x => x.id === id);
  return t ? tr(t.mn, t.en) : id;
};

const pick = 'flex w-full items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm font-bold text-slate-900 hover:border-amber-400';

// The grade of a paper, and the group it was set for when it is placed by grade: «9-р анги (эх: А бүлэг)», as on the site
const placeName = (p: BlueprintPaper) => categoryName(p.category, p.sourceGroup);

const matches = (p: BlueprintPaper, q: string) => {
  const text = [
    p.note,
    p.year,
    p.sourceGroup ? CATEGORIES.find(c => c.id === p.sourceGroup)?.label ?? '' : '',
    ...p.questions.flatMap(x => {
      const t = blueprintTopic(x.topic);
      return [x.detail, t.mn, t.en];
    })
  ]
    .join(' ')
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(w => text.includes(w));
};

// One filter, folded: its button names the choice, the list gives each choice with its paper count
const Filter: React.FC<{ label: string; value: string; all: string; options: { id: string; label: string; count: number }[]; onSelect: (v: string) => void }> = ({
  label,
  value,
  all,
  options,
  onSelect
}) => {
  const current = options.find(o => o.id === value);
  return (
    <div className="space-y-1">
      <span className="block text-xs font-bold text-slate-600">{label}</span>
      <Dropdown<string>
        full
        ariaLabel={label}
        buttonClass={pick}
        value={value}
        onSelect={onSelect}
        button={<span className="min-w-0 flex-1 truncate">{current ? current.label : all}</span>}
        options={[
          { id: '', label: all, note: `${options.reduce((n, o) => n + o.count, 0)} ${tr('багц', 'papers')}` },
          ...options.map(o => ({ id: o.id, label: o.label, note: `${o.count} ${tr('багц', 'papers')}`, dim: o.count === 0 }))
        ]}
      />
    </div>
  );
};

const PaperFold: React.FC<{ p: BlueprintPaper; open: boolean }> = ({ p, open }) => {
  const marks = paperMarks(p);
  const summary = [
    kindName(p.kind),
    p.minutes ? `${p.minutes} ${tr('минут', 'min')}` : '',
    marks !== null ? `${marks} ${tr('оноо', 'marks')}` : '',
    `${p.questions.length} ${tr('бодлого', p.questions.length === 1 ? 'problem' : 'problems')}`
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Fold
      defaultOpen={open}
      tone={p.full ? 'plain' : 'violet'}
      title={`${p.year} · ${stageName(stageKey(p))} · ${placeName(p)}`}
      summary={summary}
    >
      <p className="text-xs text-slate-600">{summary}</p>
      {p.sourceGroup && (
        <p className="text-xs text-slate-700">
          {tr(
            `Эх баримтад «${CATEGORIES.find(c => c.id === p.sourceGroup)?.label}»-ийн даалгавар. Блюпринтэд ${labelOf(CATEGORIES, p.category)}д оруулсан.`,
            `Set for ${labelOf(CATEGORIES, p.sourceGroup)} in the source; the blueprint places it with ${labelOf(CATEGORIES, p.category)}.`
          )}
        </p>
      )}
      {!p.full && (
        <p className="text-xs text-violet-800">
          {tr(
            'Бүрэн кодлогдоогүй багц: сэдвийн давтамжид тоологдохгүй.',
            'Not every question is coded: this paper does not count in the topic frequency.'
          )}
        </p>
      )}
      {p.note && <p className="text-sm text-slate-700">{p.note}</p>}
      {p.questions.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-1.5 pr-3">№</th>
                <th className="py-1.5 pr-3">{tr('Үндсэн сэдэв', 'Main topic')}</th>
                <th className="py-1.5 pr-3">{tr('Агуулга ба чадвар', 'Content and skills')}</th>
                <th className="py-1.5 pr-3 text-right">{tr('Оноо', 'Marks')}</th>
                {marks !== null && (
                  <th className="py-1.5 text-right" title={tr('Бодлогын оноо ÷ багцын нийт оноо', "The question's marks ÷ the paper's marks")}>
                    {tr('Жин', 'Weight')}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {p.questions.map(q => {
                const t = blueprintTopic(q.topic);
                return (
                  <tr key={q.n} className="border-b border-slate-100 align-top last:border-0">
                    <td className="py-1.5 pr-3 font-bold text-slate-900">{q.n}</td>
                    <td className="py-1.5 pr-3">
                      <a href={href('topics', { topic: t.site[0], category: p.category })} className="font-semibold text-amber-800 underline">
                        {tr(t.mn, t.en)}
                      </a>
                    </td>
                    <td className="py-1.5 pr-3 text-slate-700">{q.detail}</td>
                    <td className="py-1.5 pr-3 text-right font-semibold text-slate-900">{q.marks ?? '—'}</td>
                    {marks !== null && <td className="py-1.5 text-right font-semibold text-amber-900">{weightOf(q.marks ?? 0, marks)}%</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {getLang() === 'en' && <p className="text-xs text-slate-500">The content of each problem is given in Mongolian, as the blueprint has it.</p>}
    </Fold>
  );
};

export const BlueprintView: React.FC<{ route: Route }> = ({ route }) => {
  const category = route.params.get('c') ?? '';
  const stage = route.params.get('s') ?? '';
  const year = route.params.get('y') ?? '';
  const kind = route.params.get('k') ?? '';
  const [query, setQuery] = useState(route.params.get('q') ?? '');
  const q = query.trim();
  // A link to another search opens on this screen without drawing it afresh: the box takes the address's word then
  const routeQ = route.params.get('q') ?? '';
  useEffect(() => {
    if (routeQ !== q) setQuery(routeQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeQ]);
  const set = (change: Record<string, string>) =>
    replaceParams('blueprint', { c: category, s: stage, y: year, k: kind, q: q || undefined, ...change });

  // A paper fits the filters, all of them or all but one (each filter lists the choices the other filters leave)
  const fits = (p: BlueprintPaper, skip?: 'c' | 's' | 'y' | 'k') =>
    (skip === 'c' || !category || p.category === category) &&
    (skip === 's' || !stage || stageKey(p) === stage) &&
    (skip === 'y' || !year || p.year === year) &&
    (skip === 'k' || !kind || p.kind === kind);
  const by = (skip: 'c' | 's' | 'y' | 'k') => BLUEPRINT_PAPERS.filter(p => fits(p, skip));
  const papers = useMemo(
    () =>
      BLUEPRINT_PAPERS.filter(p => fits(p) && (!q || matches(p, q))).sort(
        (a, b) => b.year.localeCompare(a.year) || stageKey(a).localeCompare(stageKey(b))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [category, stage, year, kind, q]
  );
  const [order, setOrder] = useState<'papers' | 'weight'>('papers');
  const counted = topicFrequency(papers);
  const freq = {
    ...counted,
    topics: order === 'weight' ? [...counted.topics].sort((a, b) => b.marks - a.marks || b.papers - a.papers) : counted.topics
  };
  const fullQuestions = papers.filter(p => p.full).reduce((n, p) => n + p.questions.length, 0);

  const categoryOptions = CATEGORIES.filter(c => BLUEPRINT_PAPERS.some(p => p.category === c.id)).map(c => ({
    id: c.id,
    label: nameOf(c),
    count: by('c').filter(p => p.category === c.id).length
  }));
  const stageKeys = [...STAGES.map(s => s.id as string), UNKNOWN].filter(k => BLUEPRINT_PAPERS.some(p => stageKey(p) === k));
  const stageOptions = stageKeys.map(k => ({ id: k, label: stageName(k), count: by('s').filter(p => stageKey(p) === k).length }));
  const yearOptions = [...new Set(BLUEPRINT_PAPERS.map(p => p.year))]
    .sort((a, b) => b.localeCompare(a))
    .map(y => ({ id: y, label: y, count: by('y').filter(p => p.year === y).length }));
  const kindOptions = BLUEPRINT_KINDS.map(k => ({ id: k.id, label: tr(k.mn, k.en), count: by('k').filter(p => p.kind === k.id).length }));

  const top = freq.topics[0];

  return (
    <div className="space-y-5">
      <header>
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
          <BarChart3 className="h-4 w-4" aria-hidden="true" /> <T mn="Лавлах" en="Look up" />
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"><T mn="Олимпиадын блюпринт" en="Olympiad blueprint" block /></h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          <T
            block
            mn="Өмнөх олимпиадын багц бүрийн бодлогыг үндсэн сэдэв, оноо, агуулгаар нь задалсан. Аль сэдэв хэр олон ордгийг харж, бэлтгэлээ төлөвлөнө."
            en="Every past olympiad paper broken down question by question: main topic, marks and what it asks. See which topics come most often and plan your preparation."
          />
        </p>
      </header>

      <Panel className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Filter label={tr('Анги, ангилал', 'Grade or category')} all={tr('Бүх ангилал', 'Every category')} value={category} options={categoryOptions} onSelect={v => set({ c: v })} />
          <Filter label={tr('Шат', 'Stage')} all={tr('Бүх шат', 'Every stage')} value={stage} options={stageOptions} onSelect={v => set({ s: v })} />
          <Filter label={tr('Он', 'Year')} all={tr('Бүх он', 'Every year')} value={year} options={yearOptions} onSelect={v => set({ y: v })} />
          <Filter label={tr('Материалын төрөл', 'Kind of paper')} all={tr('Бүх төрөл', 'Every kind')} value={kind} options={kindOptions} onSelect={v => set({ k: v })} />
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 focus-within:border-amber-400">
          <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              replaceParams('blueprint', { c: category, s: stage, y: year, k: kind, q: e.target.value.trim() || undefined });
            }}
            placeholder={tr('Сэдэв, бодлого хайх: титрлэлт, Kc, ЦСР…', 'Search topics and problems: titration, Kc, NMR…')}
            aria-label={tr('Сэдэв, бодлого хайх', 'Search topics and problems')}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          <Chip tone="border-amber-200 bg-amber-50 text-amber-900">{freq.full} {tr('бүтэн онолын багц', 'fully coded papers')}</Chip>
          <Chip>{papers.length - freq.full} {tr('тойм ба сорил', 'overviews and practicals')}</Chip>
          <Chip>{fullQuestions} {tr('бүтэн багцын бодлого', 'problems in full papers')}</Chip>
          {freq.marks > 0 && <Chip>{freq.marks} {tr('нийт оноо (жингийн 100%)', 'marks in all (100% of the weight)')}</Chip>}
        </div>
      </Panel>

      {/* The topic frequency: open at first, as the page's main answer; it folds away like every section */}
      <Fold
        defaultOpen
        tone="amber"
        title={<T mn="Үндсэн сэдвийн давтамж" en="How often each main topic comes" />}
        summary={
          top
            ? `${order === 'weight' ? tr('Хамгийн их жин', 'Most weight') : tr('Хамгийн их', 'Most often')}: ${topicName(top.topic)} · ${top.papers}/${freq.full} · ${tr('жин', 'weight')} ${weightOf(top.marks, freq.marks)}%`
            : tr('Энэ сонголтод бүтэн багц алга', 'No fully coded paper in this choice')
        }
      >
        <p className="text-xs text-slate-600">
          {tr(
            `Зөвхөн сонгосон шүүлтэд багтсан, бүрэн кодлосон онолын багцуудыг тооцно. Давтамж: сэдэв орсон багцын тоо, нэг багцад нэг удаа. Оноо нь тэр сэдвийн бодлогуудын нийлбэр. Үнэлгээний жин = сэдвийн оноо ÷ бүх бодлогын нийт оноо (${freq.marks} оноо).`,
            `Only the fully coded theory papers in this choice count. Frequency: the papers the topic comes in, once per paper. The marks add up the questions on that topic. Assessment weight = the topic's marks ÷ the marks of every question (${freq.marks} marks).`
          )}
        </p>
        {freq.topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label={tr('Эрэмбэлэх', 'Order by')}>
            <span className="font-bold text-slate-600">{tr('Эрэмбэлэх', 'Order by')}:</span>
            {(
              [
                ['papers', tr('Давтамжаар', 'Frequency')],
                ['weight', tr('Үнэлгээний жингээр', 'Assessment weight')]
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={order === id}
                onClick={() => setOrder(id)}
                className={`rounded-full border px-2.5 py-1 font-semibold ${order === id ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {freq.topics.length === 0 ? (
          <p className="text-sm text-slate-600">{tr('Энэ сонголтод давтамж тооцох бүрэн багц алга. Шүүлтээ өргөсгөнө үү.', 'No fully coded paper to count in this choice. Widen the filters.')}</p>
        ) : (
          <ul className="space-y-2">
            {freq.topics.map(f => {
              const t = blueprintTopic(f.topic);
              const weight = weightOf(f.marks, freq.marks);
              // The bar shows the measure the list is ordered by
              const share = order === 'weight' ? weight : freq.full ? Math.round((f.papers / freq.full) * 100) : 0;
              return (
                <li key={f.topic} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[14rem_minmax(0,1fr)_auto]">
                  <a href={href('topics', { topic: t.site[0], category: category || undefined })} className="truncate text-sm font-semibold text-amber-900 underline">
                    {tr(t.mn, t.en)}
                  </a>
                  <span className="col-span-2 row-start-2 h-2.5 overflow-hidden rounded-full bg-amber-100 sm:col-span-1 sm:row-start-auto" aria-hidden="true">
                    <span className="block h-full rounded-full bg-amber-500" style={{ width: `${share}%` }} />
                  </span>
                  <span className="whitespace-nowrap text-right text-xs font-bold text-slate-800">
                    {f.papers}/{freq.full} · {f.marks} {tr('оноо', 'marks')} ·{' '}
                    <span className="text-amber-900" title={tr('Үнэлгээний жин', 'Assessment weight')}>
                      {weight}%
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Fold>

      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="text-lg font-bold text-slate-900">
            <T mn="Багц бүрийн блюпринт" en="Each paper's blueprint" /> <span className="text-sm font-semibold text-slate-500">({papers.length})</span>
          </h2>
          <a href={href('past', { category: category || undefined, stage: stage && stage !== UNKNOWN ? stage : undefined })} className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 underline">
            {tr('Өмнөх олимпиадын бодлогууд', 'Past olympiad problems')} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
        {papers.length === 0 ? (
          <p className="text-sm text-slate-600">{tr('Сонгосон шүүлтэд тохирох багц алга.', 'No paper matches the filters.')}</p>
        ) : (
          <div className="space-y-2">
            {papers.map(p => (
              <PaperFold key={`${p.id}-${q ? 'q' : ''}`} p={p} open={!!q && papers.length <= 2} />
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500">
        {tr(
          `Эх архивын ${BLUEPRINT_ARCHIVE_FILES} файлыг он, шат, ангиллаар тулгаж кодолсон. Файлын нэр, жагсаалт сайтад гарахгүй.`,
          `Coded from the ${BLUEPRINT_ARCHIVE_FILES} files of the source archive, matched by year, stage and category. File names are not shown on the site.`
        )}
      </p>
    </div>
  );
};
