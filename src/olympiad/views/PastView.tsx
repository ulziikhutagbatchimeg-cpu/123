import React from 'react';
import { CATEGORIES, STAGES, labelOf, type CategoryId, type StageId } from '../taxonomy';
import { PACKETS, IMPORT_SUMMARY } from '../data/catalogue';
import { packetProblems, sortedPackets } from '../bank';
import { href, replaceParams, type Route } from '../router';
import { Chem, Chip, Empty, FilterSelect, Fold, Panel } from '../ui';

// Өмнөх олимпиад: the exam packets in the order stage → grade or category → year, each with its source time and points, the
// problems ready for practice, and a start in the exam mode. Packets still being read in are counted, not listed.
export const PastView: React.FC<{ route: Route }> = ({ route }) => {
  const stage = route.params.get('stage') ?? '';
  const category = route.params.get('category') ?? '';
  const year = route.params.get('year') ?? '';
  const set = (change: Record<string, string>) => replaceParams('past', { stage, category, year, ...change });

  const list = sortedPackets(PACKETS).filter(
    k => (!stage || k.stage === stage) && (!category || k.category === category) && (!year || String(k.year) === year)
  );
  const years = [...new Set(PACKETS.map(k => k.year))].sort((a, b) => b - a);

  // Grouped: stage, then grade or category
  const groups: { stage: StageId; category: CategoryId; items: typeof list }[] = [];
  list.forEach(k => {
    const g = groups.find(x => x.stage === k.stage && x.category === k.category);
    if (g) g.items.push(k);
    else groups.push({ stage: k.stage, category: k.category, items: [k] });
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Өмнөх олимпиад</h1>
        <p className="mt-1 text-sm text-slate-700">Шат → анги, ангилал → он гэсэн дарааллаар. Багц бүр эх баримтын хугацаа, оноотой.</p>
      </header>

      <Panel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FilterSelect label="Шат" value={stage} onChange={v => set({ stage: v })} options={STAGES.map(s => ({ id: s.id, label: s.label, count: PACKETS.filter(k => k.stage === s.id).length }))} />
          <FilterSelect label="Анги, ангилал" value={category} onChange={v => set({ category: v })} options={CATEGORIES.map(c => ({ id: c.id, label: c.label, count: PACKETS.filter(k => k.category === c.id).length }))} />
          <FilterSelect label="Он" value={year} onChange={v => set({ year: v })} options={years.map(y => ({ id: String(y), label: String(y), count: PACKETS.filter(k => k.year === y).length }))} />
        </div>
      </Panel>

      {groups.length === 0 ? (
        <Empty>
          <p className="font-semibold">Энэ сонголтоор сайтад оруулсан багц алга.</p>
          <ul className="mt-2 space-y-1">
            {stage && <li><button type="button" className="font-semibold text-amber-800 underline" onClick={() => set({ stage: '' })}>«Шат»-ыг арилгах</button></li>}
            {category && <li><button type="button" className="font-semibold text-amber-800 underline" onClick={() => set({ category: '' })}>«Анги, ангилал»-ыг арилгах</button></li>}
            {year && <li><button type="button" className="font-semibold text-amber-800 underline" onClick={() => set({ year: '' })}>«Он»-ыг арилгах</button></li>}
          </ul>
        </Empty>
      ) : (
        groups.map(g => (
          <section key={`${g.stage}-${g.category}`} className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              {labelOf(STAGES, g.stage)} · {labelOf(CATEGORIES, g.category)}
            </h2>
            {g.items.map(k => {
              const problems = packetProblems(k);
              const ready = problems.filter(p => p.status === 'ready');
              return (
                <Fold
                  key={k.id}
                  title={`${k.year} · ${k.title}`}
                  summary={`${problems.length} бодлого, ${ready.length} нь дасгалд бэлэн${k.minutes ? ` · ${k.minutes} минут` : ''}${k.totalPoints ? ` · ${k.totalPoints} оноо` : ''}`}
                >
                  <div className="flex flex-wrap gap-1.5">
                    {k.stageOriginal && <Chip>Эх нэр: «{k.stageOriginal}»</Chip>}
                    <Chip>{k.fileIds.length} файл (хувилбарууд нэгтгэсэн)</Chip>
                    {k.checked && <Chip tone="border-emerald-300 bg-emerald-50 text-emerald-800">Ангилал шалгасан</Chip>}
                  </div>
                  <ol className="space-y-1.5">
                    {problems.map(p => (
                      <li key={p.id} className="text-sm">
                        <span className="font-bold">{p.sources[0]?.number}. </span>
                        {p.status === 'ready' ? (
                          <a href={href(`problem/${encodeURIComponent(p.id)}`)} className="font-semibold text-amber-800 underline"><Chem text={p.title} /></a>
                        ) : (
                          <span className="text-slate-600"><Chem text={p.title} /> — багш нягтлах шатанд</span>
                        )}
                        {p.sourcePoints !== undefined && <span className="text-xs text-slate-500"> · {p.sourcePoints} оноо</span>}
                      </li>
                    ))}
                  </ol>
                  {ready.length > 0 && (
                    <a href={href('exam', { packet: k.id })} className="inline-flex rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600">
                      Шалгалтын горимоор бодох
                    </a>
                  )}
                </Fold>
              );
            })}
          </section>
        ))
      )}

      <Panel>
        <h2 className="text-base font-bold text-slate-900">Архивын бусад материал</h2>
        <p className="mt-1 text-sm text-slate-700">
          Архивт {IMPORT_SUMMARY.packets} багц бүртгэгдсэн; сайтад оруулсан нь {PACKETS.length}. Үлдсэнийг багш уншиж, шалгаж ээлжлэн нэмнэ
          (текстгүй скан, зураг {IMPORT_SUMMARY.packetsToRead} багц).
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-1 text-sm text-slate-700 sm:grid-cols-2">
          {Object.entries(IMPORT_SUMMARY.byStage).map(([name, n]) => (
            <li key={name}>{name}: {n} файл</li>
          ))}
        </ul>
      </Panel>
    </div>
  );
};
