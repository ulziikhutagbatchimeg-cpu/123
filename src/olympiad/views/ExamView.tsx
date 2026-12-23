import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Timer, XCircle } from 'lucide-react';
import { CATEGORIES, STAGES, TOPICS, labelOf } from '../taxonomy';
import { read, write } from '../progress';
import { checkNumeric, filterProblems, packetById, packetProblems, readyProblems, sortedPackets } from '../bank';
import { PACKETS } from '../data/catalogue';
import { replaceParams, type Route } from '../router';
import type { Problem } from '../types';
import { Chem, DataTable, Empty, FilterSelect, Fold, Panel, SourceLine } from '../ui';

// Шалгалтын горим: a packet chosen by grade, stage and year, or the ready problems of one topic, under a clock. A whole
// packet uses the source's own time and points; a part of a packet or a topic set uses a time the student sets, called
// «Бэлтгэлийн хугацаа». No hints while the clock runs. Numbers are checked with their unit and tolerance; the other answers
// are marked by the student against the source mark scheme, or shown to the teacher. The session survives a refresh.

const SESSION_KEY = 'olymp_exam_v1';

interface ExamSession {
  title: string;
  problemIds: string[];
  minutes: number;
  sourceTime: boolean; // the source's own time for the whole packet, or a practice time
  totalPoints?: number;
  startedAt: number;
  finishedAt?: number;
  answers: Record<string, string>; // problemId|partId, and problemId|partId#unit
  selfMarks: Record<string, boolean>;
}

const readSession = (): ExamSession | null => read<ExamSession | null>(SESSION_KEY, null);
const saveSession = (s: ExamSession | null) => write(SESSION_KEY, s);

const fmt = (ms: number) => {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

const Setup: React.FC<{ route: Route; start: (s: ExamSession) => void }> = ({ route, start }) => {
  const mode = route.params.get('mode') === 'topic' ? 'topic' : 'packet';
  const stage = route.params.get('stage') ?? '';
  const category = route.params.get('category') ?? '';
  const year = route.params.get('year') ?? '';
  const packetId = route.params.get('packet') ?? '';
  const topic = route.params.get('topic') ?? '';
  const set = (change: Record<string, string>) => replaceParams('exam', { mode, stage, category, year, packet: packetId, topic, ...change });

  const packets = sortedPackets(PACKETS).filter(k => (!stage || k.stage === stage) && (!category || k.category === category) && (!year || String(k.year) === year));
  const packet = packetById(packetId);
  const all = packet ? packetProblems(packet) : [];
  const ready = all.filter(p => p.status === 'ready');
  const whole = !!packet && ready.length === all.length;
  const readyPoints = ready.reduce((n, p) => n + (p.sourcePoints ?? 0), 0);
  const suggested = packet?.minutes && packet.totalPoints ? Math.max(5, Math.round((packet.minutes * readyPoints) / packet.totalPoints)) : 15 * ready.length;
  const topicProblems = topic ? filterProblems(readyProblems(), { topic }) : [];
  const [minutes, setMinutes] = useState<string>('');
  const practiceMinutes = Number(minutes) > 0 ? Number(minutes) : mode === 'topic' ? Math.max(10, 12 * topicProblems.length) : suggested;

  const tab = (id: 'packet' | 'topic', label: string) => (
    <button type="button" onClick={() => set({ mode: id })} aria-pressed={mode === id} className={`rounded-xl px-4 py-2 text-sm font-bold ${mode === id ? 'bg-amber-500 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}>
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">{tab('packet', 'Багцаар')}{tab('topic', 'Сэдвээр')}</div>
      {mode === 'packet' ? (
        <>
          <Panel>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FilterSelect label="Анги, ангилал" value={category} onChange={v => set({ category: v })} options={CATEGORIES.map(c => ({ id: c.id, label: c.label, count: PACKETS.filter(k => k.category === c.id).length }))} />
              <FilterSelect label="Шат" value={stage} onChange={v => set({ stage: v })} options={STAGES.map(s => ({ id: s.id, label: s.label, count: PACKETS.filter(k => k.stage === s.id).length }))} />
              <FilterSelect label="Он" value={year} onChange={v => set({ year: v })} options={[...new Set(PACKETS.map(k => k.year))].map(y => ({ id: String(y), label: String(y) }))} />
            </div>
          </Panel>
          {packets.length === 0 ? (
            <Empty>Энэ сонголтоор багц алга. Анги, шат эсвэл оны сонголтоо арилгаж үзээрэй.</Empty>
          ) : (
            <div className="space-y-2">
              {packets.map(k => {
                const ps = packetProblems(k);
                const r = ps.filter(p => p.status === 'ready').length;
                return (
                  <button key={k.id} type="button" disabled={r === 0} onClick={() => set({ packet: k.id })} aria-pressed={packetId === k.id} className={`block w-full rounded-2xl border p-4 text-left disabled:opacity-50 ${packetId === k.id ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white hover:border-amber-400'}`}>
                    <span className="block text-sm font-bold text-slate-900">{k.year} · {k.title}</span>
                    <span className="block text-xs text-slate-600">
                      {labelOf(STAGES, k.stage)} · {labelOf(CATEGORIES, k.category)} · {ps.length} бодлого, {r} нь бэлэн{k.minutes ? ` · эх хугацаа ${k.minutes} мин` : ''}{k.totalPoints ? ` · ${k.totalPoints} оноо` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {packet && (
            <Panel className="space-y-2 border-amber-300">
              {whole ? (
                <p className="text-sm text-slate-800">Эх хугацаа: <span className="font-bold">{packet.minutes ?? '—'} минут</span> · нийт {packet.totalPoints ?? '—'} оноо.</p>
              ) : (
                <>
                  <p className="text-sm text-slate-800">
                    Энэ багцын {all.length} бодлогын {ready.length} нь дасгалд бэлэн ({readyPoints} оноо). Эх хугацаа ({packet.minutes} мин) бүтэн багцад зориулагдсан тул
                    бэлэн бодлогын онооны хувиар тооцсон хугацааг санал болголоо.
                  </p>
                  <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                    Бэлтгэлийн хугацаа (мин)
                    <input inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value.replace(/\D/g, ''))} placeholder={String(suggested)} className="w-24 rounded-xl border border-slate-300 px-3 py-1.5" />
                  </label>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  start({
                    title: packet.title,
                    problemIds: ready.map(p => p.id),
                    minutes: whole ? packet.minutes ?? practiceMinutes : practiceMinutes,
                    sourceTime: whole && !!packet.minutes,
                    totalPoints: whole ? packet.totalPoints : readyPoints || undefined,
                    startedAt: Date.now(),
                    answers: {},
                    selfMarks: {}
                  })
                }
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600"
              >
                Шалгалт эхлэх
              </button>
            </Panel>
          )}
        </>
      ) : (
        <Panel className="space-y-3">
          <FilterSelect label="Сэдэв" value={topic} onChange={v => set({ topic: v })} options={TOPICS.map(t => ({ id: t.id, label: t.label, count: filterProblems(readyProblems(), { topic: t.id }).length }))} />
          {topic && (
            <>
              <p className="text-sm text-slate-800">{topicProblems.length} бэлэн бодлого (эх бодлого ба нэмэлт дадлага).</p>
              <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                Бэлтгэлийн хугацаа (мин)
                <input inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value.replace(/\D/g, ''))} placeholder={String(Math.max(10, 12 * topicProblems.length))} className="w-24 rounded-xl border border-slate-300 px-3 py-1.5" />
              </label>
              <button
                type="button"
                disabled={topicProblems.length === 0}
                onClick={() =>
                  start({
                    title: `Сэдэв: ${labelOf(TOPICS, topic as never)}`,
                    problemIds: topicProblems.map(p => p.id),
                    minutes: practiceMinutes,
                    sourceTime: false,
                    startedAt: Date.now(),
                    answers: {},
                    selfMarks: {}
                  })
                }
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-40"
              >
                Шалгалт эхлэх
              </button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
};

const ExamProblem: React.FC<{ p: Problem; n: number; session: ExamSession; done: boolean; update: (s: ExamSession) => void }> = ({ p, n, session, done, update }) => {
  const key = (part: string) => `${p.id}|${part}`;
  const setAnswer = (k: string, v: string) => update({ ...session, answers: { ...session.answers, [k]: v } });
  return (
    <Panel className="space-y-3">
      <h2 className="text-base font-bold text-slate-900">
        {n}. <Chem text={p.title} />
        {p.sourcePoints !== undefined && <span className="ml-1 text-xs font-semibold text-slate-500">({p.sourcePoints} оноо)</span>}
      </h2>
      <SourceLine problem={p} />
      {p.statement.map((s, i) => <p key={i} className="text-[15px] leading-relaxed"><Chem text={s} /></p>)}
      {p.data?.length ? <ul className="rounded-xl bg-slate-50 p-3 text-sm">{p.data.map((d, i) => <li key={i}><Chem text={d} /></li>)}</ul> : null}
      {p.table && <DataTable caption={p.table.caption} head={p.table.head} rows={p.table.rows} />}
      <ol className="space-y-2">
        {p.parts.map(part => {
          const a = part.answer;
          const v = session.answers[key(part.id)] ?? '';
          const u = session.answers[`${key(part.id)}#unit`] ?? '';
          const verdict = done && a?.kind === 'numeric' ? checkNumeric(a, v, u) : null;
          const right = verdict ? verdict.readable && verdict.valueOk && verdict.unitOk : undefined;
          return (
            <li key={part.id} className="rounded-xl border border-slate-200 p-3 text-sm">
              <p><span className="font-bold">{part.id}) </span><Chem text={part.prompt} />{part.points !== undefined && <span className="text-xs text-slate-500"> ({part.points} оноо)</span>}</p>
              {a?.kind === 'numeric' ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input inputMode="decimal" disabled={done} value={v} onChange={e => setAnswer(key(part.id), e.target.value)} className="w-36 rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100" aria-label={`${part.id}-ийн тоо`} />
                  {a.unit && <input disabled={done} value={u} onChange={e => setAnswer(`${key(part.id)}#unit`, e.target.value)} placeholder="нэгж" className="w-28 rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100" aria-label={`${part.id}-ийн нэгж`} />}
                  {done && (right ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Зөв</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-bold text-rose-700"><XCircle className="h-4 w-4" aria-hidden="true" /> Зөв хариу: {a.value} {a.unit}{verdict?.valueOk && !verdict.unitOk ? ' (тоо зөв, нэгж буруу)' : ''}</span>
                  ))}
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  <textarea disabled={done} value={v} onChange={e => setAnswer(key(part.id), e.target.value)} rows={2} className="w-full rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100" aria-label={`${part.id}-ийн хариу`} />
                  {done && (
                    <div className="rounded-xl bg-sky-50 p-2">
                      {a?.kind === 'self' && <p><span className="text-xs font-bold text-sky-900">Эх хариу: </span><Chem text={a.model} /></p>}
                      <div className="mt-1 flex flex-wrap gap-2">
                        {[true, false].map(ok => (
                          <button key={String(ok)} type="button" onClick={() => update({ ...session, selfMarks: { ...session.selfMarks, [key(part.id)]: ok } })} aria-pressed={session.selfMarks[key(part.id)] === ok} className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${session.selfMarks[key(part.id)] === ok ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}>
                            {ok ? 'Шалгуураар зөв' : 'Шалгуураар буруу'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {done && p.markScheme?.length ? (
        <Fold title="Эх шалгуурын онооны задаргаа" summary="Өөрийгөө үнэлэхэд">
          <ul className="space-y-1">{p.markScheme.map((m, i) => <li key={i}><Chem text={m.step} /> — <span className="font-semibold">{m.points}</span></li>)}</ul>
        </Fold>
      ) : null}
    </Panel>
  );
};

export const ExamView: React.FC<{ route: Route }> = ({ route }) => {
  const [session, setSession] = useState<ExamSession | null>(readSession);
  const [now, setNow] = useState(Date.now());
  const update = (s: ExamSession | null) => {
    setSession(s);
    saveSession(s);
  };

  const done = !!session?.finishedAt;
  const left = session ? session.startedAt + session.minutes * 60000 - now : 0;

  useEffect(() => {
    if (!session || done) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [session, done]);

  // Time is up: the answers are kept as they are and the results open
  useEffect(() => {
    if (session && !done && left <= 0) update({ ...session, finishedAt: session.startedAt + session.minutes * 60000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);

  const problems = (session?.problemIds ?? []).map(id => readyProblems().find(p => p.id === id)).filter((p): p is Problem => !!p);

  // The score: points of the parts the site checks, and of the parts the student marked against the mark scheme
  const score = () => {
    let got = 0;
    let max = 0;
    let unpointed = 0;
    let unpointedRight = 0;
    problems.forEach(p =>
      p.parts.forEach(part => {
        const k = `${p.id}|${part.id}`;
        const right =
          part.answer?.kind === 'numeric'
            ? (() => {
                const v = checkNumeric(part.answer, session!.answers[k] ?? '', session!.answers[`${k}#unit`] ?? '');
                return v.readable && v.valueOk && v.unitOk;
              })()
            : session!.selfMarks[k] === true;
        if (part.points === undefined) {
          unpointed += 1;
          if (right) unpointedRight += 1;
        } else {
          max += part.points;
          if (right) got += part.points;
        }
      })
    );
    return { got: Math.round(got * 100) / 100, max: Math.round(max * 100) / 100, unpointed, unpointedRight };
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Шалгалтын горим</h1>
        <p className="mt-1 text-sm text-slate-700">Цаг явж байхад санамж, бодолт харагдахгүй. Дуусахад тоон хариуг нэгж, зөрүүтэй нь шалгаж, бусдыг эх шалгуураар өөрөө үнэлнэ.</p>
      </header>

      {!session ? (
        <Setup route={route} start={s => { setNow(Date.now()); update(s); }} />
      ) : (
        <>
          <div className="sticky top-[6.5rem] z-40 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-white/95 px-4 py-3 shadow-sm backdrop-blur print:hidden">
            <div>
              <p className="text-sm font-bold text-slate-900">{session.title}</p>
              <p className="text-xs text-slate-600">{session.sourceTime ? `Эх хугацаа: ${session.minutes} мин` : `Бэлтгэлийн хугацаа: ${session.minutes} мин`}{session.totalPoints ? ` · ${session.totalPoints} оноо` : ''}</p>
            </div>
            {!done ? (
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 text-lg font-extrabold tabular-nums ${left < 5 * 60000 ? 'text-rose-700' : 'text-slate-900'}`}>
                  <Timer className="h-5 w-5" aria-hidden="true" /> {fmt(left)}
                </span>
                <button type="button" onClick={() => window.confirm('Шалгалтыг дуусгаж үр дүнг харах уу?') && update({ ...session, finishedAt: Date.now() })} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
                  Дуусгах
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800">
                  <Printer className="h-4 w-4" aria-hidden="true" /> Багшид үзүүлэх: хэвлэх
                </button>
                <button type="button" onClick={() => update(null)} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white">Шинэ шалгалт</button>
              </div>
            )}
          </div>

          {done && (() => {
            const s = score();
            return (
              <Panel className="border-emerald-300 bg-emerald-50/60">
                <p className="text-base font-bold text-emerald-900">Оноо: {s.got} / {s.max} (оноо нь заагдсан хэсгүүд)</p>
                {s.unpointed > 0 && <p className="text-sm text-emerald-900">Оноо заагдаагүй {s.unpointed} хэсгээс {s.unpointedRight} нь зөв — эдгээрийн оноог эх шалгуураар тооцоорой.</p>}
                <p className="mt-1 text-xs text-slate-700">Тайлбар, тэгшитгэл, бүтцийн хариуг «Шалгуураар зөв/буруу»-аар өөрөө тэмдэглэнэ, эсвэл хэвлээд багшдаа шалгуулна. Энэ шалгалтын үр дүн «Миний бэлтгэл»-д нэмэгдэхгүй.</p>
              </Panel>
            );
          })()}

          {problems.length === 0 ? (
            <Empty>Энэ шалгалтын бодлого одоо дасгалд бэлэн биш байна. «Шинэ шалгалт»-аар дахин сонгоорой.</Empty>
          ) : (
            problems.map((p, i) => <ExamProblem key={p.id} p={p} n={i + 1} session={session} done={done} update={update} />)
          )}

          {!done && (
            <button type="button" onClick={() => window.confirm('Шалгалтыг цуцалж, бичсэн хариуг устгах уу?') && update(null)} className="text-xs font-semibold text-slate-500 underline">
              Шалгалтыг цуцлах
            </button>
          )}
        </>
      )}
    </div>
  );
};
