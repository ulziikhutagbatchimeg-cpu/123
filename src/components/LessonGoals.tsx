import React, { useState } from 'react';
import { Flag, ListChecks, Target } from 'lucide-react';
import { useKeptAnswers } from '../lib/keptAnswers';
import { rateObjective, useSelfCheck, type SelfCheckState } from '../lib/selfCheck';
import type { Bi, LessonStep, QuizItem } from '../data/statesLessons';
import { LESSON_GOALS, type LessonGoals, type LessonObjective } from '../data/lessonGoals';
import { logWork } from '../lib/workLog';

// The lesson's aim, objectives and success criteria (data/lessonGoals), laid out for a student who leads their own learning:
//  - Plan: the card at the top of the lesson. The student reads why the lesson matters, then each objective with its success
//    criterion, where it is taught and where it is checked, and rates where they stand before they start.
//  - Follow: each step names the objectives it works on, with their success criteria (StepGoals), and the step buttons carry
//    the same tags.
//  - Judge: after the exit ticket, its result by objective, the student's own rating now (the same rating as the chapter's
//    self-check), and a way back to the step of each objective not reached yet (GoalsReview).

export type Picked = Record<number, number | undefined>;

// The objective's tag: Зорилт 1, Зорилт 2… (a short З1 reads as the number 31)
export const goalTag = (index: number, mn: boolean) => `${mn ? 'Зорилт' : 'Objective'} ${index + 1}`;

// The objectives a step works on, for its button: "Зорилт 1, 2"; null when it works on none
export const stepGoalLabel = (goals: LessonGoals, step: number, mn: boolean): string | null => {
  const numbers = goals.objectives.flatMap((o, k) => (o.steps.includes(step) ? [k + 1] : []));
  return numbers.length > 0 ? `${mn ? 'Зорилт' : numbers.length > 1 ? 'Objectives' : 'Objective'} ${numbers.join(', ')}` : null;
};

// The answers of the last exit ticket handed in, as ExitTest keeps them (lib/keptAnswers); null before the first one
export const readExitPicked = (lessonId: string): Picked | null => {
  try {
    const raw = window.localStorage.getItem(`chem_answers_chem_ls_exit_${lessonId}`);
    const saved = raw ? (JSON.parse(raw) as { picked?: Picked; result?: number | null }) : null;
    return saved && typeof saved.result === 'number' ? (saved.picked ?? {}) : null;
  } catch {
    return null;
  }
};

// The rating the student gave each objective before the lesson, kept on this device and on the account; each rating is also
// kept with its time (lib/workLog), beside the objective it rates, for the teacher. label names the lesson.
export const useGoalsBefore = (lessonId: string, label?: Bi): [Record<number, boolean>, (index: number, can: boolean) => void] => {
  const [before, setBefore] = useState<Record<number, boolean>>({});
  useKeptAnswers(`goals_before_${lessonId}`, { before }, saved => setBefore(saved.before ?? {}));
  const rate = (index: number, can: boolean) => {
    setBefore(b => ({ ...b, [index]: can }));
    const what = label ?? { mn: lessonId, en: lessonId };
    logWork({
      kind: 'rating',
      label: { mn: `${what.mn} · Зорилт (хичээлийн эхэнд)`, en: `${what.en} · Objectives (at the start)` },
      detail: { ratings: [{ code: `${goalTag(index, true)}`, text: LESSON_GOALS[lessonId]?.objectives[index]?.can, can }] }
    });
  };
  return [before, rate];
};

// The questions of the objective right on the last exit ticket; null when the ticket has not been handed in or has none
const exitResult = (o: LessonObjective, quiz: QuizItem[], picked: Picked | null) => {
  const asked = o.exit.filter(q => q < quiz.length);
  if (!picked || asked.length === 0) return null;
  return { right: asked.filter(q => picked[q] === quiz[q].answer).length, total: asked.length };
};

// The student's rating of the objective now, from the ratings of its syllabus statements: "I can" once every one is, "not
// yet" when any is, none before
const ratedNow = (o: LessonObjective, sc: SelfCheckState): boolean | undefined => {
  const r = o.los.map(id => sc.lo[id]);
  if (r.some(v => v === false)) return false;
  return r.length > 0 && r.every(v => v === true) ? true : undefined;
};

const listNumbers = (items: number[]) => items.map(n => n + 1).join(', ');

// Where the objective is checked, in words
const checkedIn = (o: LessonObjective, mn: boolean): string[] => [
  ...(o.quick ? [mn ? 'түргэн шалгалт (3-р алхам)' : 'quick check (step 3)'] : []),
  ...(o.practice?.length ? [mn ? `дасгалын ${listNumbers(o.practice)}-р бодлого` : `practice question ${listNumbers(o.practice)}`] : []),
  ...(o.exit.length ? [mn ? `гарах билетийн ${listNumbers(o.exit)}-р асуулт` : `exit-ticket question ${listNumbers(o.exit)}`] : [])
];

const Tag: React.FC<{ text: string; extended?: boolean }> = ({ text, extended }) => (
  <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md bg-violet-100 px-1.5 py-0.5 text-[11px] font-black text-violet-800 dark:bg-violet-900/60 dark:text-violet-200">
    {text}
    {extended && <span className="font-bold opacity-80">(E)</span>}
  </span>
);

// "I can" / "not yet": two buttons, the chosen one coloured
const Rate: React.FC<{ value: boolean | undefined; onPick: (can: boolean) => void; mn: boolean; label: string }> = ({ value, onPick, mn, label }) => (
  <span className="inline-flex items-center gap-1" role="group" aria-label={label}>
    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{label}</span>
    <button
      type="button"
      aria-pressed={value === true}
      onClick={() => onPick(true)}
      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
        value === true
          ? 'border-emerald-600 bg-emerald-600 text-white'
          : 'border-slate-300 text-slate-700 hover:border-emerald-500 dark:border-slate-600 dark:text-slate-200'
      }`}
    >
      {mn ? 'Чадна' : 'I can'}
    </button>
    <button
      type="button"
      aria-pressed={value === false}
      onClick={() => onPick(false)}
      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
        value === false
          ? 'border-amber-500 bg-amber-500 text-white'
          : 'border-slate-300 text-slate-700 hover:border-amber-500 dark:border-slate-600 dark:text-slate-200'
      }`}
    >
      {mn ? 'Хараахан' : 'Not yet'}
    </button>
  </span>
);

const ResultChip: React.FC<{ result: { right: number; total: number }; mn: boolean }> = ({ result, mn }) => {
  const full = result.right === result.total;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
        full ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
      }`}
    >
      {mn ? 'Гарах билет' : 'Exit ticket'}: {result.right}/{result.total} {full ? (mn ? '· хүрсэн' : '· reached') : mn ? '· хараахан' : '· not yet'}
    </span>
  );
};

const StepButton: React.FC<{ step: number; mn: boolean; onGo: (step: number) => void; canGo: (step: number) => boolean; title?: string }> = ({
  step,
  mn,
  onGo,
  canGo,
  title
}) => (
  <button
    type="button"
    onClick={() => onGo(step)}
    disabled={!canGo(step)}
    title={title}
    className="rounded-md border border-violet-300 px-1.5 py-0.5 text-[11px] font-bold text-violet-800 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-violet-700 dark:text-violet-200 dark:hover:bg-violet-950"
  >
    {mn ? `${step + 1}-р алхам` : `Step ${step + 1}`}
  </button>
);

// Plan: the card at the top of the lesson
export const LessonGoalsCard: React.FC<{
  goals: LessonGoals;
  mn: boolean;
  steps: LessonStep[];
  quiz: QuizItem[];
  picked: Picked | null;
  before: Record<number, boolean>;
  onBefore: (index: number, can: boolean) => void;
  onGo: (step: number) => void;
  canGo: (step: number) => boolean;
}> = ({ goals, mn, steps, quiz, picked, before, onBefore, onGo, canGo }) => (
  <div className="space-y-3">
    <div className="rounded-xl bg-slate-100 px-3 py-2.5 dark:bg-slate-800/70">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
        <Flag className="h-3.5 w-3.5" aria-hidden />
        {mn ? 'Зорилго: яагаад сурах вэ' : 'Aim: why it matters'}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-100">{mn ? goals.aim.mn : goals.aim.en}</p>
    </div>
    <div className="space-y-1">
      <div className="text-xs font-bold text-slate-600 dark:text-slate-300">{mn ? 'Зорилт ба хүрэх үр дүн' : 'Objectives and success criteria'}</div>
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {mn
          ? 'Эхлэхээсээ өмнө зорилт бүрийг уншаад «Чадна» эсвэл «Хараахан» гэж өөрийгөө үнэл. Хараахан гэсэн зорилтдоо тухайн алхамд илүү анхаар. Гарах билетийн дараа зорилт бүрээр дүнгээ харж, дахин үнэлнэ.'
          : 'Before you start, read each objective and rate yourself "I can" or "Not yet". Give more time to the steps of the ones you rated "Not yet". After the exit ticket you see your result by objective and rate yourself again.'}
      </p>
    </div>
    <ol className="divide-y divide-slate-200 dark:divide-slate-800">
      {goals.objectives.map((o, k) => {
        const result = exitResult(o, quiz, picked);
        const where = checkedIn(o, mn);
        return (
          <li key={k} className="flex flex-col items-start gap-1 py-2.5 first:pt-0 sm:flex-row sm:gap-2.5">
            <Tag text={goalTag(k, mn)} extended={o.extended} />
            <div className="min-w-0 flex-1 space-y-1 text-sm leading-relaxed">
              <div className="text-slate-900 dark:text-white">
                {mn ? o.can.mn : o.can.en}{' '}
                <span className="whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400">0620 · {o.los.join(', ')}</span>
              </div>
              <div className="flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" aria-hidden />
                <span>
                  <b>{mn ? 'Хүрэх үр дүн: ' : 'Success: '}</b>
                  {mn ? o.success.mn : o.success.en}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <ListChecks className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" aria-hidden />
                <span className="font-bold">{mn ? 'Сурах:' : 'Learn in:'}</span>
                {o.steps.map(s => (
                  <StepButton key={s} step={s} mn={mn} onGo={onGo} canGo={canGo} title={mn ? steps[s]?.title.mn : steps[s]?.title.en} />
                ))}
                {where.length > 0 && (
                  <span>
                    <span className="font-bold">{mn ? ' Шалгах: ' : ' Checked in: '}</span>
                    {where.join(', ')}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Rate value={before[k]} onPick={can => onBefore(k, can)} mn={mn} label={mn ? 'Эхэнд:' : 'At the start:'} />
                {result && <ResultChip result={result} mn={mn} />}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  </div>
);

// Follow: the objectives of one step, at the top of the step
export const StepGoals: React.FC<{ goals: LessonGoals; step: number; mn: boolean }> = ({ goals, step, mn }) => {
  const mine = goals.objectives.map((o, k) => ({ o, k })).filter(({ o }) => o.steps.includes(step));
  if (mine.length === 0) return null;
  return (
    <div className="space-y-1.5 rounded-xl border border-violet-200 bg-violet-50/60 px-3 py-2 dark:border-violet-900 dark:bg-violet-950/30">
      <div className="text-xs font-bold text-violet-900 dark:text-violet-200">{mn ? 'Энэ алхмын зорилт' : 'This step works on'}</div>
      {mine.map(({ o, k }) => (
        <div key={k} className="flex flex-col items-start gap-1 text-xs leading-relaxed text-slate-800 dark:text-slate-200 sm:flex-row sm:gap-2">
          <Tag text={goalTag(k, mn)} extended={o.extended} />
          <span>
            {mn ? o.can.mn : o.can.en}
            <span className="block text-slate-600 dark:text-slate-400">
              <b>{mn ? 'Хүрэх үр дүн: ' : 'Success: '}</b>
              {mn ? o.success.mn : o.success.en}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
};

// Judge: after the exit ticket, its result by objective, the rating now and the way back to each objective not reached
export const GoalsReview: React.FC<{
  goals: LessonGoals;
  mn: boolean;
  quiz: QuizItem[];
  picked: Picked;
  before: Record<number, boolean>;
  onGo: (step: number) => void;
  canGo: (step: number) => boolean;
}> = ({ goals, mn, quiz, picked, before, onGo, canGo }) => {
  const sc = useSelfCheck();
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
      <div className="text-sm font-bold text-slate-900 dark:text-white">{mn ? 'Зорилт бүрээр дүгнэ' : 'Judge each objective'}</div>
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {mn
          ? 'Гарах билетийн дүнгээ харж, одоо чадах эсэхээ үнэл. Хүрээгүй зорилтынхоо алхамд буцаж давт. Энэ үнэлгээ бүлгийн өөрийн үнэлгээнд тооцогдоно.'
          : 'Look at your exit-ticket result, then rate whether you can do it now. Go back to the step of any objective not reached yet. This rating counts in the chapter’s self-check.'}
      </p>
      <ol className="divide-y divide-slate-200 dark:divide-slate-800">
        {goals.objectives.map((o, k) => {
          const result = exitResult(o, quiz, picked);
          const reached = !result || result.right === result.total;
          return (
            <li key={k} className="flex flex-col items-start gap-1 py-2 sm:flex-row sm:gap-2.5">
              <Tag text={goalTag(k, mn)} extended={o.extended} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm leading-relaxed text-slate-900 dark:text-white">{mn ? o.can.mn : o.can.en}</div>
                <div className="flex flex-wrap items-center gap-2">
                  {result ? (
                    <ResultChip result={result} mn={mn} />
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {mn ? 'Гарах билетэд асуултгүй: хүрэх үр дүнгээр нь өөрөө шалга.' : 'Not on the exit ticket: check it against its success criterion.'}
                    </span>
                  )}
                  {before[k] !== undefined && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {mn ? 'Эхэнд: ' : 'At the start: '}
                      {before[k] ? (mn ? 'Чадна' : 'I can') : mn ? 'Хараахан' : 'Not yet'}
                    </span>
                  )}
                  <Rate value={ratedNow(o, sc)} onPick={can => o.los.forEach(id => rateObjective(id, can))} mn={mn} label={mn ? 'Одоо:' : 'Now:'} />
                </div>
                {!reached && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-amber-900 dark:text-amber-200">
                    <span className="font-bold">{mn ? 'Давтах:' : 'Go back to:'}</span>
                    {o.steps.map(s => (
                      <StepButton key={s} step={s} mn={mn} onGo={onGo} canGo={canGo} />
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
