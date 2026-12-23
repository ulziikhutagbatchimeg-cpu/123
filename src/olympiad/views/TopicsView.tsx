import React, { useEffect, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_OF,
  LEVELS,
  PROBLEM_TYPES,
  SKILLS,
  STAGES,
  STAGE_OF,
  TOPICS,
  labelOf,
  type CategoryId,
  type StageId,
  type TopicId
} from '../taxonomy';
import { readAllProgress, readFilters, readProfile, saveFilters, saveProfile, useStored, type Filters } from '../progress';
import { FEW_PACKETS, filterProblems, filtersToWiden, lessonFor, readyProblems, topicFrequencies, yearsOf } from '../bank';
import { href, replaceParams, type Route } from '../router';
import { Chip, Empty, FilterSelect, Fold, Panel, ProblemCard, SelfStatusChip } from '../ui';

const KEYS: (keyof Filters)[] = ['q', 'topic', 'type', 'category', 'stage', 'year', 'level', 'skill'];

const KEY_LABEL: Record<keyof Filters, string> = {
  q: 'Хайлт',
  topic: 'Сэдэв',
  type: 'Бодлогын төрөл',
  category: 'Анги, ангилал',
  stage: 'Шат',
  year: 'Он',
  level: 'Түвшин',
  skill: 'Тооцооны чадвар'
};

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

// Сэдэв ба бодлого: search and filters over the problems ready for practice, the topics with their lessons, how often each
// topic came up in the checked packets of the chosen grade and stage, and the student's own topics to review
export const TopicsView: React.FC<{ route: Route }> = ({ route }) => {
  const filters = fromRoute(route);
  const profile = useStored(readProfile);
  const progress = useStored(readAllProgress);
  const ready = readyProblems();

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
    replaceParams('topics', { ...next, from: keepFrom ? 'calc' : undefined } as Record<string, string | undefined>);
  };

  const found = filterProblems(ready, filters);
  const widen = found.length === 0 ? filtersToWiden(ready, filters) : [];
  const optionCount = (key: keyof Filters, value: string) => filterProblems(ready, { ...filters, [key]: value }).length;
  const anyFilter = KEYS.some(k => filters[k]);

  // The grade and stage the frequencies are counted for: the filters, or the home page's choice
  const freqCategory = (filters.category || profile.category) as CategoryId | undefined;
  const freqStage = (filters.stage || profile.stage) as StageId | undefined;
  const freq = freqCategory && freqStage ? topicFrequencies(freqCategory, freqStage) : null;

  // Миний давтах сэдэв: the topics of the problems marked «Дахин бодох» or «Санамжтай бодсон», or with mistakes marked
  const mine = useMemo(() => {
    const rows = new Map<TopicId, number>();
    Object.entries(progress).forEach(([id, pr]) => {
      const p = ready.find(x => x.id === id);
      if (!p) return;
      if (pr.status === 'redo' || pr.status === 'with-hints' || pr.errors.length) rows.set(p.topic, (rows.get(p.topic) ?? 0) + 1);
    });
    return [...rows.entries()].sort((a, b) => b[1] - a[1]);
  }, [progress, ready]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Сэдэв ба бодлого</h1>
        <p className="mt-1 text-sm text-slate-700">Зөвхөн дасгалд ашиглахад бэлэн бодлого харагдана. Сайтын бодлого «Нэмэлт дадлага» гэсэн тэмдэгтэй.</p>
      </header>

      {fromCalc && (
        <Panel className="border-amber-300 bg-amber-50/70">
          <p className="text-sm font-semibold text-amber-900">
            Тооцооны хуудаснаас ирлээ: «{labelOf(SKILLS, filters.skill as never)}». Анги, шатаа сонговол тохирох олимпиадын бодлого шүүгдэж, сонголт тань хадгалагдана.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <FilterSelect
              label="Анги, ангилал"
              value={filters.category ?? ''}
              onChange={v => {
                saveProfile({ ...profile, category: (v || undefined) as CategoryId | undefined });
                set({ category: v }, true);
              }}
              options={CATEGORIES.map(c => ({ id: c.id, label: c.label, count: optionCount('category', c.id) }))}
            />
            <FilterSelect
              label="Шат"
              value={filters.stage ?? ''}
              onChange={v => {
                saveProfile({ ...profile, stage: (v || undefined) as StageId | undefined });
                set({ stage: v }, true);
              }}
              options={STAGES.map(s => ({ id: s.id, label: s.label, count: optionCount('stage', s.id) }))}
            />
          </div>
        </Panel>
      )}

      <Panel>
        <label className="relative block">
          <span className="sr-only">Бодлогоос хайх</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={filters.q ?? ''}
            onChange={e => set({ q: e.target.value })}
            placeholder="Бодлогын нөхцөл, бодисоор хайх (жишээ нь NO₂, нягт)"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <FilterSelect label="Сэдэв" value={filters.topic ?? ''} onChange={v => set({ topic: v })} options={TOPICS.map(t => ({ id: t.id, label: t.label, count: optionCount('topic', t.id) }))} />
          <FilterSelect label="Бодлогын төрөл" value={filters.type ?? ''} onChange={v => set({ type: v })} options={PROBLEM_TYPES.map(t => ({ id: t.id, label: t.label, count: optionCount('type', t.id) }))} />
          <FilterSelect label="Анги, ангилал" value={filters.category ?? ''} onChange={v => set({ category: v })} options={CATEGORIES.map(c => ({ id: c.id, label: c.label, count: optionCount('category', c.id) }))} />
          <FilterSelect label="Шат" value={filters.stage ?? ''} onChange={v => set({ stage: v })} options={STAGES.map(s => ({ id: s.id, label: s.label, count: optionCount('stage', s.id) }))} />
          <FilterSelect label="Он" value={filters.year ?? ''} onChange={v => set({ year: v })} options={yearsOf(ready).map(y => ({ id: String(y), label: String(y), count: optionCount('year', String(y)) }))} />
          <FilterSelect label="Түвшин" value={filters.level ?? ''} onChange={v => set({ level: v })} options={LEVELS.map(l => ({ id: l.id, label: l.label, count: optionCount('level', l.id) }))} />
          <FilterSelect label="Тооцооны чадвар" value={filters.skill ?? ''} onChange={v => set({ skill: v })} options={SKILLS.map(s => ({ id: s.id, label: s.label, count: optionCount('skill', s.id) }))} />
          {anyFilter && (
            <button type="button" onClick={() => { saveFilters({}); replaceParams('topics', {}); }} className="flex items-center justify-center gap-1.5 self-end rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400">
              <X className="h-4 w-4" aria-hidden="true" /> Шүүлтүүр цэвэрлэх
            </button>
          )}
        </div>
      </Panel>

      <section aria-label="Олдсон бодлого" className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Бодлого: {found.length}</h2>
        {found.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {found.map(p => (
              <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />
            ))}
          </div>
        ) : (
          <Empty>
            <p className="font-semibold">Энэ шүүлтүүрт тохирох бэлэн бодлого олдсонгүй.</p>
            {widen.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {widen.map(w => (
                  <li key={w.key}>
                    <button type="button" onClick={() => set({ [w.key]: undefined })} className="text-left font-semibold text-amber-800 underline">
                      «{KEY_LABEL[w.key]}: {valueLabel(w.key, filters[w.key] ?? '')}»-г арилгавал {w.found} бодлого гарна
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1">Энэ сонголтоор дасгалд бэлэн бодлого одоогоор алга: архивын материалыг багш шалгаж ээлжлэн нэмнэ.</p>
            )}
          </Empty>
        )}
      </section>

      <section aria-label="Сэдвүүд" className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Сэдвүүд</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {TOPICS.map(t => {
            const n = filterProblems(ready, { topic: t.id }).length;
            const lesson = lessonFor(t.id);
            return (
              <a key={t.id} href={href(`topic/${t.id}`)} className={`rounded-xl border px-3 py-2.5 text-sm font-semibold hover:border-amber-400 ${n ? 'border-slate-200 bg-white text-slate-900' : 'border-dashed border-slate-200 bg-white/60 text-slate-500'}`}>
                {t.label}
                <span className="block text-[11px] font-normal">{n} бодлого{lesson ? ' · хичээлтэй' : ''}</span>
              </a>
            );
          })}
        </div>
      </section>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">Архивт давтагдсан сэдэв</h2>
        {!freq ? (
          <p className="mt-1 text-sm text-slate-700">Анги, ангилал ба шатаа сонговол тухайн шатны шалгасан багцад сэдэв бүр хэдэн удаа орсныг харуулна.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-700">
              {CATEGORY_OF[freqCategory!]} {STAGE_OF[freqStage!]} шалгасан {freq.total} багц. Багц бүрт сэдэв нэг л удаа тоологдоно; давхардсан хувилбар, сайтын
              дадлага, шалгаагүй багц тоонд орохгүй. Архивт байхгүй оныг «сэдэв ороогүй» гэж тооцохгүй.
            </p>
            {freq.total > 0 && freq.total < FEW_PACKETS && <Chip tone="mt-2 border-rose-300 bg-rose-50 text-rose-800">Мэдээлэл цөөн</Chip>}
            {freq.rows.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">Энэ анги, шатны шалгасан багц одоогоор алга.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {freq.rows.map(r => (
                  <Fold
                    key={r.topic}
                    title={`${labelOf(TOPICS, r.topic)} — ${CATEGORY_OF[freqCategory!]} ${STAGE_OF[freqStage!]} шалгасан ${freq.total} багцын ${r.packets.length}-т орсон`}
                    summary="Аль багц, аль бодлогод орсныг харах"
                  >
                    <ul className="space-y-1.5">
                      {r.problemNumbers.map(x => (
                        <li key={x.packet.id}>
                          <span className="font-semibold">{x.packet.year}</span> · {x.packet.title} · бодлого:{' '}
                          {x.numbers.map((n, i) => {
                            const p = ready.find(q => q.id === n.id);
                            return (
                              <span key={n.id}>
                                {i > 0 && ', '}
                                {p ? <a href={href(`problem/${encodeURIComponent(n.id)}`)} className="font-semibold text-amber-800 underline">{n.number}</a> : <span title="Багш нягтлах шатанд">{n.number} (нягтлах)</span>}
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
        <h2 className="text-base font-bold text-slate-900">Миний давтах сэдэв</h2>
        <p className="mt-1 text-sm text-slate-700">Таны «Дахин бодох», «Санамжтай бодсон» гэж тэмдэглэсэн, эсвэл алдаа тэмдэглэсэн бодлогын сэдэв. Архивын давтамжаас тусдаа.</p>
        {mine.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">Одоогоор алга.</p>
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
