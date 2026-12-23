import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  CATEGORIES, CHOOSABLE_CATEGORIES,
  CATEGORY_OF,
  LEVELS,
  PROBLEM_TYPES,
  SKILLS,
  STAGES,
  STAGE_OF,
  TOPICS,
  labelOf,
  nameOf,
  type CategoryId,
  type StageId,
  type TopicId
} from '../taxonomy';
import { readAllProgress, readFilters, readProfile, saveFilters, saveProfile, useStored, type Filters } from '../progress';
import { FEW_PACKETS, filterProblems, filtersToWiden, lessonFor, openProblems, topicFrequencies, yearsOf } from '../bank';
import { href, replaceParams, type Route } from '../router';
import { T, getLang, tr } from '../i18n';
import { Chip, Empty, FilterSelect, Fold, Panel, ProblemCard, SelfStatusChip } from '../ui';

const KEYS: (keyof Filters)[] = ['q', 'topic', 'type', 'category', 'stage', 'year', 'level', 'skill', 'lang'];

const keyLabel = (key: keyof Filters): string =>
  ({
    q: tr('Хайлт', 'Search'),
    topic: tr('Сэдэв', 'Topic'),
    type: tr('Бодлогын төрөл', 'Kind of problem'),
    category: tr('Анги, ангилал', 'Grade or category'),
    stage: tr('Шат', 'Stage'),
    year: tr('Он', 'Year'),
    level: tr('Түвшин', 'Level'),
    skill: tr('Тооцооны чадвар', 'Calculation skill'),
    lang: tr('Бодлогын хэл', 'Language of the problem')
  })[key];

const LANG_OPTIONS = [
  { id: 'mn', label: 'Монгол', en: 'Mongolian' },
  { id: 'en', label: 'Англи', en: 'English' }
];

const valueLabel = (key: keyof Filters, value: string): string => {
  switch (key) {
    case 'topic':
      return labelOf(TOPICS, value as TopicId);
    case 'type':
      return labelOf(PROBLEM_TYPES, value as never);
    case 'category':
      return labelOf(CATEGORIES, value as CategoryId);
    case 'stage':
      return labelOf(STAGES, value as StageId);
    case 'level':
      return labelOf(LEVELS, value as never);
    case 'skill':
      return labelOf(SKILLS, value as never);
    case 'lang':
      return labelOf(LANG_OPTIONS, value);
    default:
      return value;
  }
};

const fromRoute = (route: Route): Filters => {
  const f: Filters = {};
  KEYS.forEach(k => {
    const v = route.params.get(k);
    if (v) f[k] = v;
  });
  return f;
};

// Problems shown at once; «Дахиад харуулах» shows the next ones
const PAGE = 24;

// Сэдэв ба бодлого: search and filters over every problem a student can open (the teacher's checked ones first, then the
// ones cut from the archive's text, marked «Багш нягтлаагүй»), the topics with their lessons, how often each topic came up
// in the checked packets of the chosen grade and stage, and the student's own topics to review
export const TopicsView: React.FC<{ route: Route }> = ({ route }) => {
  const filters = fromRoute(route);
  const profile = useStored(readProfile);
  const progress = useStored(readAllProgress);
  const open = useMemo(() => openProblems(), []);
  const [shown, setShown] = useState(PAGE);

  // A visit with no filters in the address takes the last filters, or else the grade and stage chosen on the home page.
  // A link from Calculations carries the saved grade and stage itself when it has problems for them; without them it is
  // marked from=calc, and the page asks for the grade and stage.
  useEffect(() => {
    const now = fromRoute(route);
    if (KEYS.some(k => now[k])) return;
    const saved = readFilters();
    const next: Filters | null = KEYS.some(k => saved[k]) ? saved : profile.category || profile.stage ? { category: profile.category, stage: profile.stage } : null;
    if (next) replaceParams('topics', next as Record<string, string | undefined>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fromCalc = route.params.get('from') === 'calc' && !!filters.skill && (!filters.category || !filters.stage);
  const set = (change: Filters, keepFrom = false) => {
    const next = { ...filters, ...change };
    KEYS.forEach(k => {
      if (!next[k]) delete next[k];
    });
    saveFilters(next);
    setShown(PAGE);
    replaceParams('topics', { ...next, from: keepFrom ? 'calc' : undefined } as Record<string, string | undefined>);
  };

  const found = filterProblems(open, filters);
  const readyFound = found.filter(p => p.status === 'ready').length;
  const widen = found.length === 0 ? filtersToWiden(open, filters) : [];
  const optionCount = (key: keyof Filters, value: string) => filterProblems(open, { ...filters, [key]: value }).length;
  const anyFilter = KEYS.some(k => filters[k]);

  // The grade and stage the frequencies are counted for: the filters, or the home page's choice
  const freqCategory = (filters.category || profile.category) as CategoryId | undefined;
  const freqStage = (filters.stage || profile.stage) as StageId | undefined;
  const freq = freqCategory && freqStage ? topicFrequencies(freqCategory, freqStage) : null;
  const freqWho = freqCategory && freqStage
    ? getLang() === 'en'
      ? `${labelOf(CATEGORIES, freqCategory)}, ${labelOf(STAGES, freqStage)} stage`
      : `${CATEGORY_OF[freqCategory]} ${STAGE_OF[freqStage]}`
    : '';

  // Миний давтах сэдэв: the topics of the problems marked «Дахин бодох» or «Санамжтай бодсон», or with mistakes marked
  const mine = useMemo(() => {
    const rows = new Map<TopicId, number>();
    Object.entries(progress).forEach(([id, pr]) => {
      const p = open.find(x => x.id === id);
      if (!p) return;
      if (pr.status === 'redo' || pr.status === 'with-hints' || pr.errors.length) rows.set(p.topic, (rows.get(p.topic) ?? 0) + 1);
    });
    return [...rows.entries()].sort((a, b) => b[1] - a[1]);
  }, [progress, open]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900"><T mn="Сэдэв ба бодлого" en="Topics and problems" /></h1>
        <p className="mt-1 text-sm text-slate-700">
          <T
            block
            mn="Багш баталсан бодлого эхэнд, дараа нь архиваас автоматаар уншсан бодлого «Багш нягтлаагүй» тэмдэгтэй. Сайтын бодлого «Нэмэлт дадлага» гэсэн тэмдэгтэй."
            en="Problems checked by the teacher come first, then the problems read automatically from the archive, marked «Not yet checked». Problems written for the site are marked «Extra practice»."
          />
        </p>
      </header>

      {fromCalc && (
        <Panel className="border-amber-300 bg-amber-50/70">
          <p className="text-sm font-semibold text-amber-900">
            {tr(
              `Тооцооны хуудаснаас ирлээ: «${labelOf(SKILLS, filters.skill as never)}». Анги, шатаа сонговол тохирох олимпиадын бодлого шүүгдэж, сонголт тань хадгалагдана.`,
              `You came from the Calculations page: «${labelOf(SKILLS, filters.skill as never)}». Choose your grade and stage to filter the olympiad problems; your choice is kept.`
            )}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <FilterSelect
              label={keyLabel('category')}
              value={filters.category ?? ''}
              onChange={v => {
                saveProfile({ ...profile, category: (v || undefined) as CategoryId | undefined });
                set({ category: v }, true);
              }}
              options={CHOOSABLE_CATEGORIES.map(c => ({ id: c.id, label: nameOf(c), count: optionCount('category', c.id) }))}
            />
            <FilterSelect
              label={keyLabel('stage')}
              value={filters.stage ?? ''}
              onChange={v => {
                saveProfile({ ...profile, stage: (v || undefined) as StageId | undefined });
                set({ stage: v }, true);
              }}
              options={STAGES.map(s => ({ id: s.id, label: nameOf(s), count: optionCount('stage', s.id) }))}
            />
          </div>
        </Panel>
      )}

      <Panel>
        <label className="relative block">
          <span className="sr-only">{tr('Бодлогоос хайх', 'Search the problems')}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={filters.q ?? ''}
            onChange={e => set({ q: e.target.value })}
            placeholder={tr('Бодлогын нөхцөл, бодисоор хайх (жишээ нь NO₂, нягт)', 'Search the problem text or a substance (for example NO₂)')}
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <FilterSelect label={keyLabel('topic')} value={filters.topic ?? ''} onChange={v => set({ topic: v })} options={TOPICS.map(t => ({ id: t.id, label: nameOf(t), count: optionCount('topic', t.id) }))} />
          <FilterSelect label={keyLabel('type')} value={filters.type ?? ''} onChange={v => set({ type: v })} options={PROBLEM_TYPES.map(t => ({ id: t.id, label: nameOf(t), count: optionCount('type', t.id) }))} />
          <FilterSelect label={keyLabel('category')} value={filters.category ?? ''} onChange={v => set({ category: v })} options={CHOOSABLE_CATEGORIES.map(c => ({ id: c.id, label: nameOf(c), count: optionCount('category', c.id) }))} />
          <FilterSelect label={keyLabel('stage')} value={filters.stage ?? ''} onChange={v => set({ stage: v })} options={STAGES.map(s => ({ id: s.id, label: nameOf(s), count: optionCount('stage', s.id) }))} />
          <FilterSelect label={keyLabel('year')} value={filters.year ?? ''} onChange={v => set({ year: v })} options={yearsOf(open).map(y => ({ id: String(y), label: String(y), count: optionCount('year', String(y)) }))} />
          <FilterSelect label={keyLabel('level')} value={filters.level ?? ''} onChange={v => set({ level: v })} options={LEVELS.map(l => ({ id: l.id, label: nameOf(l), count: optionCount('level', l.id) }))} />
          <FilterSelect label={keyLabel('skill')} value={filters.skill ?? ''} onChange={v => set({ skill: v })} options={SKILLS.map(s => ({ id: s.id, label: nameOf(s), count: optionCount('skill', s.id) }))} />
          <FilterSelect label={keyLabel('lang')} value={filters.lang ?? ''} onChange={v => set({ lang: v })} options={LANG_OPTIONS.map(l => ({ id: l.id, label: nameOf(l), count: optionCount('lang', l.id) }))} />
          {anyFilter && (
            <button
              type="button"
              onClick={() => {
                saveFilters({});
                setShown(PAGE);
                replaceParams('topics', {});
              }}
              className="col-span-2 flex items-center justify-center gap-1.5 self-end rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400 md:col-span-1"
            >
              <X className="h-4 w-4" aria-hidden="true" /> {tr('Шүүлтүүр цэвэрлэх', 'Clear the filters')}
            </button>
          )}
        </div>
      </Panel>

      <section aria-label={tr('Олдсон бодлого', 'Problems found')} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          {tr('Бодлого', 'Problems')}: {found.length}
          {found.length > 0 && <span className="ml-2 text-xs font-semibold text-slate-600">{tr(`багш баталсан ${readyFound}`, `${readyFound} checked by the teacher`)}</span>}
        </h2>
        {found.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {found.slice(0, shown).map(p => (
                <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />
              ))}
            </div>
            {found.length > shown && (
              <button
                type="button"
                onClick={() => setShown(n => n + PAGE)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400"
              >
                {tr(`Дахиад ${Math.min(PAGE, found.length - shown)} бодлого харуулах (${found.length - shown} үлдсэн)`, `Show ${Math.min(PAGE, found.length - shown)} more (${found.length - shown} left)`)}
              </button>
            )}
          </>
        ) : (
          <Empty>
            <p className="font-semibold">{tr('Энэ шүүлтүүрт тохирох бодлого олдсонгүй.', 'No problem matches these filters.')}</p>
            {widen.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {widen.map(w => (
                  <li key={w.key}>
                    <button type="button" onClick={() => set({ [w.key]: undefined })} className="text-left font-semibold text-amber-800 underline">
                      {tr(`«${keyLabel(w.key)}: ${valueLabel(w.key, filters[w.key] ?? '')}»-г арилгавал ${w.found} бодлого гарна`, `Remove «${keyLabel(w.key)}: ${valueLabel(w.key, filters[w.key] ?? '')}» to see ${w.found} problems`)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1">{tr('Энэ сонголтоор бодлого одоогоор алга: архивын скан, зургийг багш уншиж ээлжлэн нэмнэ.', 'No problems for this choice yet: the teacher adds the scans and pictures of the archive in turn.')}</p>
            )}
          </Empty>
        )}
      </section>

      <section aria-label={tr('Сэдвүүд', 'Topics')} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">{tr('Сэдвүүд', 'Topics')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {TOPICS.map(t => {
            const n = filterProblems(open, { topic: t.id }).length;
            const lesson = lessonFor(t.id);
            return (
              <a key={t.id} href={href(`topic/${t.id}`)} className={`rounded-xl border px-3 py-2.5 text-sm font-semibold hover:border-amber-400 ${n ? 'border-slate-200 bg-white text-slate-900' : 'border-dashed border-slate-200 bg-white/60 text-slate-500'}`}>
                {nameOf(t)}
                <span className="block text-[11px] font-normal">
                  {n} {tr('бодлого', 'problems')}
                  {lesson ? ` · ${tr('хичээлтэй', 'with a lesson')}` : ''}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">{tr('Архивт давтагдсан сэдэв', 'Topics that recur in the archive')}</h2>
        {!freq ? (
          <p className="mt-1 text-sm text-slate-700">
            {tr(
              'Анги, ангилал ба шатаа сонговол тухайн шатны шалгасан багцад сэдэв бүр хэдэн удаа орсныг харуулна.',
              'Choose a grade and a stage to see how often each topic came up in the checked papers of that stage.'
            )}
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-700">
              {tr(
                `${freqWho} шалгасан ${freq.total} багц. Багц бүрт сэдэв нэг л удаа тоологдоно; давхардсан хувилбар, сайтын дадлага, шалгаагүй багц тоонд орохгүй. Архивт байхгүй оныг «сэдэв ороогүй» гэж тооцохгүй.`,
                `${freq.total} checked papers for ${freqWho}. A topic counts once per paper; copies, site practice and papers not yet checked are left out. A year missing from the archive is not counted as a year without the topic.`
              )}
            </p>
            {freq.total > 0 && freq.total < FEW_PACKETS && <Chip tone="mt-2 border-rose-300 bg-rose-50 text-rose-800">{tr('Мэдээлэл цөөн', 'Few data')}</Chip>}
            {freq.rows.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">{tr('Энэ анги, шатны шалгасан багц одоогоор алга.', 'No checked paper for this grade and stage yet.')}</p>
            ) : (
              <div className="mt-3 space-y-2">
                {freq.rows.map(r => (
                  <Fold
                    key={r.topic}
                    title={tr(
                      `${labelOf(TOPICS, r.topic)} — ${freqWho} шалгасан ${freq.total} багцын ${r.packets.length}-т орсон`,
                      `${labelOf(TOPICS, r.topic)} — in ${r.packets.length} of ${freq.total} checked papers`
                    )}
                    summary={tr('Аль багц, аль бодлогод орсныг харах', 'See which papers and problems')}
                  >
                    <ul className="space-y-1.5">
                      {r.problemNumbers.map(x => (
                        <li key={x.packet.id}>
                          <span className="font-semibold">{x.packet.year}</span> · {x.packet.title} · {tr('бодлого', 'problems')}:{' '}
                          {x.numbers.map((n, i) => {
                            const p = open.find(q => q.id === n.id);
                            return (
                              <span key={n.id}>
                                {i > 0 && ', '}
                                {p ? (
                                  <a href={href(`problem/${encodeURIComponent(n.id)}`)} className="font-semibold text-amber-800 underline">{n.number}</a>
                                ) : (
                                  <span title={tr('Багш нягтлах шатанд', 'Awaiting the teacher')}>{n.number} ({tr('нягтлах', 'to check')})</span>
                                )}
                              </span>
                            );
                          })}
                        </li>
                      ))}
                    </ul>
                  </Fold>
                ))}
              </div>
            )}
          </>
        )}
      </Panel>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">{tr('Миний давтах сэдэв', 'My topics to review')}</h2>
        <p className="mt-1 text-sm text-slate-700">
          {tr(
            'Таны «Дахин бодох», «Санамжтай бодсон» гэж тэмдэглэсэн, эсвэл алдаа тэмдэглэсэн бодлогын сэдэв. Архивын давтамжаас тусдаа.',
            'The topics of the problems you marked «Solve again» or «Solved with hints», or marked a mistake on. Apart from the archive counts.'
          )}
        </p>
        {mine.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">{tr('Одоогоор алга.', 'None yet.')}</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {mine.map(([topic, n]) => (
              <a key={topic} href={href(`topic/${topic}`)} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-900 hover:border-rose-400">
                {labelOf(TOPICS, topic)} · {n}
              </a>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
