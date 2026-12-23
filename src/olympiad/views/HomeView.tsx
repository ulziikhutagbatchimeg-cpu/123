import React from 'react';
import { ArrowRight, BookOpenCheck, Flag, GraduationCap, History } from 'lucide-react';
import { CATEGORIES, STAGES, labelOf, type CategoryId, type StageId } from '../taxonomy';
import { readLast, readProfile, saveProfile, useStored } from '../progress';
import { allProblems, filterProblems, problemById, readyProblems } from '../bank';
import { IMPORT_SUMMARY } from '../data/catalogue';
import { href } from '../router';
import { Chem, Panel } from '../ui';

// The olympiad's home: choose the grade or category, choose the stage aimed at, and start. The choice is kept in this browser
// and the topic list, the Calculations links and the exam mode use it.
export const HomeView: React.FC = () => {
  const profile = useStored(readProfile);
  const last = useStored(readLast);
  const lastProblem = last ? problemById(last) : undefined;
  const ready = readyProblems();
  const archive = allProblems().filter(p => p.origin === 'archive');

  const countFor = (category?: CategoryId, stage?: StageId) => filterProblems(ready, { category, stage }).length;
  const choose = (change: Partial<typeof profile>) => saveProfile({ ...profile, ...change });

  const stepCls = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white';
  const pill = (active: boolean) =>
    `rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
      active ? 'border-amber-500 bg-amber-500 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-800 hover:border-amber-400'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Химийн олимпиад</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Олимпиадын бэлтгэл</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          Өмнөх олимпиадын бодлогыг сэдэв, төрөл, түвшнээр бодож, санамжийг дарааллаар нээж, алдаагаа тэмдэглэнэ. Суурь ойлголт дутвал
          Кэмбрижийн хичээл рүү очоод яг энэ бодлого руугаа буцна.
        </p>
        <p className="mt-3 text-xs text-slate-600">
          Дасгалд бэлэн: {ready.filter(p => p.origin === 'archive').length} эх бодлого, {ready.filter(p => p.origin === 'practice').length} нэмэлт дадлага ·
          сайтад оруулсан эх бодлого {archive.length} · архивт бүртгэгдсэн файл {IMPORT_SUMMARY.registryRows}.{' '}
          <a href={href('report')} className="font-semibold text-amber-800 underline">Импортын тайлан</a>
        </p>
      </section>

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <span className={stepCls}>1</span>
          <GraduationCap className="h-5 w-5 text-amber-600" aria-hidden="true" /> Анги, ангилал сонгох
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map(c => (
            <button key={c.id} type="button" onClick={() => choose({ category: profile.category === c.id ? undefined : c.id })} className={pill(profile.category === c.id)} aria-pressed={profile.category === c.id}>
              {c.label}
              <span className="block text-[11px] font-normal opacity-80">{countFor(c.id, profile.stage)} бэлэн бодлого</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600">А, Б бүлгийн бодлого эх баримтаар анги нь батлагдсан үед л тухайн ангид харагдана.</p>
      </Panel>

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <span className={stepCls}>2</span>
          <Flag className="h-5 w-5 text-amber-600" aria-hidden="true" /> Зорилтот шат сонгох
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STAGES.map(s => (
            <button key={s.id} type="button" onClick={() => choose({ stage: profile.stage === s.id ? undefined : s.id })} className={pill(profile.stage === s.id)} aria-pressed={profile.stage === s.id}>
              {s.label}
              <span className="block text-[11px] font-normal opacity-80">{countFor(profile.category, s.id)} бэлэн бодлого</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <span className={stepCls}>3</span>
          <BookOpenCheck className="h-5 w-5 text-amber-600" aria-hidden="true" /> Бэлтгэл эхлэх
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          {profile.category || profile.stage
            ? `Сонголт: ${[labelOf(CATEGORIES, profile.category), labelOf(STAGES, profile.stage)].filter(Boolean).join(' · ')}.`
            : 'Анги, шатаа сонгоогүй ч бүх бэлэн бодлогоор эхэлж болно.'}
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <a href={href('topics', { category: profile.category, stage: profile.stage })} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600">
            Сэдэв ба бодлого <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href={href('past', { category: profile.category, stage: profile.stage })} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400">
            Өмнөх олимпиад
          </a>
          <a href={href('exam')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400">
            Шалгалтын горим
          </a>
        </div>
        {lastProblem && (
          <a href={href(`problem/${encodeURIComponent(lastProblem.id)}`)} className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 hover:border-amber-400">
            <History className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Сүүлд нээсэн бодлого: <span className="font-semibold"><Chem text={lastProblem.title} /></span>
            </span>
          </a>
        )}
        <p className="mt-3 text-xs text-slate-600">Ахиц, сонголт зөвхөн энэ төхөөрөмжийн энэ хөтөчид хадгалагдана. Бүртгэлтэй синк одоогоор байхгүй.</p>
      </Panel>
    </div>
  );
};
