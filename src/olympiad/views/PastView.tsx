import React from 'react';
import { CATEGORIES, CHOOSABLE_CATEGORIES, STAGES, labelOf, nameOf, placeCategory, type CategoryId, type StageId } from '../taxonomy';
import { PACKETS, IMPORT_SUMMARY } from '../data/catalogue';
import { ARCHIVE_SUMMARY } from '../data/archive';
import type { ExamPacket } from '../types';
import { packetProblems, sortedPackets } from '../bank';
import { href, replaceParams, type Route } from '../router';
import { T, tr } from '../i18n';
import { Chem, Chip, Empty, FilterSelect, Fold, Panel } from '../ui';

// The group a paper was set for, after its title, unless the title already names it: « · эх: А бүлэг»
const groupNote = (k: ExamPacket): string => {
  const group = CATEGORIES.find(c => c.id === k.sourceGroup);
  return group && !k.title.includes(group.label) ? ` · ${tr('эх', 'set for')}: ${nameOf(group)}` : '';
};

// Өмнөх олимпиад: the exam packets in the order stage → grade or category → year, each with its source time and points and
// every problem a student can open. The papers cut from the archive's text say so. Packets that are scans or pictures are
// counted, not listed.
export const PastView: React.FC<{ route: Route }> = ({ route }) => {
  const stage = route.params.get('stage') ?? '';
  const category = placeCategory(route.params.get('category') ?? ''); // an old link to a group opens its grade
  const year = route.params.get('year') ?? '';
  const set = (change: Record<string, string>) => replaceParams('past', { stage, category, year, ...change });

  const list = sortedPackets(PACKETS).filter(
    k => (!stage || k.stage === stage) && (!category || k.category === category) && (!year || String(k.year) === year)
  );
  const years = [...new Set(PACKETS.map(k => k.year).filter(Boolean))].sort((a, b) => b - a);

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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900"><T mn="Өмнөх олимпиад" en="Past olympiads" /></h1>
        <p className="mt-1 text-sm text-slate-700">
          <T
            block
            mn="Шат → анги, ангилал → он гэсэн дарааллаар. Багц бүр эх баримтын хугацаа, оноотой."
            en="In the order stage → grade or category → year. Each paper with its own time and points."
          />
        </p>
        {/* The blueprint gives each paper's topics and marks, with the same filters */}
        <a
          href={href('blueprint', { c: category || undefined, s: stage || undefined, y: year || undefined })}
          className="mt-2 inline-flex text-sm font-semibold text-amber-800 underline"
        >
          {tr('Багц бүрийн сэдэв, оноог блюпринтээс харах', "See each paper's topics and marks in the blueprint")}
        </a>
      </header>

      <Panel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FilterSelect label={tr('Шат', 'Stage')} value={stage} onChange={v => set({ stage: v })} options={STAGES.map(s => ({ id: s.id, label: nameOf(s), count: PACKETS.filter(k => k.stage === s.id).length }))} />
          <FilterSelect label={tr('Анги, ангилал', 'Grade or category')} value={category} onChange={v => set({ category: v })} options={CHOOSABLE_CATEGORIES.map(c => ({ id: c.id, label: nameOf(c), count: PACKETS.filter(k => k.category === c.id).length }))} />
          <FilterSelect label={tr('Он', 'Year')} value={year} onChange={v => set({ year: v })} options={years.map(y => ({ id: String(y), label: String(y), count: PACKETS.filter(k => k.year === y).length }))} />
        </div>
      </Panel>

      {groups.length === 0 ? (
        <Empty>
          <p className="font-semibold">{tr('Энэ сонголтоор сайтад оруулсан багц алга.', 'No paper on the site for this choice.')}</p>
          <ul className="mt-2 space-y-1">
            {stage && <li><button type="button" className="font-semibold text-amber-800 underline" onClick={() => set({ stage: '' })}>{tr('«Шат»-ыг арилгах', 'Remove «Stage»')}</button></li>}
            {category && <li><button type="button" className="font-semibold text-amber-800 underline" onClick={() => set({ category: '' })}>{tr('«Анги, ангилал»-ыг арилгах', 'Remove «Grade or category»')}</button></li>}
            {year && <li><button type="button" className="font-semibold text-amber-800 underline" onClick={() => set({ year: '' })}>{tr('«Он»-ыг арилгах', 'Remove «Year»')}</button></li>}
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
              const choice = problems.filter(p => p.imported?.choice).length;
              const count =
                choice === problems.length
                  ? tr(`${choice} сонгох асуулт`, `${choice} multiple-choice questions`)
                  : tr(`${problems.length} бодлого`, `${problems.length} problems`);
              return (
                <Fold
                  key={k.id}
                  title={`${k.year || '—'} · ${k.title}${groupNote(k)}`}
                  summary={[
                    count,
                    ready.length ? tr(`${ready.length} нь багш баталсан`, `${ready.length} checked by the teacher`) : k.imported ? tr('автоматаар уншсан', 'read automatically') : '',
                    k.minutes ? tr(`${k.minutes} минут`, `${k.minutes} minutes`) : '',
                    k.totalPoints ? tr(`${k.totalPoints} оноо`, `${k.totalPoints} points`) : ''
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                >
                  <div className="flex flex-wrap gap-1.5">
                    {k.stageOriginal && <Chip>{tr('Эх нэр', 'Source name')}: «{k.stageOriginal}»</Chip>}
                    {k.note && <Chip tone="border-sky-300 bg-sky-50 text-sky-800">{tr(k.note, "International olympiad's preparatory problems")}</Chip>}
                    <Chip>{tr(`${k.fileIds.length} файл (хувилбарууд нэгтгэсэн)`, `${k.fileIds.length} files (versions merged)`)}</Chip>
                    {k.checked && <Chip tone="border-emerald-300 bg-emerald-50 text-emerald-800">{tr('Ангилал шалгасан', 'Classification checked')}</Chip>}
                    {k.imported && (
                      <Chip tone="border-slate-300 bg-slate-100 text-slate-700" title={tr('Текстийг багш хараахан нягтлаагүй', 'The teacher has not checked the text yet')}>
                        {tr('Текстийг автоматаар уншсан', 'Text read automatically')}
                      </Chip>
                    )}
                  </div>
                  <ol className="space-y-1.5">
                    {problems.map(p => (
                      <li key={p.id} className="text-sm">
                        <span className="font-bold">{p.imported?.number ?? p.sources[0]?.number}. </span>
                        {p.status !== 'registered' ? (
                          <a href={href(`problem/${encodeURIComponent(p.id)}`)} className="font-semibold text-amber-800 underline"><Chem text={p.title} /></a>
                        ) : (
                          <span className="text-slate-600"><Chem text={p.title} /> — {tr('багш нягтлах шатанд', 'awaiting the teacher')}</span>
                        )}
                        {p.sourcePoints !== undefined && <span className="text-xs text-slate-500"> · {p.sourcePoints} {tr('оноо', 'points')}</span>}
                      </li>
                    ))}
                  </ol>
                  {ready.length > 0 && (
                    <a href={href('exam', { packet: k.id })} className="inline-flex rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600">
                      {tr('Шалгалтын горимоор бодох', 'Solve in exam mode')}
                    </a>
                  )}
                </Fold>
              );
            })}
          </section>
        ))
      )}

      <Panel>
        <h2 className="text-base font-bold text-slate-900">{tr('Архивын бусад материал', 'The rest of the archive')}</h2>
        <p className="mt-1 text-sm text-slate-700">
          {tr(
            `Архивт ${IMPORT_SUMMARY.packets} багц бүртгэгдсэн; сайтад ${PACKETS.length} багц орсон. Үлдсэн ${ARCHIVE_SUMMARY.packetsLeft} багц нь текстгүй скан, зураг, хуучин фонттой PDF тул багш уншиж ээлжлэн нэмнэ.`,
            `The archive holds ${IMPORT_SUMMARY.packets} papers; ${PACKETS.length} are on the site. The other ${ARCHIVE_SUMMARY.packetsLeft} are scans without text, pictures or PDFs in an old font: the teacher adds them in turn.`
          )}
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-1 text-sm text-slate-700 sm:grid-cols-2">
          {Object.entries(IMPORT_SUMMARY.byStage).map(([name, n]) => (
            <li key={name}>
              {name}: {n} {tr('файл', 'files')}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
};
