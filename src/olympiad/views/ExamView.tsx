import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Timer, XCircle } from 'lucide-react';
import { CATEGORIES, CHOOSABLE_CATEGORIES, STAGES, TOPICS, categoryName, labelOf, nameOf, placeCategory } from '../taxonomy';
import { read, write } from '../progress';
import { checkNumeric, filterProblems, openProblems, packetById, packetProblems, problemLang, sortedPackets } from '../bank';
import { PACKETS } from '../data/catalogue';
import { replaceParams, type Route } from '../router';
import { T, tr } from '../i18n';
import type { Problem } from '../types';
import { Chem, DataTable, Empty, FilterSelect, Fold, Panel, SourceLine } from '../ui';

// Шалгалтын горим: a packet chosen by grade, stage and year, or problems of one topic, under a clock. A whole packet uses the
// source's own time and points; a part of a packet or a topic set uses a time the student sets, called «Бэлтгэлийн хугацаа».
// No hints while the clock runs. Numbers are checked with their unit and tolerance; the other answers are marked by the
// student against the source mark scheme or solution, or shown to the teacher. The session survives a refresh. Papers cut
// from the archive's text can be taken too: they are marked as not yet checked by the teacher.

const SESSION_KEY = 'olymp_exam_v1';

// A topic set takes at most this many problems, chosen at random among those that fit
const TOPIC_SET = 8;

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

const usable = (p: Problem) => p.status !== 'registered';

const Setup: React.FC<{ route: Route; start: (s: ExamSession) => void }> = ({ route, start }) => {
  const mode = route.params.get('mode') === 'topic' ? 'topic' : 'packet';
  const stage = route.params.get('stage') ?? '';
  const category = placeCategory(route.params.get('category') ?? ''); // an old link to a group opens its grade
  const year = route.params.get('year') ?? '';
  const packetId = route.params.get('packet') ?? '';
  const topic = route.params.get('topic') ?? '';
  const set = (change: Record<string, string>) => replaceParams('exam', { mode, stage, category, year, packet: packetId, topic, ...change });

  const packets = sortedPackets(PACKETS).filter(k => (!stage || k.stage === stage) && (!category || k.category === category) && (!year || String(k.year) === year));
  const packet = packetById(packetId);
  const all = packet ? packetProblems(packet) : [];
  const ready = all.filter(usable);
  const whole = !!packet && ready.length === all.length;
  const readyPoints = ready.reduce((n, p) => n + (p.sourcePoints ?? 0), 0);
  const suggested =
    packet?.minutes && packet.totalPoints && readyPoints ? Math.max(5, Math.round((packet.minutes * readyPoints) / packet.totalPoints)) : (all[0]?.imported?.choice ? 2 : 15) * ready.length;
  const topicAll = topic ? filterProblems(openProblems(), { topic }) : [];
  const [minutes, setMinutes] = useState<string>('');
  const topicCount = Math.min(TOPIC_SET, topicAll.length);
  const practiceMinutes = Number(minutes) > 0 ? Number(minutes) : mode === 'topic' ? Math.max(10, 12 * topicCount) : suggested;
  const unchecked = (list: Problem[]) => list.some(p => p.status !== 'ready');

  const tab = (id: 'packet' | 'topic', label: string) => (
    <button type="button" onClick={() => set({ mode: id })} aria-pressed={mode === id} className={`rounded-xl px-4 py-2 text-sm font-bold ${mode === id ? 'bg-amber-500 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}>
      {label}
    </button>
  );
  const minutesInput = (placeholder: number) => (
    <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
      {tr('Бэлтгэлийн хугацаа (мин)', 'Practice time (min)')}
      <input inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value.replace(/\D/g, ''))} placeholder={String(placeholder)} className="w-24 rounded-xl border border-slate-300 px-3 py-1.5" />
    </label>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {tab('packet', tr('Багцаар', 'By paper'))}
        {tab('topic', tr('Сэдвээр', 'By topic'))}
      </div>
      {mode === 'packet' ? (
        <>
          <Panel>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FilterSelect label={tr('Анги, ангилал', 'Grade or category')} value={category} onChange={v => set({ category: v })} options={CHOOSABLE_CATEGORIES.map(c => ({ id: c.id, label: nameOf(c), count: PACKETS.filter(k => k.category === c.id).length }))} />
              <FilterSelect label={tr('Шат', 'Stage')} value={stage} onChange={v => set({ stage: v })} options={STAGES.map(s => ({ id: s.id, label: nameOf(s), count: PACKETS.filter(k => k.stage === s.id).length }))} />
              <FilterSelect label={tr('Он', 'Year')} value={year} onChange={v => set({ year: v })} options={[...new Set(PACKETS.map(k => k.year).filter(Boolean))].sort((a, b) => b - a).map(y => ({ id: String(y), label: String(y) }))} />
            </div>
          </Panel>
          {packets.length === 0 ? (
            <Empty>{tr('Энэ сонголтоор багц алга. Анги, шат эсвэл оны сонголтоо арилгаж үзээрэй.', 'No paper for this choice. Try removing the grade, stage or year.')}</Empty>
          ) : (
            <div className="space-y-2">
              {packets.map(k => {
                const ps = packetProblems(k);
                const r = ps.filter(usable).length;
                const checked = ps.filter(p => p.status === 'ready').length;
                return (
                  <button key={k.id} type="button" disabled={r === 0} onClick={() => set({ packet: k.id })} aria-pressed={packetId === k.id} className={`block w-full rounded-2xl border p-4 text-left disabled:opacity-50 ${packetId === k.id ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white hover:border-amber-400'}`}>
                    <span className="block text-sm font-bold text-slate-900">{k.year || '—'} · {k.title}</span>
                    <span className="block text-xs text-slate-600">
                      {[
                        labelOf(STAGES, k.stage),
                        categoryName(k.category, k.sourceGroup),
                        tr(`${ps.length} бодлого`, `${ps.length} problems`),
                        checked ? tr(`${checked} нь багш баталсан`, `${checked} checked by the teacher`) : k.imported ? tr('автоматаар уншсан', 'read automatically') : '',
                        k.minutes ? tr(`эх хугацаа ${k.minutes} мин`, `source time ${k.minutes} min`) : '',
                        k.totalPoints ? tr(`${k.totalPoints} оноо`, `${k.totalPoints} points`) : ''
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {packet && (
            <Panel className="space-y-2 border-amber-300">
              {whole && packet.minutes ? (
                <p className="text-sm text-slate-800">
                  {tr('Эх хугацаа', 'Source time')}: <span className="font-bold">{packet.minutes} {tr('минут', 'minutes')}</span>
                  {packet.totalPoints ? ` · ${tr(`нийт ${packet.totalPoints} оноо`, `${packet.totalPoints} points in all`)}` : ''}.
                </p>
              ) : (
                <>
                  <p className="text-sm text-slate-800">
                    {whole
                      ? tr('Эх баримтад хугацаа заагдаагүй тул бэлтгэлийн хугацааг санал болголоо.', 'The paper gives no time, so a practice time is suggested.')
                      : tr(
                          `Энэ багцын ${all.length} бодлогын ${ready.length} нь нээлттэй. Эх хугацаа бүтэн багцад зориулагдсан тул нээлттэй бодлогын онооны хувиар тооцсон хугацааг санал болголоо.`,
                          `${ready.length} of the ${all.length} problems of this paper are open. The source time is for the whole paper, so a time in proportion to their points is suggested.`
                        )}
                  </p>
                  {minutesInput(suggested)}
                </>
              )}
              {unchecked(ready) && (
                <p className="text-xs text-slate-600">{tr('Энэ багцын текстийг багш хараахан нягтлаагүй: зарим томьёо, зураг дутуу байж болно.', 'The teacher has not checked the text of this paper yet: some formulas and figures may be missing.')}</p>
              )}
              <button
                type="button"
                onClick={() =>
                  start({
                    title: packet.title,
                    problemIds: ready.map(p => p.id),
                    minutes: whole && packet.minutes ? packet.minutes : practiceMinutes,
                    sourceTime: whole && !!packet.minutes,
                    totalPoints: whole ? packet.totalPoints : readyPoints || undefined,
                    startedAt: Date.now(),
                    answers: {},
                    selfMarks: {}
                  })
                }
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600"
              >
                {tr('Шалгалт эхлэх', 'Start the exam')}
              </button>
            </Panel>
          )}
        </>
      ) : (
        <Panel className="space-y-3">
          <FilterSelect label={tr('Сэдэв', 'Topic')} value={topic} onChange={v => set({ topic: v })} options={TOPICS.map(t => ({ id: t.id, label: nameOf(t), count: filterProblems(openProblems(), { topic: t.id }).length }))} />
          {topic && (
            <>
              <p className="text-sm text-slate-800">
                {topicAll.length > TOPIC_SET
                  ? tr(`Энэ сэдвийн ${topicAll.length} бодлогоос санамсаргүй ${TOPIC_SET} нь сонгогдоно.`, `${TOPIC_SET} of the ${topicAll.length} problems of this topic are chosen at random.`)
                  : tr(`${topicAll.length} бодлого.`, `${topicAll.length} problems.`)}
              </p>
              {minutesInput(Math.max(10, 12 * topicCount))}
              <button
                type="button"
                disabled={topicAll.length === 0}
                onClick={() => {
                  const ids = [...topicAll].sort(() => Math.random() - 0.5).slice(0, TOPIC_SET).map(p => p.id);
                  start({
                    title: `${tr('Сэдэв', 'Topic')}: ${labelOf(TOPICS, topic as never)}`,
                    problemIds: ids,
                    minutes: practiceMinutes,
                    sourceTime: false,
                    startedAt: Date.now(),
                    answers: {},
                    selfMarks: {}
                  });
                }}
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-40"
              >
                {tr('Шалгалт эхлэх', 'Start the exam')}
              </button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
};

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const ExamProblem: React.FC<{ p: Problem; n: number; session: ExamSession; done: boolean; update: (s: ExamSession) => void }> = ({ p, n, session, done, update }) => {
  const key = (part: string) => `${p.id}|${part}`;
  const setAnswer = (k: string, v: string) => update({ ...session, answers: { ...session.answers, [k]: v } });
  const choice = p.options && p.options.length > 1;
  const selfMark = (k: string) => (
    <div className="mt-1 flex flex-wrap gap-2">
      {[true, false].map(ok => (
        <button key={String(ok)} type="button" onClick={() => update({ ...session, selfMarks: { ...session.selfMarks, [k]: ok } })} aria-pressed={session.selfMarks[k] === ok} className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${session.selfMarks[k] === ok ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}>
          {ok ? tr('Шалгуураар зөв', 'Right by the scheme') : tr('Шалгуураар буруу', 'Wrong by the scheme')}
        </button>
      ))}
    </div>
  );
  return (
    <Panel className="space-y-3">
      <h2 className="text-base font-bold text-slate-900" lang={problemLang(p)}>
        {n}. <Chem text={p.title} />
        {p.sourcePoints !== undefined && <span className="ml-1 text-xs font-semibold text-slate-500">({p.sourcePoints} {tr('оноо', 'points')})</span>}
      </h2>
      <SourceLine problem={p} />
      <div lang={problemLang(p)} className="space-y-3">
        {p.statement.map((s, i) => <p key={i} className="text-[15px] leading-relaxed"><Chem text={s} /></p>)}
      </div>
      {p.data?.length ? <ul className="rounded-xl bg-slate-50 p-3 text-sm">{p.data.map((d, i) => <li key={i}><Chem text={d} /></li>)}</ul> : null}
      {p.table && <DataTable caption={p.table.caption} head={p.table.head} rows={p.table.rows} />}
      {choice ? (
        (() => {
          const k = key(p.parts[0]?.id ?? '1');
          const chosen = session.answers[k] ?? '';
          return (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                {p.options!.map((o, i) => (
                  <button key={i} type="button" disabled={done} onClick={() => setAnswer(k, chosen === LETTERS[i] ? '' : LETTERS[i])} aria-pressed={chosen === LETTERS[i]} className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-sm disabled:cursor-default ${chosen === LETTERS[i] ? 'border-amber-500 bg-amber-50 font-semibold' : 'border-slate-200 bg-white'}`}>
                    <span className="font-bold">{LETTERS[i]}.</span>
                    <span><Chem text={o.replace(/^\s*[A-FА-Еa-fа-е]\s*[.)]\s*/u, '')} /></span>
                  </button>
                ))}
              </div>
              {done && (
                <div className="rounded-xl bg-sky-50 p-2 text-sm">
                  <p className="text-xs text-slate-700">{tr('Түлхүүр архивт алга: багшаараа шалгуулаад тэмдэглээрэй.', 'The archive has no key: check with your teacher, then mark it.')}</p>
                  {selfMark(k)}
                </div>
              )}
            </div>
          );
        })()
      ) : (
        <ol className="space-y-2">
          {p.parts.map(part => {
            const a = part.answer;
            const v = session.answers[key(part.id)] ?? '';
            const u = session.answers[`${key(part.id)}#unit`] ?? '';
            const verdict = done && a?.kind === 'numeric' ? checkNumeric(a, v, u) : null;
            const right = verdict ? verdict.readable && verdict.valueOk && verdict.unitOk : undefined;
            return (
              <li key={part.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <p lang={problemLang(p)}>
                  <span className="font-bold">{part.id}) </span>
                  <Chem text={part.prompt} />
                  {part.points !== undefined && <span className="text-xs text-slate-500"> ({part.points} {tr('оноо', 'points')})</span>}
                </p>
                {a?.kind === 'numeric' ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input inputMode="decimal" disabled={done} value={v} onChange={e => setAnswer(key(part.id), e.target.value)} className="w-36 rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100" aria-label={tr(`${part.id}-ийн тоо`, `Number for ${part.id}`)} />
                    {a.unit && <input disabled={done} value={u} onChange={e => setAnswer(`${key(part.id)}#unit`, e.target.value)} placeholder={tr('нэгж', 'unit')} className="w-28 rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100" aria-label={tr(`${part.id}-ийн нэгж`, `Unit for ${part.id}`)} />}
                    {done &&
                      (right ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {tr('Зөв', 'Right')}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                          <XCircle className="h-4 w-4" aria-hidden="true" /> {tr('Зөв хариу', 'Right answer')}: {a.value} {a.unit}
                          {verdict?.valueOk && !verdict.unitOk ? tr(' (тоо зөв, нэгж буруу)', ' (number right, unit wrong)') : ''}
                        </span>
                      ))}
                  </div>
                ) : (
                  <div className="mt-2 space-y-2">
                    <textarea disabled={done} value={v} onChange={e => setAnswer(key(part.id), e.target.value)} rows={2} className="w-full rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100" aria-label={tr(`${part.id}-ийн хариу`, `Answer to ${part.id}`)} />
                    {done && (
                      <div className="rounded-xl bg-sky-50 p-2">
                        {a?.kind === 'self' && (
                          <p>
                            <span className="text-xs font-bold text-sky-900">{tr('Эх хариу', 'Source answer')}: </span>
                            <Chem text={a.model} />
                          </p>
                        )}
                        {selfMark(key(part.id))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {done && p.markScheme?.length ? (
        <Fold title={tr('Эх шалгуурын онооны задаргаа', 'Points of the source mark scheme')} summary={tr('Өөрийгөө үнэлэхэд', 'To mark yourself')}>
          <ul className="space-y-1">{p.markScheme.map((m, i) => <li key={i}><Chem text={m.step} /> — <span className="font-semibold">{m.points}</span></li>)}</ul>
        </Fold>
      ) : null}
      {done && !p.markScheme?.length && p.sourceAnswer ? (
        <Fold title={tr('Эх бодолт', 'Source solution')} summary={tr('Өөрийгөө үнэлэхэд', 'To mark yourself')}>
          <p className="whitespace-pre-line" lang={problemLang(p)}><Chem text={p.sourceAnswer} /></p>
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

  const open = openProblems();
  const problems = (session?.problemIds ?? []).map(id => open.find(p => p.id === id)).filter((p): p is Problem => !!p);

  // The score: points of the parts the site checks, and of the parts the student marked against the mark scheme
  const score = () => {
    let got = 0;
    let max = 0;
    let unpointed = 0;
    let unpointedRight = 0;
    problems.forEach(p => {
      const parts = p.options && p.options.length > 1 ? p.parts.slice(0, 1) : p.parts;
      parts.forEach(part => {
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
      });
    });
    return { got: Math.round(got * 100) / 100, max: Math.round(max * 100) / 100, unpointed, unpointedRight };
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900"><T mn="Шалгалтын горим" en="Exam mode" /></h1>
        <p className="mt-1 text-sm text-slate-700">
          <T
            block
            mn="Цаг явж байхад санамж, бодолт харагдахгүй. Дуусахад тоон хариуг нэгж, зөрүүтэй нь шалгаж, бусдыг эх шалгуураар өөрөө үнэлнэ."
            en="No hints or solutions while the clock runs. At the end the number answers are checked with their units and tolerance; you mark the rest against the source scheme."
          />
        </p>
      </header>

      {!session ? (
        <Setup route={route} start={s => { setNow(Date.now()); update(s); }} />
      ) : (
        <>
          <div className="sticky top-[6.5rem] z-40 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-white/95 px-4 py-3 shadow-sm backdrop-blur print:hidden">
            <div>
              <p className="text-sm font-bold text-slate-900">{session.title}</p>
              <p className="text-xs text-slate-600">
                {session.sourceTime ? tr(`Эх хугацаа: ${session.minutes} мин`, `Source time: ${session.minutes} min`) : tr(`Бэлтгэлийн хугацаа: ${session.minutes} мин`, `Practice time: ${session.minutes} min`)}
                {session.totalPoints ? ` · ${tr(`${session.totalPoints} оноо`, `${session.totalPoints} points`)}` : ''}
              </p>
            </div>
            {!done ? (
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 text-lg font-extrabold tabular-nums ${left < 5 * 60000 ? 'text-rose-700' : 'text-slate-900'}`}>
                  <Timer className="h-5 w-5" aria-hidden="true" /> {fmt(left)}
                </span>
                <button type="button" onClick={() => window.confirm(tr('Шалгалтыг дуусгаж үр дүнг харах уу?', 'Finish the exam and see the results?')) && update({ ...session, finishedAt: Date.now() })} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
                  {tr('Дуусгах', 'Finish')}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800">
                  <Printer className="h-4 w-4" aria-hidden="true" /> {tr('Багшид үзүүлэх: хэвлэх', 'For the teacher: print')}
                </button>
                <button type="button" onClick={() => update(null)} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white">{tr('Шинэ шалгалт', 'New exam')}</button>
              </div>
            )}
          </div>

          {done &&
            (() => {
              const s = score();
              return (
                <Panel className="border-emerald-300 bg-emerald-50/60">
                  <p className="text-base font-bold text-emerald-900">{tr(`Оноо: ${s.got} / ${s.max} (оноо нь заагдсан хэсгүүд)`, `Score: ${s.got} / ${s.max} (parts with points)`)}</p>
                  {s.unpointed > 0 && (
                    <p className="text-sm text-emerald-900">
                      {tr(`Оноо заагдаагүй ${s.unpointed} хэсгээс ${s.unpointedRight} нь зөв — эдгээрийн оноог эх шалгуураар тооцоорой.`, `${s.unpointedRight} of ${s.unpointed} parts without points are right — count their points by the source scheme.`)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-700">
                    {tr(
                      'Тайлбар, тэгшитгэл, бүтцийн хариуг «Шалгуураар зөв/буруу»-аар өөрөө тэмдэглэнэ, эсвэл хэвлээд багшдаа шалгуулна. Энэ шалгалтын үр дүн «Миний бэлтгэл»-д нэмэгдэхгүй.',
                      'Mark explanations, equations and structures yourself with «Right/Wrong by the scheme», or print them for your teacher. This exam is not added to «My preparation».'
                    )}
                  </p>
                </Panel>
              );
            })()}

          {problems.length === 0 ? (
            <Empty>{tr('Энэ шалгалтын бодлого одоо нээлттэй биш байна. «Шинэ шалгалт»-аар дахин сонгоорой.', 'The problems of this exam are not open now. Choose again with «New exam».')}</Empty>
          ) : (
            problems.map((p, i) => <ExamProblem key={p.id} p={p} n={i + 1} session={session} done={done} update={update} />)
          )}

          {!done && (
            <button type="button" onClick={() => window.confirm(tr('Шалгалтыг цуцалж, бичсэн хариуг устгах уу?', 'Cancel the exam and delete your answers?')) && update(null)} className="text-xs font-semibold text-slate-500 underline">
              {tr('Шалгалтыг цуцлах', 'Cancel the exam')}
            </button>
          )}
        </>
      )}
    </div>
  );
};
