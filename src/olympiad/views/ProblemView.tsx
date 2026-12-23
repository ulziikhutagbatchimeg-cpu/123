import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { isTeacher, useAuthUser } from '../../lib/cloud';
import { clearOlympiadReturn, readOlympiadReturn } from '../../lib/levelSites';
import { ERROR_TAGS, LEVELS, PROBLEM_TYPES, RECORD_STATUSES, SELF_STATUSES, TOPICS, labelOf, nameOf, type ErrorTag, type SelfStatus } from '../taxonomy';
import { readFilters, saveLast, saveProgress } from '../progress';
import { checkNumeric, lessonFor, nextFor, problemById, problemLang } from '../bank';
import { SOURCE_FILES } from '../data/catalogue';
import { href } from '../router';
import { T, getLang, tr } from '../i18n';
import type { Problem, ProblemPart } from '../types';
import { BaseLinks, BookList, Chem, Chip, DataTable, Empty, Fold, GuideLinks, Panel, SourceLine, ZoomImage, openBase, useProblemProgress } from '../ui';

// One problem: the statement first, the answer begun kept as it is typed, the help opened in its order (Санамж 1, Санамж 2,
// Алхамчилсан бодолт, Түгээмэл алдаа, Шалгалтын зөвлөмж), the student's own status and mistakes, and the way to the base
// lesson and back. A problem not yet checked by the teacher opens too, and says so; one with only its source registered
// stays closed. A problem cut from the archive's text has no hints yet: only the help it has is shown, each part opening
// after the one before it that exists.

const solutionLabel = (origin: 'source' | 'site' | 'teacher') =>
  ({
    source: tr('Эх бодолт', 'Source solution'),
    site: tr('Сайтын тайлбар (эх шалгуурт тулгуурласан)', "The site's explanation (based on the source mark scheme)"),
    teacher: tr('Багшийн нэмэлт тайлбар', "The teacher's explanation")
  })[origin];

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// A multiple-choice question's answers as buttons: the choice is kept like a typed answer. The archive has no key for these
// tests, so the site does not mark them.
const ChoiceAnswer: React.FC<{ problem: Problem; part: ProblemPart; options: string[] }> = ({ problem, part, options }) => {
  const progress = useProblemProgress(problem.id);
  const chosen = progress.answers[part.id] ?? '';
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <p className="text-sm font-semibold text-slate-900"><Chem text={part.prompt} /></p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((o, i) => {
          const letter = LETTERS[i] ?? String(i + 1);
          const text = o.replace(/^\s*[A-FА-Еa-fа-е]\s*[.)]\s*/u, '');
          return (
            <button
              key={i}
              type="button"
              onClick={() => saveProgress(problem.id, p => ({ ...p, answers: { ...p.answers, [part.id]: chosen === letter ? '' : letter } }))}
              aria-pressed={chosen === letter}
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-sm ${chosen === letter ? 'border-amber-500 bg-amber-50 font-semibold text-amber-950' : 'border-slate-200 bg-white text-slate-800 hover:border-amber-300'}`}
            >
              <span className="font-bold">{letter}.</span>
              <span><Chem text={text} /></span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-600">
        {tr(
          'Энэ тестийн хариултын түлхүүр архивт алга: сонголтоо багшдаа шалгуулаарай.',
          "The archive has no answer key for this test: ask your teacher to check your choice."
        )}
      </p>
    </li>
  );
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
        ? tr('Тоог уншиж чадсангүй: зөвхөн тоогоо бичээрэй (жишээ нь 1.86 эсвэл 4.8·10^3).', 'The number could not be read: type the number only (for example 1.86 or 4.8·10^3).')
        : right
          ? ''
          : v.valueOk && !v.unitOk
            ? unit.trim()
              ? tr('Тоо зөв, нэгж нь өөр байна. Нэгжээ шалгаарай.', 'The number is right, the unit is not. Check your unit.')
              : tr('Тоо зөв. Нэгжээ бичээрэй.', 'The number is right. Add the unit.')
            : tr('Одоохондоо зөрж байна. Алхамаа шалгаад дахин оролдоорой.', 'Not yet. Check your steps and try again.')
    );
    saveProgress(problem.id, p => ({ ...p, results: { ...p.results, [part.id]: right ? 'right' : 'wrong' } }));
  };

  const inputCls = 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100';
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <p className="text-sm text-slate-900">
        <span className="font-bold">{part.id}) </span>
        <Chem text={part.prompt} />
        {part.points !== undefined && <span className="ml-1 text-xs font-semibold text-slate-500">({part.points} {tr('оноо', 'points')})</span>}
      </p>
      {a?.kind === 'numeric' && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-xs font-semibold text-slate-600">
            {tr('Тоо', 'Number')}
            <input inputMode="decimal" value={value} disabled={locked} onChange={e => typed(part.id, e.target.value)} className={`${inputCls} w-36`} aria-label={tr(`${part.id}-ийн тоон хариу`, `Number answer to ${part.id}`)} />
          </label>
          {a.unit && (
            <label className="flex flex-col text-xs font-semibold text-slate-600">
              {tr('Нэгж', 'Unit')}
              <input value={unit} disabled={locked} onChange={e => typed(`${part.id}#unit`, e.target.value)} placeholder={tr('жишээ нь г/л', 'for example g/l')} className={`${inputCls} w-32`} aria-label={tr(`${part.id}-ийн нэгж`, `Unit of ${part.id}`)} />
            </label>
          )}
          <button type="button" disabled={locked || !value.trim()} onClick={check} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            {tr('Шалгах', 'Check')}
          </button>
          {result === 'right' && (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {tr('Зөв', 'Right')}</span>
          )}
          {result === 'wrong' && (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-rose-700"><XCircle className="h-4 w-4" aria-hidden="true" /> {tr('Дахин шалга', 'Check again')}</span>
          )}
        </div>
      )}
      {a?.kind === 'numeric' && note && <p className="mt-1 text-xs text-slate-700">{note}</p>}
      {a?.kind === 'numeric' && (
        <p className="mt-1 text-[11px] text-slate-500">
          {tr(
            `Зөвшөөрөх зөрүү ±${Math.round(a.relTolerance * 1000) / 10} %. Таслал эсвэл цэгээр бутархай бичиж болно.`,
            `Allowed difference ±${Math.round(a.relTolerance * 1000) / 10} %. A comma or a point for the decimals.`
          )}
        </p>
      )}
      {(a?.kind === 'self' || !a) && (
        <div className="mt-2 space-y-2">
          <textarea value={value} disabled={locked} onChange={e => typed(part.id, e.target.value)} rows={2} placeholder={tr('Хариу, тэгшитгэлээ энд бичээрэй', 'Write your answer and equations here')} className={`${inputCls} w-full`} aria-label={tr(`${part.id}-ийн хариу`, `Answer to ${part.id}`)} />
          {a?.kind === 'self' ? (
            !reveal ? (
              <button type="button" disabled={locked} onClick={() => setReveal(true)} className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 disabled:opacity-40">
                {tr('Жишиг хариутай харьцуулах', 'Compare with the model answer')}
              </button>
            ) : (
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm">
                <p className="text-xs font-bold text-sky-900">{tr('Эх хариу', 'Source answer')}</p>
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
                      {r === 'self-right' ? tr('Миний хариу тохирч байна', 'My answer matches') : tr('Миний хариу зөрж байна', 'My answer differs')}
                    </button>
                  ))}
                </div>
              </div>
            )
          ) : (
            <p className="text-xs text-slate-600">
              {tr('Энэ хэсгийг сайт шалгахгүй: хариугаа эх шалгууртай харьцуулах эсвэл багшдаа үзүүлээрэй.', 'The site does not mark this part: compare your answer with the source solution or show it to your teacher.')}
            </p>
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

  const back = (
    <a href={href('topics', readFilters() as Record<string, string | undefined>)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {tr('Сэдэв ба бодлого', 'Topics and problems')}
    </a>
  );

  if (!problem) {
    return (
      <div className="space-y-4">
        {back}
        <Empty>{tr('Ийм бодлого олдсонгүй. Холбоос хуучирсан байж магадгүй: «Сэдэв ба бодлого»-оос хайгаарай.', 'No such problem. The link may be old: search in «Topics and problems».')}</Empty>
      </div>
    );
  }

  if (problem.status === 'registered' && !teacher) {
    return (
      <div className="space-y-4">
        {back}
        <Panel>
          <h1 className="text-xl font-extrabold text-slate-900"><Chem text={problem.title} /></h1>
          <div className="mt-1"><SourceLine problem={problem} /></div>
          <p className="mt-3 text-sm text-slate-700">
            {tr(
              `Энэ бодлого «${labelOf(RECORD_STATUSES, problem.status)}» шатанд байна. Багш текстийг нь оруулж шалгасны дараа нээгдэнэ.`,
              `This problem is at the stage «${labelOf(RECORD_STATUSES, problem.status)}». It opens once the teacher has entered and checked its text.`
            )}
          </p>
        </Panel>
      </div>
    );
  }

  // The help this problem has, in its order; each part opens after the one before it that exists
  const has = {
    1: !!problem.hints[0],
    2: !!problem.hints[1],
    3: !!problem.solution,
    4: problem.mistakes.length > 0,
    5: !!problem.examTip
  } as Record<number, boolean>;
  const before = (n: number) => [1, 2, 3, 4, 5].filter(k => k < n && has[k]).pop() ?? 0;
  const anyHelp = [1, 2, 3, 4, 5].some(k => has[k]);

  const numericParts = problem.parts.filter(p => p.answer?.kind === 'numeric');
  const solvedAlone = progress.hints === 0 && numericParts.length > 0 && numericParts.every(p => progress.results[p.id] === 'right');
  const opened = solvedAlone ? 5 : progress.hints;
  const locked = (n: number) => opened < before(n);
  const openStep = (n: number) =>
    saveProgress(problem.id, p => ({ ...p, hints: solvedAlone ? p.hints : Math.max(p.hints, n), solutionOpened: p.solutionOpened || n >= 3 }));
  const names: Record<number, string> = {
    1: tr('Санамж 1', 'Hint 1'),
    2: tr('Санамж 2', 'Hint 2'),
    3: tr('Алхамчилсан бодолт', 'Worked solution'),
    4: tr('Түгээмэл алдаа', 'Common mistakes'),
    5: tr('Шалгалтын зөвлөмж', 'Exam tip')
  };
  const lockedNote = (n: number) => tr(`Эхлээд «${names[before(n)]}»-г нээ`, `Open «${names[before(n)]}» first`);

  const setStatus = (status: SelfStatus) => saveProgress(problem.id, p => ({ ...p, status, reviewDue: status !== 'independent' }));
  const toggleError = (tag: ErrorTag) =>
    saveProgress(problem.id, p => ({ ...p, errors: p.errors.includes(tag) ? p.errors.filter(e => e !== tag) : [...p.errors, tag] }));
  const restart = () => saveProgress(problem.id, p => ({ ...p, hints: 0, solutionOpened: false, answers: {}, results: {} }));

  const backTo = { problemId: problem.id, title: problem.title };
  const lesson = lessonFor(problem.topic);
  const s = problem.solution;
  const textLang = problemLang(problem);
  const sourceFold = !!(problem.sourceAnswer || problem.markScheme?.length || problem.teacherMarking?.length);
  // The source's answer opens with the worked solution: after it when there is one, else after the hints there are
  const sourceAfter = before(4) >= 3 ? 4 : 3;
  const choice = problem.options && problem.options.length > 1;
  const teacherFolders = [...new Set(problem.sources.map(x => SOURCE_FILES.find(f => f.id === x.fileId)?.folder).filter(Boolean))];

  return (
    <article className="space-y-5">
      {back}

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {problem.origin === 'practice' ? (
            <Chip tone="border-violet-300 bg-violet-50 text-violet-800">{tr('Нэмэлт дадлага', 'Extra practice')}</Chip>
          ) : (
            <Chip tone="border-amber-300 bg-amber-50 text-amber-900">{choice ? tr('Олимпиадын сонгох асуулт', 'Olympiad multiple choice') : tr('Олимпиадын эх бодлого', 'Olympiad source problem')}</Chip>
          )}
          <a href={href(`topic/${problem.topic}`)}><Chip tone="border-slate-300 bg-white text-slate-800 underline">{labelOf(TOPICS, problem.topic)}</Chip></a>
          {problem.extraTopics.map(t => <Chip key={t}>{labelOf(TOPICS, t)}</Chip>)}
          <Chip>{labelOf(PROBLEM_TYPES, problem.type)}</Chip>
          <Chip title={(() => { const l = LEVELS.find(x => x.id === problem.level); return l ? tr(l.note, l.noteEn) : undefined; })()}>{labelOf(LEVELS, problem.level)}</Chip>
        </div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl" lang={textLang}><Chem text={problem.title} /></h1>
        <SourceLine problem={problem} />
        {(problem.sourceGrade || problem.sourcePoints !== undefined) && (
          <p className="text-xs text-slate-700">
            {tr('Эх баримтын зэрэглэл, оноо', 'Source level and points')}:{' '}
            {[problem.sourceGrade, problem.sourcePoints !== undefined ? `${problem.sourcePoints} ${tr('оноо', 'points')}` : ''].filter(Boolean).join(' · ')}
            <span className="text-slate-500"> ({tr(`сайтын түвшин «${labelOf(LEVELS, problem.level)}»-аас тусдаа`, `apart from the site's level «${labelOf(LEVELS, problem.level)}»`)})</span>
          </p>
        )}
        <GuideLinks topics={[problem.topic, ...problem.extraTopics]} />
      </header>

      {problem.status !== 'ready' && (
        <Panel className="border-slate-300 bg-slate-50">
          <p className="text-sm text-slate-800">
            {problem.imported ? (
              <T
                block
                mn="Энэ бодлогын текстийг архивын файлаас автоматаар уншсан, багш хараахан нягтлаагүй. Томьёоны индекс, хүснэгт, зураг дутуу байж болно: эргэлзвэл эх цаасаар нь шалгаарай. Сэдэв, төрөл, түвшинг сайт үгээр нь таамагласан."
                en="The text of this problem was read automatically from the archive file and the teacher has not checked it yet. Formula subscripts, tables and figures may be missing: if in doubt, check the source paper. The topic, kind and level are the site's guess from its words."
              />
            ) : (
              <T block mn="Энэ бодлогыг багш хараахан баталгаажуулаагүй байна." en="The teacher has not confirmed this problem yet." />
            )}
          </p>
        </Panel>
      )}

      {teacher && (
        <Panel className="border-slate-300 bg-slate-50">
          <p className="text-xs font-bold uppercase text-slate-600">{tr('Багшид', 'For the teacher')} · {labelOf(RECORD_STATUSES, problem.status)}</p>
          {problem.readingNotes?.length ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-800">
              {problem.readingNotes.map((n, i) => <li key={i}><Chem text={n} /></li>)}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-700">{tr('Уншилтын эргэлзээтэй зүйл тэмдэглэгдээгүй.', 'No doubtful readings noted.')}</p>
          )}
          {(teacherFolders.length > 0 || problem.imported) && (
            <p className="mt-2 text-xs text-slate-600">
              {tr('Файлын хавтас', 'File folder')}: {problem.imported ? problem.imported.folder : teacherFolders.join('; ')}
            </p>
          )}
        </Panel>
      )}

      <Panel className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">{tr('Бодлогын нөхцөл', 'The problem')}</h2>
        {getLang() === 'en' && textLang === 'mn' && (
          <p className="text-xs text-slate-500">The problem is shown in Mongolian, as in the source paper.</p>
        )}
        <div lang={textLang} className="space-y-3">
          {problem.statement.map((para, i) => (
            <p key={i} className="text-[15px] leading-relaxed text-slate-900"><Chem text={para} /></p>
          ))}
        </div>
        {problem.data?.length ? (
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">{tr('Өгөгдөл', 'Data')}</p>
            <ul className="mt-1 space-y-0.5 text-sm text-slate-800">
              {problem.data.map((d, i) => <li key={i}><Chem text={d} /></li>)}
            </ul>
          </div>
        ) : null}
        {problem.table && <DataTable caption={problem.table.caption} head={problem.table.head} rows={problem.table.rows} />}
        {problem.figures?.map((f, i) => <ZoomImage key={i} src={f.src} caption={f.caption} />)}
      </Panel>

      <section aria-label={tr('Даалгавар', 'Tasks')} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">{choice ? tr('Хариулт', 'Answer') : tr('Даалгавар', 'Tasks')}</h2>
          {(progress.reviewDue || Object.keys(progress.answers).length > 0) && (
            <button type="button" onClick={restart} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {tr('Дахин бодож эхлэх (бодолт хаагдана)', 'Start again (the solution closes)')}
            </button>
          )}
        </div>
        <p className="text-xs text-slate-600">{tr('Бичсэн хариу энэ хөтөчид хадгалагдана: Кэмбрижийн хичээл үзээд буцахад хэвээр байна.', 'Your answers are kept in this browser: they are still here when you come back from a Cambridge lesson.')}</p>
        <ol className="space-y-2" lang={textLang}>
          {choice
            ? problem.parts.slice(0, 1).map(part => <ChoiceAnswer key={part.id} problem={problem} part={part} options={problem.options!} />)
            : problem.parts.map(part => <PartAnswer key={part.id} problem={problem} part={part} />)}
        </ol>
      </section>

      <section aria-label={tr('Тусламж', 'Help')} className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">
          {anyHelp ? tr('Тусламж — дарааллаар нээгдэнэ', 'Help — opens in order') : sourceFold ? tr('Эх бодолт', 'Source solution') : tr('Тусламж', 'Help')}
        </h2>
        {!anyHelp && !sourceFold && (
          <p className="text-sm text-slate-700">
            {tr('Энэ бодлогод санамж, бодолт хараахан бичигдээгүй. Хариугаа багшдаа үзүүлээрэй.', 'No hints or solution have been written for this problem yet. Show your answer to your teacher.')}
          </p>
        )}
        {solvedAlone && anyHelp && <p className="text-xs font-semibold text-emerald-800">{tr('Тоон хариугаа бие дааж зөв бодсон тул бүх хэсэг нээлттэй.', 'You solved the number answers on your own, so every part is open.')}</p>}
        {has[1] && (
          <Fold title={names[1]} summary={tr('Санаа, чиглэл', 'The idea, the direction')} tone="amber" onOpen={() => openStep(1)}>
            <p><Chem text={problem.hints[0]} /></p>
          </Fold>
        )}
        {has[2] && (
          <Fold title={names[2]} summary={tr('Эхний тэгшитгэл, харьцаа', 'The first equation or ratio')} tone="amber" locked={locked(2)} lockedNote={lockedNote(2)} onOpen={() => openStep(2)}>
            <p><Chem text={problem.hints[1]} /></p>
          </Fold>
        )}
        {s && (
          <Fold title={names[3]} summary={solutionLabel(s.origin)} tone="sky" locked={locked(3)} lockedNote={lockedNote(3)} onOpen={() => openStep(3)}>
            <p className="text-xs font-bold text-sky-900">{solutionLabel(s.origin)}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs font-bold text-slate-600">{tr('Өгөгдсөн', 'Given')}</p>
                <ul className="mt-1 space-y-0.5">{s.given.map((g, i) => <li key={i}><Chem text={g} /></li>)}</ul>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs font-bold text-slate-600">{tr('Олох', 'Find')}</p>
                <p className="mt-1"><Chem text={s.find} /></p>
              </div>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-slate-600">{tr('Арга сонгосон үндэслэл', 'Why this method')}</p>
              <p className="mt-1"><Chem text={s.method} /></p>
            </div>
            <div className="overflow-x-auto rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-slate-600">{tr('Урвалын тэгшитгэл, хамаарал', 'Equation or relation')}</p>
              <p className="mt-1 font-medium"><Chem text={s.relation} /></p>
            </div>
            <ol className="space-y-2">
              {s.steps.map((st, i) => (
                <li key={i} className="rounded-xl border border-sky-100 bg-white p-3">
                  <p className="overflow-x-auto font-medium text-slate-900"><span className="mr-1 font-bold text-sky-800">{i + 1}.</span><Chem text={st.work} /></p>
                  <p className="mt-1 text-xs text-slate-700"><span className="font-bold text-sky-800">{tr('Яагаад?', 'Why?')} </span><Chem text={st.why} /></p>
                </li>
              ))}
            </ol>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-bold text-emerald-900">{tr('Нэгжтэй эцсийн хариу', 'Final answer with its unit')}</p>
              <p className="mt-1 font-semibold"><Chem text={s.final} /></p>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="text-xs font-bold text-slate-600">{tr('Хариугаа шалгах арга', 'How to check the answer')}</p>
              <p className="mt-1"><Chem text={s.check} /></p>
            </div>
            {s.alternative && (
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs font-bold text-slate-600">{tr('Өөр арга (багш шалгасан)', 'Another method (checked by the teacher)')}</p>
                <p className="mt-1"><Chem text={s.alternative} /></p>
              </div>
            )}
          </Fold>
        )}
        {has[4] && (
          <Fold title={names[4]} summary={tr(`${problem.mistakes.length} алдаа`, `${problem.mistakes.length} mistakes`)} tone="rose" locked={locked(4)} lockedNote={lockedNote(4)} onOpen={() => openStep(4)}>
            <ul className="list-disc space-y-1 pl-5">{problem.mistakes.map((m, i) => <li key={i}><Chem text={m} /></li>)}</ul>
          </Fold>
        )}
        {has[5] && (
          <Fold title={names[5]} summary={tr('Энэ бодлогод хийх нэг алхам', 'One thing to do in this problem')} tone="emerald" locked={locked(5)} lockedNote={lockedNote(5)} onOpen={() => openStep(5)}>
            <p><Chem text={problem.examTip} /></p>
          </Fold>
        )}
        {sourceFold && (
          <Fold
            title={tr('Эх хариу ба онооны шалгуур', 'Source answer and mark scheme')}
            summary={problem.imported ? tr('Олимпиадын эх бодолтоос, автоматаар уншсан', 'From the olympiad’s own solution, read automatically') : tr('Олимпиадын эх баримтаас, үгчлэн', 'From the olympiad paper, word for word')}
            locked={locked(sourceAfter)}
            lockedNote={lockedNote(sourceAfter)}
            onOpen={() => openStep(3)}
          >
            {!anyHelp && (
              <p className="text-xs font-semibold text-slate-600">{tr('Эхлээд өөрөө бодоод, дараа нь эх бодолттой харьцуулаарай.', 'Solve it yourself first, then compare with the source solution.')}</p>
            )}
            {problem.sourceAnswer && (
              <div lang={textLang}>
                <p className="text-xs font-bold text-slate-600">{tr('Эх хариу', 'Source answer')}</p>
                <p className="mt-0.5 whitespace-pre-line"><Chem text={problem.sourceAnswer} /></p>
              </div>
            )}
            {problem.markScheme?.length ? (
              <div className="overflow-x-auto">
                <p className="text-xs font-bold text-slate-600">{tr('Эх шалгуурын онооны задаргаа', 'Points of the source mark scheme')}</p>
                <table className="mt-1 min-w-full text-sm">
                  <tbody>
                    {problem.markScheme.map((m, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-1 pr-3"><Chem text={m.step} /></td>
                        <td className="whitespace-nowrap py-1 text-right font-semibold">{m.points}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="py-1 pr-3 font-bold">{tr('Нийт', 'Total')}</td>
                      <td className="py-1 text-right font-bold">{Math.round(problem.markScheme.reduce((n, m) => n + m.points, 0) * 100) / 100}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : null}
            {problem.teacherMarking?.length ? (
              <div>
                <p className="text-xs font-bold text-slate-600">{tr('Багшийн нэмэлт шалгуур', "The teacher's added criteria")}</p>
                <ul className="mt-1 list-disc pl-5">{problem.teacherMarking.map((m, i) => <li key={i}><Chem text={m.step} /> — {m.points}</li>)}</ul>
              </div>
            ) : null}
            {problem.readingNotes?.length && problem.markScheme?.length ? (
              <p className="text-xs text-slate-600">
                {tr(
                  'Эх шалгуурын зарим дунд утга бага зэрэг зөрүүтэй (дугуйлалт, бичгийн алдаа); сайтын шалгалт ±1–3 %-ийг зөв гэж үздэг.',
                  'Some intermediate values of the source mark scheme differ a little (rounding, typing slips); the site accepts ±1–3 %.'
                )}
              </p>
            ) : null}
          </Fold>
        )}
        {problem.extraIdea && (
          <Fold title={tr('Олимпиадын нэмэлт ойлголт', 'Beyond the syllabus')} summary={tr('Үндсэн хөтөлбөрөөс давсан санаа', 'An idea beyond the core curriculum')} tone="violet" locked={locked(4)} lockedNote={lockedNote(4)}>
            <p><Chem text={problem.extraIdea} /></p>
          </Fold>
        )}
      </section>

      <Panel className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">{tr('Миний тэмдэглэл', 'My notes')}</h2>
        <div className="flex flex-wrap gap-2">
          {SELF_STATUSES.map(st => {
            const disabled = st.id === 'independent' && progress.hints > 0;
            return (
              <button
                key={st.id}
                type="button"
                disabled={disabled}
                title={disabled ? tr('Санамж нээсэн тул «Санамжтай бодсон» гэж тэмдэглэнэ', 'You opened help, so mark it «Solved with hints»') : undefined}
                onClick={() => setStatus(st.id)}
                aria-pressed={progress.status === st.id}
                className={`rounded-xl border px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${progress.status === st.id ? st.tone : 'border-slate-300 bg-white text-slate-700'}`}
              >
                {nameOf(st)}
              </button>
            );
          })}
        </div>
        {progress.reviewDue && <p className="text-xs text-slate-700">{tr('Энэ бодлого «Миний бэлтгэл»-ийн давтах жагсаалтад бодолт нь хаалттайгаар эргэж гарна.', 'This problem comes back in the review list of «My preparation», with the solution closed.')}</p>}
        <div>
          <p className="text-sm font-semibold text-slate-800">{tr('Алдаа хаана гарсан бэ?', 'Where was the mistake?')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ERROR_TAGS.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleError(t.id)}
                aria-pressed={progress.errors.includes(t.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${progress.errors.includes(t.id) ? 'border-rose-400 bg-rose-100 text-rose-900' : 'border-slate-300 bg-white text-slate-700'}`}
              >
                {nameOf(t)}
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
                    <span className="font-bold text-rose-900">{nameOf(info)}: </span>
                    {tr(info.next, info.nextEn)}
                    {next && (
                      <span className="mt-1 block">
                        {tr('Дараагийн дасгал', 'Next exercise')}:{' '}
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
          <h2 className="text-base font-bold text-slate-900">{tr('Суурь ойлголтоо давтах', 'Review the base ideas')}</h2>
          <p className="text-xs text-slate-700">
            {tr(
              'Кэмбрижийн хичээл, тооцооны хуудас нээгдэнэ. Дээд талд нь «Олимпиадын бодлого руу буцах» товч гарч, энэ бодлого бичсэн хариутайгаа хэвээр нээгдэнэ.',
              'A Cambridge lesson or Calculations page opens. A button at its top leads back to this problem, with your answers kept.'
            )}
          </p>
          <BaseLinks links={problem.base} back={backTo} />
        </Panel>
      )}

      {problem.books?.length ? (
        <Fold title={tr('Номын холбоос', 'Books')} summary={tr('Сурах бичиг, багшийн ном, Coursebook — бүлэг, хуудсыг номноос шалгасан', 'Textbook, teacher’s book, Coursebook — chapters and pages checked in the books')}>
          <BookList books={problem.books} />
        </Fold>
      ) : null}

      {lesson && (
        <p className="text-sm">
          <a href={href(`topic/${problem.topic}`)} className="font-semibold text-amber-800 underline">
            {tr(`«${labelOf(TOPICS, problem.topic)}» сэдвийн хичээл`, `The lesson on «${labelOf(TOPICS, problem.topic)}»`)}
          </a>{' '}
          — {tr('өмнөх мэдлэг, товч онол, ижил аргаар бодох дасгал.', 'prior knowledge, short theory, practice with the same method.')}
        </p>
      )}
    </article>
  );
};
