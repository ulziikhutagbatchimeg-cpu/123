import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ClipboardCheck, FlaskConical, Home, Library, ListChecks, Timer, TrendingUp, Users } from 'lucide-react';
import { LEVEL_CHOICES, cambridgeUrl, type LevelChoice } from '../lib/levelSites';
import { isTeacher, useAuthUser } from '../lib/cloud';
import { useRoute, href } from './router';
import { HomeView } from './views/HomeView';
import { PrepView } from './views/PrepView';
import { TopicsView } from './views/TopicsView';
import { PastView } from './views/PastView';
import { PracticalView } from './views/PracticalView';
import { ExamView } from './views/ExamView';
import { ProblemView } from './views/ProblemView';
import { TopicLessonView } from './views/TopicLessonView';
import { TeacherView } from './views/TeacherView';
import { ReportView } from './views/ReportView';
import { LangSwitch, getLang, tr, useLang } from './i18n';

// The olympiad site (/123/olympiad/): the same bar as the Study Hub, with the four-level picker, and the olympiad's own
// menu under it: Миний бэлтгэл, Сэдэв ба бодлого, Өмнөх олимпиад, Туршилтын даалгавар, Шалгалтын горим.

const DOTS: Record<LevelChoice, string> = { igcse: 'bg-emerald-500', as: 'bg-blue-500', a: 'bg-purple-500', olympiad: 'bg-amber-500' };

// The four levels. The olympiad is on screen; the three Cambridge courses open their own sites.
const LevelPicker: React.FC = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);
  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900"
      >
        {/* The picker keeps one short name: Mongolian, or English alone */}
        <span className="whitespace-nowrap">{getLang() === 'en' ? 'Chemistry Olympiad' : 'Химийн олимпиад'}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-2 w-60 space-y-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
          {LEVEL_CHOICES.map((c, i) =>
            c.id === 'olympiad' ? (
              <a
                key={c.id}
                href={href('')}
                onClick={() => setOpen(false)}
                aria-current="page"
                className="flex w-full items-center gap-2.5 rounded-xl bg-amber-500 px-3 py-2.5 text-sm font-bold text-white"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
                <span className="text-xs opacity-80">{i + 1}.</span>
                {tr(c.label, 'Chemistry Olympiad')}
              </a>
            ) : (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  window.location.href = cambridgeUrl(c.id as Exclude<LevelChoice, 'olympiad'>);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-slate-700 hover:bg-slate-100"
              >
                <span className={`h-2.5 w-2.5 rounded-full ${DOTS[c.id]}`} />
                <span className="text-xs opacity-70">{i + 1}.</span>
                {c.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  match: string[];
}

export const OlympiadApp: React.FC = () => {
  const route = useRoute();
  const { user } = useAuthUser();
  const teacher = isTeacher(user);
  const screen = route.path[0] ?? '';
  const lang = useLang();

  // The page title follows the screen, so the browser's history list names each step
  useEffect(() => {
    const names: Record<string, string> = {
      '': tr('Нүүр', 'Home'),
      prep: tr('Миний бэлтгэл', 'My preparation'),
      topics: tr('Сэдэв ба бодлого', 'Topics and problems'),
      topic: tr('Сэдэв', 'Topic'),
      past: tr('Өмнөх олимпиад', 'Past olympiads'),
      practical: tr('Туршилтын даалгавар', 'Practical tasks'),
      exam: tr('Шалгалтын горим', 'Exam mode'),
      problem: tr('Бодлого', 'Problem'),
      teacher: tr('Багшийн хэсэг', 'Teacher area'),
      report: tr('Импортын тайлан', 'Import report')
    };
    document.title = `${names[screen] ?? names['']} · ${tr('Химийн олимпиад', 'Chemistry Olympiad')} · Chemistry Study Hub`;
    document.documentElement.lang = lang === 'en' ? 'en' : 'mn';
  }, [screen, lang]);

  const menu: MenuItem[] = [
    { id: '', label: tr('Нүүр', 'Home'), icon: <Home className="h-4 w-4" aria-hidden="true" />, match: [''] },
    { id: 'prep', label: tr('Миний бэлтгэл', 'My preparation'), icon: <TrendingUp className="h-4 w-4" aria-hidden="true" />, match: ['prep'] },
    { id: 'topics', label: tr('Сэдэв ба бодлого', 'Topics and problems'), icon: <Library className="h-4 w-4" aria-hidden="true" />, match: ['topics', 'topic', 'problem'] },
    { id: 'past', label: tr('Өмнөх олимпиад', 'Past olympiads'), icon: <ListChecks className="h-4 w-4" aria-hidden="true" />, match: ['past'] },
    { id: 'practical', label: tr('Туршилтын даалгавар', 'Practical tasks'), icon: <FlaskConical className="h-4 w-4" aria-hidden="true" />, match: ['practical'] },
    { id: 'exam', label: tr('Шалгалтын горим', 'Exam mode'), icon: <Timer className="h-4 w-4" aria-hidden="true" />, match: ['exam'] },
    ...(teacher ? [{ id: 'teacher', label: tr('Багш', 'Teacher'), icon: <Users className="h-4 w-4" aria-hidden="true" />, match: ['teacher', 'report'] }] : [])
  ];

  let body: React.ReactNode;
  switch (screen) {
    case 'prep':
      body = <PrepView />;
      break;
    case 'topics':
      body = <TopicsView route={route} />;
      break;
    case 'topic':
      body = <TopicLessonView topicId={route.path[1] ?? ''} />;
      break;
    case 'past':
      body = <PastView route={route} />;
      break;
    case 'practical':
      body = <PracticalView />;
      break;
    case 'exam':
      body = <ExamView route={route} />;
      break;
    case 'problem':
      // Keyed by the problem, so that the hooks reading the stored answers start afresh for each problem
      body = <ProblemView key={route.path[1] ?? ''} id={route.path[1] ?? ''} />;
      break;
    case 'teacher':
      body = <TeacherView teacher={teacher} />;
      break;
    case 'report':
      body = <ReportView />;
      break;
    default:
      body = <HomeView />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent font-sans text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <a href={href('')} className="flex shrink-0 items-center gap-2.5 text-slate-900" aria-label={tr('Олимпиадын нүүр хуудас', 'Olympiad home page')}>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-white">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="hidden text-base font-bold tracking-tight sm:inline">Chemistry Study Hub</span>
          </a>
          <LevelPicker />
          <span className="-ml-2 flex-1 sm:-ml-3" />
          <LangSwitch />
        </div>
        {/* The olympiad's menu: one row, which scrolls sideways on a phone */}
        <div className="border-t border-slate-100">
          <nav aria-label={tr('Олимпиадын цэс', 'Olympiad menu')} className="mx-auto flex max-w-[1600px] overflow-x-auto px-1 sm:px-4">
            {menu.map(m => {
              const active = m.match.includes(screen);
              return (
                <a
                  key={m.id || 'home'}
                  href={href(m.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 flex-col items-center justify-center gap-0.5 border-b-2 px-3 py-2 text-[11px] font-semibold transition-colors sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
                    active ? 'border-amber-500 text-amber-800' : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {m.icon}
                  <span className="whitespace-nowrap">{m.label}</span>
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Keyed by the language, so every screen is drawn again in the language chosen */}
      <main key={lang} className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">{body}</main>

      <footer className="border-t border-slate-200 bg-white/80 px-4 py-6 text-xs text-slate-600 print:hidden">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-3 sm:flex-row">
          <span>
            <span className="font-bold text-slate-800">{tr('Химийн олимпиадын бэлтгэл', 'Chemistry Olympiad preparation')}</span> · Cambridge Chemistry 0620 · 9701 Study Hub
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href={href('report')} className="hover:text-slate-900">{tr('Импортын тайлан', 'Import report')}</a>
            <a href={href('teacher')} className="hover:text-slate-900">{tr('Багшийн хэсэг', 'Teacher area')}</a>
          </span>
        </div>
      </footer>
    </div>
  );
};
