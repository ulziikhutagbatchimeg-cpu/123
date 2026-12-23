import React from 'react';
import { CATEGORIES, ERROR_TAGS, SELF_STATUSES, STAGES, TOPICS, labelOf, type ErrorTag, type TopicId } from '../taxonomy';
import { readAllProgress, readLast, readProfile, useStored, write } from '../progress';
import { nextFor, problemById, readyProblems } from '../bank';
import { href } from '../router';
import type { Problem } from '../types';
import { Chem, Empty, Panel, ProblemCard, SelfStatusChip, openBase } from '../ui';

// Миний бэлтгэл: what the student marked on each problem, the problems to come back to with the solution closed, the
// mistakes by kind with the exercise that follows each, and the topics to review. Kept in this browser only.
export const PrepView: React.FC = () => {
  const progress = useStored(readAllProgress);
  const profile = useStored(readProfile);
  const last = useStored(readLast);
  const ready = readyProblems();
  const entries = Object.entries(progress)
    .map(([id, pr]) => ({ p: problemById(id), pr }))
    .filter((x): x is { p: Problem; pr: (typeof progress)[string] } => !!x.p && x.p.status === 'ready')
    .sort((a, b) => b.pr.updatedAt - a.pr.updatedAt);

  const due = entries.filter(x => x.pr.reviewDue || x.pr.status === 'redo');
  const byStatus = SELF_STATUSES.map(s => ({ ...s, items: entries.filter(x => x.pr.status === s.id) }));
  const started = entries.filter(x => !x.pr.status);

  // Mistakes by kind: how many problems, and the next exercise from the latest of them
  const errors = ERROR_TAGS.map(t => {
    const items = entries.filter(x => x.pr.errors.includes(t.id as ErrorTag));
    return { ...t, items, from: items[0]?.p };
  }).filter(x => x.items.length > 0);

  const topics = new Map<TopicId, number>();
  entries.forEach(x => {
    if (x.pr.status === 'redo' || x.pr.status === 'with-hints' || x.pr.errors.length) topics.set(x.p.topic, (topics.get(x.p.topic) ?? 0) + 1);
  });
  const lastProblem = last ? problemById(last) : undefined;

  const clearAll = () => {
    if (window.confirm('Энэ хөтөч дэх олимпиадын бүх ахиц (тэмдэглэл, бичсэн хариу) устах уу? Буцаах боломжгүй.')) write('olymp_progress_v1', {});
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Миний бэлтгэл</h1>
        <p className="mt-1 text-sm text-slate-700">
          {profile.category || profile.stage
            ? `Сонголт: ${[labelOf(CATEGORIES, profile.category), labelOf(STAGES, profile.stage)].filter(Boolean).join(' · ')}. `
            : 'Анги, шат сонгоогүй. '}
          <a href={href('')} className="font-semibold text-amber-800 underline">Өөрчлөх</a>
        </p>
        <p className="mt-1 text-xs text-slate-600">Ахиц зөвхөн энэ төхөөрөмжийн энэ хөтөчид хадгалагдана; өөр төхөөрөмжид харагдахгүй. Бүртгэлтэй синк одоогоор байхгүй.</p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {byStatus.map(s => (
          <div key={s.id} className={`rounded-2xl border p-3 ${s.tone}`}>
            <p className="text-2xl font-extrabold">{s.items.length}</p>
            <p className="text-xs font-bold">{s.label}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="text-2xl font-extrabold text-slate-900">{ready.length - entries.filter(x => x.pr.status).length}</p>
          <p className="text-xs font-bold text-slate-700">Тэмдэглээгүй бэлэн бодлого</p>
        </div>
      </div>

      {lastProblem && (
        <a href={href(`problem/${encodeURIComponent(lastProblem.id)}`)} className="block rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 hover:border-amber-400">
          Сүүлд нээсэн: <span className="font-semibold"><Chem text={lastProblem.title} /></span>
        </a>
      )}

      <Panel className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Дахин бодох</h2>
        <p className="text-sm text-slate-700">«Санамжтай бодсон», «Дахин бодох» гэж тэмдэглэсэн бодлого. Нээгээд «Дахин бодож эхлэх»-ийг дарвал санамж, бодолт хаагдана.</p>
        {due.length === 0 ? (
          <p className="text-sm text-slate-600">Одоогоор алга.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {due.map(x => <ProblemCard key={x.p.id} problem={x.p} hideMethod note={<SelfStatusChip status={x.pr.status} />} />)}
          </div>
        )}
      </Panel>

      <Panel className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Алдааны төрөл ба дараагийн дасгал</h2>
        {errors.length === 0 ? (
          <p className="text-sm text-slate-600">Тэмдэглэсэн алдаа алга. Бодлогын доорх «Алдаа хаана гарсан бэ?» хэсгээс тэмдэглэнэ.</p>
        ) : (
          <ul className="space-y-2">
            {errors.map(e => (
              <li key={e.id} className="rounded-xl border border-rose-100 bg-rose-50/60 p-3 text-sm">
                <span className="font-bold text-rose-900">{e.label} · {e.items.length} бодлого. </span>
                {e.next}
                {e.from && (() => {
                  const n = nextFor(e.from, e.id);
                  if (!n) return null;
                  return (
                    <span className="mt-1 block">
                      Дараагийн дасгал:{' '}
                      {n.path ? (
                        <a href={href(n.path)} className="font-semibold text-amber-800 underline"><Chem text={n.label} /></a>
                      ) : n.base ? (
                        <button type="button" onClick={() => openBase(n.base!, { problemId: e.from!.id, title: e.from!.title })} className="font-semibold text-sky-800 underline"><Chem text={n.label} /></button>
                      ) : null}
                    </span>
                  );
                })()}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Миний давтах сэдэв</h2>
        {topics.size === 0 ? (
          <p className="text-sm text-slate-600">Одоогоор алга.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {[...topics.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => (
              <a key={t} href={href(`topic/${t}`)} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-900 hover:border-rose-400">
                {labelOf(TOPICS, t)} · {n}
              </a>
            ))}
          </div>
        )}
      </Panel>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Бодож эхэлсэн, тэмдэглээгүй</h2>
        {started.length === 0 ? (
          <Empty>Бодож эхэлсэн бодлого алга. <a href={href('topics')} className="font-semibold text-amber-800 underline">Сэдэв ба бодлого</a>-оос эхлээрэй.</Empty>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{started.map(x => <ProblemCard key={x.p.id} problem={x.p} />)}</div>
        )}
      </section>

      {byStatus.find(s => s.id === 'independent')!.items.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">Бие дааж бодсон</h2>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {byStatus.find(s => s.id === 'independent')!.items.map(x => <ProblemCard key={x.p.id} problem={x.p} note={<SelfStatusChip status={x.pr.status} />} />)}
          </div>
        </section>
      )}

      {entries.length > 0 && (
        <button type="button" onClick={clearAll} className="text-xs font-semibold text-slate-500 underline hover:text-rose-700">
          Энэ хөтөч дэх ахицаа устгах
        </button>
      )}
    </div>
  );
};
