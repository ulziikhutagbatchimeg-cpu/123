import React from 'react';
import { ArrowRight, Flag, GraduationCap, History } from 'lucide-react';
import { CATEGORIES, STAGES, nameOf, type CategoryId, type StageId } from '../taxonomy';
import { readLast, readProfile, saveProfile, useStored } from '../progress';
import { filterProblems, openProblems, problemById } from '../bank';
import { href } from '../router';
import { T, tr } from '../i18n';
import { Dropdown, type MenuOption } from '../menu';
import { Chem, Panel } from '../ui';

// The olympiad's home: the grade or category and the stage aimed at, each a folded menu, and one button to start. The choice
// is kept in this browser; the topic list, the Calculations links and the exam mode use it. Each choice shows how many
// problems it opens and how many the teacher has checked. Choosing a grade or category also chooses the stage with the most
// problems for it (the stage already chosen stays when it has as many); the student can then choose another stage. The
// site's other screens are in the menu at the top, so the home page does not repeat them.
export const HomeView: React.FC = () => {
  const profile = useStored(readProfile);
  const last = useStored(readLast);
  const lastProblem = last ? problemById(last) : undefined;
  const open = openProblems();

  const countFor = (category?: CategoryId, stage?: StageId) => {
    const found = filterProblems(open, { category, stage });
    return { all: found.length, ready: found.filter(p => p.status === 'ready').length };
  };
  const countLine = (n: { all: number; ready: number }) =>
    n.all === 0
      ? tr('бодлого алга', 'no problems')
      : `${n.all} ${tr('бодлого', n.all === 1 ? 'problem' : 'problems')}${n.ready ? ` · ${n.ready} ${tr('бэлэн', 'ready')}` : ''}`;

  const chooseCategory = (id: CategoryId | '') => {
    if (!id) return saveProfile({ ...profile, category: undefined });
    // The stage with the most problems for it; the stage chosen stays when it has as many
    const counts = STAGES.map(s => ({ id: s.id, n: countFor(id, s.id).all }));
    const best = [...counts].sort((a, b) => b.n - a.n)[0];
    const current = counts.find(s => s.id === profile.stage);
    saveProfile({ category: id, stage: current && current.n >= best.n ? current.id : best.n > 0 ? best.id : profile.stage });
  };
  const chooseStage = (id: StageId | '') => saveProfile({ ...profile, stage: id || undefined });

  const categoryOptions: MenuOption<CategoryId | ''>[] = [
    { id: '', label: tr('Бүх анги, ангилал', 'Every grade and category'), note: countLine(countFor(undefined, profile.stage)) },
    ...CATEGORIES.map(c => {
      const n = countFor(c.id, profile.stage);
      const anyStage = countFor(c.id).all;
      return {
        id: c.id,
        label: nameOf(c),
        dim: anyStage === 0,
        note: profile.stage && n.all === 0 && anyStage > 0 ? `${anyStage} ${tr('бодлого бусад шатанд', 'problems at other stages')}` : countLine(n)
      };
    })
  ];
  const stageOptions: MenuOption<StageId | ''>[] = [
    { id: '', label: tr('Бүх шат', 'Every stage'), note: countLine(countFor(profile.category)) },
    ...STAGES.map(s => {
      const n = countFor(profile.category, s.id);
      return { id: s.id, label: nameOf(s), dim: n.all === 0, note: countLine(n) };
    })
  ];

  const category = CATEGORIES.find(c => c.id === profile.category);
  const stage = STAGES.find(s => s.id === profile.stage);
  const chosen = countFor(profile.category, profile.stage);
  const fieldBtn = 'flex w-full items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left hover:border-amber-400';
  const field = (icon: React.ReactNode, name: string, count: string) => (
    <>
      <span className="shrink-0 text-amber-600">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-slate-900">{name}</span>
        <span className="block text-[11px] font-normal text-slate-500">{count}</span>
      </span>
    </>
  );

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 sm:p-7">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"><T mn="Олимпиадын бэлтгэл" en="Olympiad preparation" block /></h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          <T
            block
            mn="Өмнөх олимпиадын бодлогыг сэдэв, төрөл, түвшнээр бодож, санамжийг дарааллаар нээнэ. Суурь ойлголт дутвал Кэмбрижийн хичээл рүү очоод яг энэ бодлого руугаа буцна."
            en="Solve past olympiad problems by topic, kind and level and open the hints in order. When a base idea is missing, go to the Cambridge lesson and come back to the same problem."
          />
        </p>
        <p className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-700">
          <span className="rounded-full border border-amber-200 bg-white px-2 py-0.5">
            {open.filter(p => p.origin === 'archive').length} {tr('эх бодлого', 'source problems')}
          </span>
          <span className="rounded-full border border-amber-200 bg-white px-2 py-0.5">
            {open.filter(p => p.origin === 'practice').length} {tr('нэмэлт дадлага', 'extra practice')}
          </span>
          <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-emerald-800">
            {open.filter(p => p.status === 'ready').length} {tr('багш баталсан', 'checked by the teacher')}
          </span>
        </p>
      </section>

      <Panel>
        <h2 className="text-base font-bold text-slate-900"><T mn="Бэлтгэлээ тохируулах" en="Set up your preparation" /></h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-bold text-slate-600">1. <T mn="Анги, ангилал" en="Grade or category" /></p>
            <Dropdown<CategoryId | ''>
              full
              ariaLabel={tr('Анги, ангилал сонгох', 'Choose the grade or category')}
              buttonClass={fieldBtn}
              value={profile.category ?? ''}
              onSelect={chooseCategory}
              options={categoryOptions}
              button={field(<GraduationCap className="h-5 w-5" aria-hidden="true" />, category ? nameOf(category) : tr('Бүх анги, ангилал', 'Every grade and category'), countLine(countFor(profile.category, profile.stage)))}
              footer={tr(
                'Ангиа сонгоход хамгийн олон бодлоготой шат нь хамт сонгогдоно. А, Б бүлгийн бодлого эх баримтаар анги нь батлагдсан үед л тухайн ангид харагдана.',
                'Choosing a grade also chooses the stage with the most problems for it. Problems of groups A and B show under a grade only when the source paper confirms the grade.'
              )}
            />
          </div>
          <div>
            <p className="mb-1 text-xs font-bold text-slate-600">2. <T mn="Зорилтот шат" en="Stage you aim for" /></p>
            <Dropdown<StageId | ''>
              full
              ariaLabel={tr('Зорилтот шат сонгох', 'Choose the stage you aim for')}
              buttonClass={fieldBtn}
              value={profile.stage ?? ''}
              onSelect={chooseStage}
              options={stageOptions}
              button={field(<Flag className="h-5 w-5" aria-hidden="true" />, stage ? nameOf(stage) : tr('Бүх шат', 'Every stage'), countLine(chosen))}
            />
          </div>
        </div>

        <a
          href={href('topics', { category: profile.category, stage: profile.stage })}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold sm:w-auto sm:inline-flex ${
            chosen.all ? 'bg-amber-500 text-white hover:bg-amber-600' : 'border border-slate-300 bg-white text-slate-800 hover:border-amber-400'
          }`}
        >
          {chosen.all ? `${tr('Бодлого бодож эхлэх', 'Start solving')} · ${chosen.all}` : tr('Бүх бодлогыг харах', 'See every problem')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>

        {lastProblem && (
          <a href={href(`problem/${encodeURIComponent(lastProblem.id)}`)} className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 hover:border-amber-400">
            <History className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              {tr('Үргэлжлүүлэх', 'Continue')}: <span className="font-semibold"><Chem text={lastProblem.title} /></span>
            </span>
          </a>
        )}
      </Panel>
    </div>
  );
};
