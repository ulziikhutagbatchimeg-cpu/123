import React from 'react';
import { ArrowRight, BookOpenCheck, Flag, GraduationCap, History } from 'lucide-react';
import { CATEGORIES, STAGES, labelOf, nameOf, type CategoryId, type StageId } from '../taxonomy';
import { readLast, readProfile, saveProfile, useStored, type Profile } from '../progress';
import { allProblems, filterProblems, openProblems, problemById } from '../bank';
import { IMPORT_SUMMARY } from '../data/catalogue';
import { href } from '../router';
import { T, tr } from '../i18n';
import { Chem, Panel } from '../ui';

// The olympiad's home: choose the grade or category, choose the stage aimed at, and start. The choice is kept in this browser
// and the topic list, the Calculations links and the exam mode use it. Each choice shows how many problems it opens, and
// how many of them the teacher has checked. Choosing a grade or category also chooses the stage with the most problems for
// it (the stage already chosen stays when it has as many); the student can then choose another stage.
export const HomeView: React.FC = () => {
  const profile = useStored(readProfile);
  const last = useStored(readLast);
  const lastProblem = last ? problemById(last) : undefined;
  const open = openProblems();
  const archive = allProblems().filter(p => p.origin === 'archive');

  const countFor = (category?: CategoryId, stage?: StageId) => {
    const found = filterProblems(open, { category, stage });
    return { all: found.length, ready: found.filter(p => p.status === 'ready').length };
  };
  const save = (next: Profile) => saveProfile(next);

  const chooseCategory = (category: CategoryId) => {
    if (profile.category === category) return save({ ...profile, category: undefined });
    // The stage with the most problems for it; the stage chosen stays when it has as many
    const counts = STAGES.map(s => ({ id: s.id, n: countFor(category, s.id).all }));
    const best = [...counts].sort((a, b) => b.n - a.n)[0];
    const current = counts.find(s => s.id === profile.stage);
    save({ category, stage: current && current.n >= best.n ? current.id : best.n > 0 ? best.id : profile.stage });
  };
  const chooseStage = (stage: StageId) => save({ ...profile, stage: profile.stage === stage ? undefined : stage });

  const stepCls = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white';
  const pill = (active: boolean, empty: boolean) =>
    `rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
      active
        ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
        : empty
          ? 'border-dashed border-slate-200 bg-white/60 text-slate-500 hover:border-amber-300'
          : 'border-slate-200 bg-white text-slate-800 hover:border-amber-400'
    }`;
  const countLine = (n: { all: number; ready: number }) =>
    n.all === 0 ? tr('бодлого алга', 'no problems') : `${n.all} ${tr('бодлого', n.all === 1 ? 'problem' : 'problems')}${n.ready ? ` · ${n.ready} ${tr('бэлэн', 'ready')}` : ''}`;

  const chosen = [labelOf(CATEGORIES, profile.category), labelOf(STAGES, profile.stage)].filter(Boolean).join(' · ');
  const chosenCount = countFor(profile.category, profile.stage);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700"><T mn="Химийн олимпиад" en="Chemistry Olympiad" /></p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"><T mn="Олимпиадын бэлтгэл" en="Olympiad preparation" block /></h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          <T
            block
            mn="Өмнөх олимпиадын бодлогыг сэдэв, төрөл, түвшнээр бодож, санамжийг дарааллаар нээж, алдаагаа тэмдэглэнэ. Суурь ойлголт дутвал Кэмбрижийн хичээл рүү очоод яг энэ бодлого руугаа буцна."
            en="Solve past olympiad problems by topic, kind and level, open the hints in order and mark your mistakes. When a base idea is missing, go to the Cambridge lesson and come back to the same problem."
          />
        </p>
        <p className="mt-3 text-xs text-slate-600">
          {tr('Сайтад', 'On the site')}: {archive.length} {tr('эх бодлого', 'source problems')}, {open.filter(p => p.origin === 'practice').length} {tr('нэмэлт дадлага', 'extra practice')} ·{' '}
          {open.filter(p => p.status === 'ready').length} {tr('нь багш баталсан, дасгалд бэлэн', 'checked by the teacher, ready for practice')} · {tr('архивт бүртгэгдсэн файл', 'files in the archive')} {IMPORT_SUMMARY.registryRows}.{' '}
          <a href={href('report')} className="font-semibold text-amber-800 underline">{tr('Импортын тайлан', 'Import report')}</a>
        </p>
      </section>

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <span className={stepCls}>1</span>
          <GraduationCap className="h-5 w-5 text-amber-600" aria-hidden="true" /> <T mn="Анги, ангилал сонгох" en="Choose the grade or category" />
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map(c => {
            const n = countFor(c.id, profile.stage);
            const anyStage = countFor(c.id).all;
            return (
              <button key={c.id} type="button" onClick={() => chooseCategory(c.id)} className={pill(profile.category === c.id, anyStage === 0)} aria-pressed={profile.category === c.id}>
                {nameOf(c)}
                <span className="block text-[11px] font-normal opacity-80">
                  {profile.stage && n.all === 0 && anyStage > 0 ? `${anyStage} ${tr('бодлого бусад шатанд', 'problems at other stages')}` : countLine(profile.stage ? n : countFor(c.id))}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-slate-600">
          <T
            block
            mn="Ангиа сонгоход хамгийн олон бодлоготой шат нь хамт сонгогдоно; дараа нь өөр шат сонгож болно. А, Б бүлгийн бодлого эх баримтаар анги нь батлагдсан үед л тухайн ангид харагдана."
            en="Choosing a grade also chooses the stage with the most problems for it; you can then choose another stage. Problems of groups A and B show under a grade only when the source paper confirms the grade."
          />
        </p>
      </Panel>

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <span className={stepCls}>2</span>
          <Flag className="h-5 w-5 text-amber-600" aria-hidden="true" /> <T mn="Зорилтот шат сонгох" en="Choose the stage you aim for" />
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STAGES.map(s => {
            const n = countFor(profile.category, s.id);
            return (
              <button key={s.id} type="button" onClick={() => chooseStage(s.id)} className={pill(profile.stage === s.id, n.all === 0)} aria-pressed={profile.stage === s.id}>
                {nameOf(s)}
                <span className="block text-[11px] font-normal opacity-80">{countLine(n)}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <span className={stepCls}>3</span>
          <BookOpenCheck className="h-5 w-5 text-amber-600" aria-hidden="true" /> <T mn="Бэлтгэл эхлэх" en="Start preparing" />
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          {profile.category || profile.stage
            ? `${tr('Сонголт', 'Chosen')}: ${chosen} · ${countLine(chosenCount)}.`
            : tr('Анги, шатаа сонгоогүй ч бүх бодлогоор эхэлж болно.', 'You can start with all the problems without choosing a grade or stage.')}
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <a href={href('topics', { category: profile.category, stage: profile.stage })} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600">
            {tr('Сэдэв ба бодлого', 'Topics and problems')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href={href('past', { category: profile.category, stage: profile.stage })} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400">
            {tr('Өмнөх олимпиад', 'Past olympiads')}
          </a>
          <a href={href('exam')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400">
            {tr('Шалгалтын горим', 'Exam mode')}
          </a>
        </div>
        {lastProblem && (
          <a href={href(`problem/${encodeURIComponent(lastProblem.id)}`)} className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 hover:border-amber-400">
            <History className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {tr('Сүүлд нээсэн бодлого', 'Last problem opened')}: <span className="font-semibold"><Chem text={lastProblem.title} /></span>
            </span>
          </a>
        )}
        <p className="mt-3 text-xs text-slate-600">
          <T block mn="Ахиц, сонголт зөвхөн энэ төхөөрөмжийн энэ хөтөчид хадгалагдана. Бүртгэлтэй синк одоогоор байхгүй." en="Your progress and choices are kept only in this browser on this device. There is no account sync yet." />
        </p>
      </Panel>
    </div>
  );
};
