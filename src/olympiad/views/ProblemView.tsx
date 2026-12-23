import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { isTeacher, useAuthUser } from '../../lib/cloud';
import { clearOlympiadReturn, readOlympiadReturn } from '../../lib/levelSites';
import { ERROR_TAGS, LEVELS, PROBLEM_TYPES, RECORD_STATUSES, SELF_STATUSES, TOPICS, labelOf, type ErrorTag, type SelfStatus } from '../taxonomy';
import { readFilters, saveLast, saveProgress } from '../progress';
import { checkNumeric, lessonFor, nextFor, problemById } from '../bank';
import { SOURCE_FILES } from '../data/catalogue';
import { href } from '../router';
import type { Problem, ProblemPart } from '../types';
import { BaseLinks, BookList, Chem, Chip, DataTable, Empty, Fold, Panel, SourceLine, ZoomImage, openBase, useProblemProgress } from '../ui';

// One problem: the statement first, the answer begun kept as it is typed, the help opened in its order (Санамж 1, Санамж 2,
// Алхамчилсан бодолт, Түгээмэл алдаа, Шалгалтын зөвлөмж), the student's own status and mistakes, and the way to the base
// lesson and back. Only a problem checked for use is shown to a student.

const SOLUTION_LABEL: Record<'source' | 'site' | 'teacher', string> = {
  source: 'Эх бодолт',
  site: 'Сайтын тайлбар (эх шалгуурт тулгуурласан)',
  teacher: 'Багшийн нэмэлт тайлбар'
};

const PartAnswer: React.FC<{ problem: Problem; part: ProblemPart; locked?: boolean }> = ({ problem, part, locked }) => {
  const progress = useProblemProgress(problem.id);
  const [reveal, setReveal] = useState(false);
  const value = progress.answers[part.id] ?? '';
  const unit = progress.answers[`${part.id}#unit`] ?? '';
  const result = progress.results[part.id];
  const a = part.answer;

  const typed = (key: string, v: string) =>
    saveProgress(problem.id, p => {
      const results = { ...p.results };
      if (key === part.id || key === `${part.id}#unit`) delete results[part.id];
      return { ...p, answers: { ...p.answers, [key]: v }, results };
    });

  const [note, setNote] = useState('');
  const check = () => {
    if (!a || a.kind !== 'numeric') return;
    const v = checkNumeric(a, value, unit);
    const right = v.readable && v.valueOk && v.unitOk;
    setNote(
      !v.readable
        ? 'Тоог уншиж чадсангүй: зөвхөн тоогоо бичээрэй (жишээ нь 1.86 эсвэл 4.8·10^3).'
        : right
          ? ''
          : v.valueOk && !v.unitOk
            ? unit.trim()
              ? 'Тоо зөв, нэгж нь өөр байна. Нэгжээ шалгаарай.'
              : 'Тоо зөв. Нэгжээ бичээрэй.'
            : 'Одоохондоо зөрж байна. Алхамаа шалгаад дахин оролдоорой.'
    );
    saveProgress(problem.id, p => ({ ...p, results: { ...p.results, [part.id]: right ? 'right' : 'wrong' } }));
  };

  const inputCls = 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100';
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <p className="text-sm text-slate-900">
        <span className="font-bold">{part.id}) </span>
        <Chem text={part.prompt} />
        {part.points !== undefined && <span className="ml-1 text-xs font-semibold text-slate-500">({part.points} оноо)</span>}
      </p>
      {a?.kind === 'numeric' && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-xs font-semibold text-slate-600">
            Тоо
            <input inputMode="decimal" value={value} disabled={locked} onChange={e => typed(part.id, e.target.value)} className={`${inputCls} w-36`} aria-label={`${part.id}-ийн тоон хариу`} />
          </label>
          {a.unit && (
            <label className="flex flex-col text-xs font-semibold text-slate-600">
              Нэгж
              <input value={unit} disabled={locked} onChange={e => typed(`${part.id}#unit`, e.target.value)} placeholder="жишээ нь г/л" className={`${inputCls} w-32`} aria-label={`${part.id}-ийн нэгж`} />
            </label>
          )}
          <button type="button" disabled={locked || !value.trim()} onClick={check} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            Шалгах
          </button>
          {result === 'right' && (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Зөв</span>
          )}
          {result === 'wrong' && (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-rose-700"><XCircle className="h-4 w-4" aria-hidden="true" /> Дахин шалга</span>
          )}
        </div>
      )}
      {a?.kind === 'numeric' && note && <p className="mt-1 text-xs text-slate-700">{note}</p>}
      {a?.kind === 'numeric' && <p className="mt-1 text-[11px] text-slate-500">Зөвшөөрөх зөрүү ±{Math.round(a.relTolerance * 1000) / 10} %. Таслал эсвэл цэгээр бутархай бичиж болно.</p>}
      {(a?.kind === 'self' || !a) && (
        <div className="mt-2 space-y-2">
          <textarea value={value} disabled={locked} onChange={e => typed(part.id, e.target.value)} rows={2} placeholder="Хариу, тэгшитгэлээ энд бичээрэй" className={`${inputCls} w-full`} aria-label={`${part.id}-ийн хариу`} />
          {a?.kind === 'self' ? (
            !reveal ? (
              <button type="button" disabled={locked} onClick={() => setReveal(true)} className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 disabled:opacity-40">
                Жишиг хариутай харьцуулах
              </button>
            ) : (
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm">
                <p className="text-xs font-bold text-sky-900">Эх хариу</p>
                <p className="mt-0.5 text-slate-900"><Chem text={a.model} /></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(['self-right', 'self-wrong'] as const).map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => saveProgress(problem.id, p => ({ ...p, results: { ...p.results, [part.id]: r } }))}
                      aria-pressed={result === r}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${result === r ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-800'}`}
                    >
                      {r === 'self-right' ? 'Миний хариу тохирч байна' : 'Миний хариу зөрж байна'}
                    </button>
                  ))}
                </div>
              </div>
            )
          ) : (
            <p className="text-xs text-slate-600">Энэ хэсгийг сайт шалгахгүй: хариугаа эх шалгууртай харьцуулах эсвэл багшдаа үзүүлээрэй.</p>
          )}
        </div>
      )}
    </li>
  );
};

export const ProblemView: React.FC<{ id: string }> = ({ id }) => {
  const problem = problemById(id);
  const { user } = useAuthUser();
  const teacher = isTeacher(user);
  const progress = useProblemProgress(id);

  // The problem opened is the one to come back to; a way back from a Cambridge page to this problem is used up
  useEffect(() => {
    if (!problem) return;
    saveLast(problem.id);
    if (readOlympiadReturn()?.problemId === problem.id) clearOlympiadReturn();
  }, [problem]);

  const back = <a href={href('topics', readFilters() as Record<string, string | undefined>)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Сэдэв ба бодлого</a>;

  if (!problem) {
    return (
      <div className="space-y-4">
        {back}
        <Empty>Ийм бодлого олдсонгүй. Холбоос хуучирсан байж магадгүй: «Сэдэв ба бодлого»-оос хайгаарай.</Empty>
      </div>
    );
  }

  if (problem.status !== 'ready' && !teacher) {
    return (
      <div className="space-y-4">
        {back}
        <Panel>
          <h1 className="text-xl font-extrabold text-slate-900"><Chem text={problem.title} /></h1>
          <div className="mt-1"><SourceLine problem={problem} /></div>
          <p className="mt-3 text-sm text-slate-700">
            Энэ бодлого «{labelOf(RECORD_STATUSES, problem.status)}» шатанд байна. Багш шалгаж баталсны дараа дасгалд нээгдэнэ.
          </p>
        </Panel>
      </div>
    );
  }

  const numericParts = problem.parts.filter(p => p.answer?.kind === 'numeric');
  const solvedAlone = progress.hints === 0 && numericParts.length > 0 && numericParts.every(p => progress.results[p.id] === 'right');
  const opened = solvedAlone ? 5 : progress.hints;
  const openStep = (n: number) =>
    saveProgress(problem.id, p => ({ ...p, hints: solvedAlone ? p.hints : Math.max(p.hints, n), solutionOpened: p.solutionOpened || n >= 3 }));
  const lockedNote = (prev: string) => `Эхлээд «${prev}»-г нээ`;

  const setStatus = (status: SelfStatus) =>
    saveProgress(problem.id, p => ({ ...p, status, reviewDue: status !== 'independent' }));
  const toggleError = (tag: ErrorTag) =>
    saveProgress(problem.id, p => ({ ...p, errors: p.errors.includes(tag) ? p.errors.filter(e => e !== tag) : [...p.errors, tag] }));
  const restart = () => saveProgress(problem.id, p => ({ ...p, hints: 0, solutionOpened: false, answers: {}, results: {} }));

  const backTo = { problemId: problem.id, title: problem.title };
  const lesson = lessonFor(problem.topic);
  const s = problem.solution;

  return (
    <article className="space-y-5">
      {back}

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {problem.origin === 'practice' ? (
            <Chip tone="border-violet-300 bg-violet-50 text-violet-800">Нэмэлт дадлага</Chip>
          ) : (
            <Chip tone="border-amber-300 bg-amber-50 text-amber-900">Олимпиадын эх бодлого</Chip>
          )}
          <a href={href(`topic/${problem.topic}`)}><Chip tone="border-slate-300 bg-white text-slate-800 underline">{labelOf(TOPICS, problem.topic)}</Chip></a>
          {problem.extraTopics.map(t => <Chip key={t}>{labelOf(TOPICS, t)}</Chip>)}
          <Chip>{labelOf(PROBLEM_TYPES, problem.type)}</Chip>
          <Chip title={LEVELS.find(l => l.id === problem.level)?.note}>{labelOf(LEVELS, problem.level)}</Chip>
        </div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"><Chem text={problem.title} /></h1>
        <SourceLine problem={problem} />
        {(problem.sourceGrade || problem.sourcePoints !== undefined) && (
          <p className="text-xs text-slate-700">
            Эх баримтын зэрэглэл, оноо: {[problem.sourceGrade, problem.sourcePoints !== undefined ? `${problem.sourcePoints} оноо` : ''].filter(Boolean).join(' · ')}
            <span className="text-slate-500"> (сайтын түвшин «{labelOf(LEVELS, problem.level)}»-аас тусдаа)</span>
          </p>
        )}
      </header>

      {teacher && (
        <Panel className="border-slate-300 bg-slate-50">
          <p className="text-xs font-bold uppercase text-slate-600">Багшид · {labelOf(RECORD_STATUSES, problem.status)}</p>
          {problem.readingNotes?.length ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-800">
              {problem.readingNotes.map((n, i) => <li key={i}><Chem text={n} /></li>)}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-700">Уншилтын эргэлзээтэй зүйл тэмдэглэгдээгүй.</p>
          )}
          {problem.sources.length > 0 && (
            <p className="mt-2 text-xs text-slate-600">
              Файлын хавтас: {[...new Set(problem.sources.map(x => SOURCE_FILES.find(f => f.id === x.fileId)?.folder).filter(Boolean))].join('; ')}
            </p>
          )}
        </Panel>
      )}

      <Panel className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Бодлогын нөхцөл</h2>
        {problem.statement.map((para, i) => (
          <p key={i} className="text-[15px] leading-relaxed text-slate-900"><Chem text={para} /></p>
        ))}
        {problem.data?.length ? (
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">Өгөгдөл</p>
            <ul className="mt-1 space-y-0.5 text-sm text-slate-800">
              {problem.data.map((d, i) => <li key={i}><Chem text={d} /></li>)}
            </ul>
          </div>
        ) : null}
        {problem.table && <DataTable caption={problem.table.caption} head={problem.table.head} rows={problem.table.rows} />}
        {problem.figures?.map((f, i) => <ZoomImage key={i} src={f.src} caption={f.caption} />)}
      </Panel>

      <section aria-label="Даалгавар" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Даалгавар</h2>
          {(progress.reviewDue || Object.keys(progress.answers).length > 0) && (
            <button type="button" onClick={restart} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Дахин бодож эхлэх (бодолт хаагдана)
            </button>
          )}
        </div>
        <p className="text-xs text-slate-600">Бичсэн хариу энэ хөтөчид хадгалагдана: Кэмбрижийн хичээл үзээд буцахад хэвээр байна.</p>
        <ol className="space-y-2">
          {problem.parts.map(part => <PartAnswer key={part.id} problem={problem} part={part} />)}
        </ol>
      </section>

      <section aria-label="Тусламж" className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Тусламж — дарааллаар нээгдэнэ</h2>
        {solvedAlone && <p className="text-xs font-semibold text-emerald-800">Тоон хариугаа бие дааж зөв бодсон тул бүх хэсэг нээлттэй.</p>}
        <Fold title="Санамж 1" summary="Санаа, чиглэл" tone="amber" onOpen={() => openStep(1)}>
          <p><Chem text={problem.hints[0]} /></p>
        </Fold>
        <Fold title="Санамж 2" summary="Эхний тэгшитгэл, харьцаа" tone="amber" locked={opened < 1} lockedNote={lockedNote('Санамж 1')} onOpen={() => openStep(2)}>
          <p><Chem text={problem.hints[1]} /></p>
        </Fold>
        {s && (
          <Fold title="Алхамчилсан бодолт" summary={SOLUTION_LABEL[s.origin]} tone="sky" locked={opened < 2} lockedNote={lockedNote('Санамж 2')} onOpen={() => openStep(3)}>
            <p className="text-xs font-bold text-sky-900">{SOLUTION_LABEL[s.origin]}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs font-bold text-slate-600">Өгөгдсөн</p>
                <ul className="mt-1 space-y-0.5">{s.given.map((g, i) => <li key={i}><Chem text={g} /></li>)}</ul>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs font-bold text-slate-600">Олох</p>
                <p className="mt-1"><Chem text={s.find} /></p>
              </div>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-slate-600">Арга сонгосон үндэслэл</p>
              <p className="mt-1"><Chem text={s.method} /></p>
            </div>
            <div className="overflow-x-auto rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-slate-600">Урвалын тэгшитгэл, хамаарал</p>
              <p className="mt-1 font-medium"><Chem text={s.relation} /></p>
            </div>
            <ol className="space-y-2">
              {s.steps.map((st, i) => (
                <li key={i} className="rounded-xl border border-sky-100 bg-white p-3">
                  <p className="overflow-x-auto font-medium text-slate-900"><span className="mr-1 font-bold text-sky-800">{i + 1}.</span><Chem text={st.work} /></p>
                  <p className="mt-1 text-xs text-slate-700"><span className="font-bold text-sky-800">Яагаад? </span><Chem text={st.why} /></p>
                </li>
              ))}
            </ol>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-bold text-emerald-900">Нэгжтэй эцсийн хариу</p>
              <p className="mt-1 font-semibold"><Chem text={s.final} /></p>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-slate-600">Хариугаа шалгах арга</p>
              <p className="mt-1"><Chem text={s.check} /></p>
            </div>
            {s.alternative && (
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs font-bold text-slate-600">Өөр арга (багш шалгасан)</p>
                <p className="mt-1"><Chem text={s.alternative} /></p>
              </div>
            )}
          </Fold>
        )}
        <Fold title="Түгээмэл алдаа" summary={`${problem.mistakes.length} алдаа`} tone="rose" locked={opened < 3} lockedNote={lockedNote('Алхамчилсан бодолт')} onOpen={() => openStep(4)}>
          <ul className="list-disc space-y-1 pl-5">{problem.mistakes.map((m, i) => <li key={i}><Chem text={m} /></li>)}</ul>
        </Fold>
        <Fold title="Шалгалтын зөвлөмж" summary="Энэ бодлогод хийх нэг алхам" tone="emerald" locked={opened < 4} lockedNote={lockedNote('Түгээмэл алдаа')} onOpen={() => openStep(5)}>
          <p><Chem text={problem.examTip} /></p>
        </Fold>
        {(problem.sourceAnswer || problem.markScheme?.length || problem.teacherMarking?.length) && (
          <Fold title="Эх хариу ба онооны шалгуур" summary="Олимпиадын эх баримтаас, үгчлэн" locked={opened < 3} lockedNote={lockedNote('Алхамчилсан бодолт')}>
            {problem.sourceAnswer && (
              <div>
                <p className="text-xs font-bold text-slate-600">Эх хариу</p>
                <p className="mt-0.5"><Chem text={problem.sourceAnswer} /></p>
              </div>
            )}
            {problem.markScheme?.length ? (
              <div className="overflow-x-auto">
                <p className="text-xs font-bold text-slate-600">Эх шалгуурын онооны задаргаа</p>
                <table className="mt-1 min-w-full text-sm">
                  <tbody>
                    {problem.markScheme.map((m, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-1 pr-3"><Chem text={m.step} /></td>
                        <td className="whitespace-nowrap py-1 text-right font-semibold">{m.points}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="py-1 pr-3 font-bold">Нийт</td>
                      <td className="py-1 text-right font-bold">{Math.round(problem.markScheme.reduce((n, m) => n + m.points, 0) * 100) / 100}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : null}
            {problem.teacherMarking?.length ? (
              <div>
                <p className="text-xs font-bold text-slate-600">Багшийн нэмэлт шалгуур</p>
                <ul className="mt-1 list-disc pl-5">{problem.teacherMarking.map((m, i) => <li key={i}><Chem text={m.step} /> — {m.points}</li>)}</ul>
              </div>
            ) : null}
            {problem.readingNotes?.length ? (
              <p className="text-xs text-slate-600">Эх шалгуурын зарим дунд утга бага зэрэг зөрүүтэй (дугуйлалт, бичгийн алдаа); сайтын шалгалт ±1–3 %-ийг зөв гэж үздэг.</p>
            ) : null}
          </Fold>
        )}
        {problem.extraIdea && (
          <Fold title="Олимпиадын нэмэлт ойлголт" summary="Үндсэн хөтөлбөрөөс давсан санаа" tone="violet" locked={opened < 3} lockedNote={lockedNote('Алхамчилсан бодолт')}>
            <p><Chem text={problem.extraIdea} /></p>
          </Fold>
        )}
      </section>

      <Panel className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Миний тэмдэглэл</h2>
        <div className="flex flex-wrap gap-2">
          {SELF_STATUSES.map(st => {
            const disabled = st.id === 'independent' && progress.hints > 0;
            return (
              <button
                key={st.id}
                type="button"
                disabled={disabled}
                title={disabled ? 'Санамж нээсэн тул «Санамжтай бодсон» гэж тэмдэглэнэ' : undefined}
                onClick={() => setStatus(st.id)}
                aria-pressed={progress.status === st.id}
                className={`rounded-xl border px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${progress.status === st.id ? st.tone : 'border-slate-300 bg-white text-slate-700'}`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
        {progress.reviewDue && <p className="text-xs text-slate-700">Энэ бодлого «Миний бэлтгэл»-ийн давтах жагсаалтад бодолт нь хаалттайгаар эргэж гарна.</p>}
        <div>
          <p className="text-sm font-semibold text-slate-800">Алдаа хаана гарсан бэ?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ERROR_TAGS.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleError(t.id)}
                aria-pressed={progress.errors.includes(t.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${progress.errors.includes(t.id) ? 'border-rose-400 bg-rose-100 text-rose-900' : 'border-slate-300 bg-white text-slate-700'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {progress.errors.length > 0 && (
            <ul className="mt-3 space-y-2">
              {progress.errors.map(tag => {
                const info = ERROR_TAGS.find(t => t.id === tag)!;
                const next = nextFor(problem, tag);
                return (
                  <li key={tag} className="rounded-xl border border-rose-100 bg-rose-50/60 p-3 text-sm">
                    <span className="font-bold text-rose-900">{info.label}: </span>
                    {info.next}
                    {next && (
                      <span className="mt-1 block">
                        Дараагийн дасгал:{' '}
                        {next.path ? (
                          <a href={href(next.path)} className="font-semibold text-amber-800 underline"><Chem text={next.label} /></a>
                        ) : next.base ? (
                          <button type="button" onClick={() => openBase(next.base!, backTo)} className="font-semibold text-sky-800 underline"><Chem text={next.label} /></button>
                        ) : null}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>

      {problem.base.length > 0 && (
        <Panel className="space-y-2 border-sky-200 bg-sky-50/50">
          <h2 className="text-base font-bold text-slate-900">Суурь ойлголтоо давтах</h2>
          <p className="text-xs text-slate-700">Кэмбрижийн хичээл, тооцооны хуудас нээгдэнэ. Дээд талд нь «Олимпиадын бодлого руу буцах» товч гарч, энэ бодлого бичсэн хариутайгаа хэвээр нээгдэнэ.</p>
          <BaseLinks links={problem.base} back={backTo} />
        </Panel>
      )}

      {problem.books?.length ? (
        <Fold title="Номын холбоос" summary="Сурах бичиг, багшийн ном, Coursebook — бүлэг, хуудсыг номноос шалгасан">
          <BookList books={problem.books} />
        </Fold>
      ) : null}

      {lesson && (
        <p className="text-sm">
          <a href={href(`topic/${problem.topic}`)} className="font-semibold text-amber-800 underline">«{labelOf(TOPICS, problem.topic)}» сэдвийн хичээл</a> — өмнөх мэдлэг, товч онол, ижил аргаар бодох дасгал.
        </p>
      )}
    </article>
  );
};
