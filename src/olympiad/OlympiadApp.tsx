import React, { useEffect } from 'react';
import { BarChart3, ClipboardCheck, FlaskConical, Home, Library, ListChecks, Sigma, Timer, TrendingUp, Users } from 'lucide-react';
import { LEVEL_CHOICES, cambridgeUrl, type LevelChoice } from '../lib/levelSites';
import { isTeacher, signOutUser, useAuthUser, useOlympiadAccess } from '../lib/cloud';
import { isFirebaseConfigured } from '../lib/firebase';
import { AccessGate } from './views/AccessGate';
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
import { GuideView } from './views/GuideView';
import { BlueprintView } from './views/BlueprintView';
import { LangSwitch, tr, trShort, useLang } from './i18n';
import { Dropdown } from './menu';

// The olympiad site (/123/olympiad/): one bar with three folded menus: the four-level picker, the olympiad's own screens
// in groups (Бэлтгэх: Сэдэв ба бодлого, Өмнөх олимпиад, Туршилтын даалгавар; Лавлах: Томьёоны гарын авлага, Олимпиадын
// блюпринт; Шалгах, ахиц:
// Шалгалтын горим, Миний бэлтгэл; the teacher's area) and the language.

const DOTS: Record<LevelChoice, string> = { igcse: 'bg-emerald-500', as: 'bg-blue-500', a: 'bg-purple-500', olympiad: 'bg-amber-500' };

// The four levels. The olympiad is on screen; the three Cambridge courses open their own sites.
const LevelPicker: React.FC = () => (
  <Dropdown<LevelChoice>
    ariaLabel={tr('Түвшин сонгох', 'Choose the level')}
    value="olympiad"
    width="w-60"
    buttonClass="flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 hover:border-amber-400"
    button={
      // The picker keeps one short name: Mongolian, or English alone; a phone shows the shortest
      <span className="whitespace-nowrap">
        <span className="sm:hidden">{trShort('Олимпиад', 'Olympiad')}</span>
        <span className="hidden sm:inline">{trShort('Химийн олимпиад', 'Chemistry Olympiad')}</span>
      </span>
    }
    options={LEVEL_CHOICES.map((c, i) => ({
      id: c.id,
      href: c.id === 'olympiad' ? href('') : cambridgeUrl(c.id as Exclude<LevelChoice, 'olympiad'>),
      icon: <span className={`mt-1 block h-2.5 w-2.5 rounded-full ${c.id === 'olympiad' ? 'bg-white' : DOTS[c.id]}`} />,
      label: `${i + 1}. ${c.id === 'olympiad' ? tr(c.label, 'Chemistry Olympiad') : c.label}`
    }))}
  />
);

interface MenuItem {
  id: string;
  label: string;
  short: string;
  icon: React.ReactNode;
  match: string[];
  group?: string;
}

export const OlympiadApp: React.FC = () => {
  const route = useRoute();
  const { user, ready } = useAuthUser();
  const teacher = isTeacher(user);
  // The site opens for the teacher and for the students the teacher has given the olympiad right (the enrollment panel).
  // Until the sign-in and the right are known nothing is drawn, so the site does not flash open to a student without it.
  const access = useOlympiadAccess(user && !teacher ? user.uid : undefined);
  const open = !isFirebaseConfigured || teacher || access?.status === 'approved';
  const loading = isFirebaseConfigured && (!ready || (!!user && !teacher && access === undefined));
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
      guide: tr('Томьёоны гарын авлага', 'Formula guide'),
      blueprint: tr('Олимпиадын блюпринт', 'Olympiad blueprint'),
      practical: tr('Туршилтын даалгавар', 'Practical tasks'),
      exam: tr('Шалгалтын горим', 'Exam mode'),
      problem: tr('Бодлого', 'Problem'),
      teacher: tr('Багшийн хэсэг', 'Teacher area'),
      report: tr('Импортын тайлан', 'Import report')
    };
    document.title = `${names[screen] ?? names['']} · ${tr('Химийн олимпиад', 'Chemistry Olympiad')} · Chemistry Study Hub`;
    document.documentElement.lang = lang === 'en' ? 'en' : 'mn';
  }, [screen, lang]);

  // The screens in the order a student uses them: practise (topics, past papers, practical tasks), look up a formula, then
  // test yourself and see your progress. The teacher's area comes last, for the teacher alone.
  const item = (id: string, mn: string, en: string, icon: React.ReactNode, match: string[], group?: string): MenuItem => ({
    id,
    label: tr(mn, en),
    short: trShort(mn, en),
    icon,
    match,
    group
  });
  const icon = 'h-4 w-4';
  const practise = tr('Бэлтгэх', 'Practise');
  const lookUp = tr('Лавлах', 'Look up');
  const check = tr('Шалгах, ахиц', 'Test and progress');
  const teaching = tr('Багш', 'Teacher');
  const menu: MenuItem[] = [
    item('', 'Нүүр', 'Home', <Home className={icon} aria-hidden="true" />, ['']),
    item('topics', 'Сэдэв ба бодлого', 'Topics and problems', <Library className={icon} aria-hidden="true" />, ['topics', 'topic', 'problem'], practise),
    item('past', 'Өмнөх олимпиад', 'Past olympiads', <ListChecks className={icon} aria-hidden="true" />, ['past'], practise),
    item('practical', 'Туршилтын даалгавар', 'Practical tasks', <FlaskConical className={icon} aria-hidden="true" />, ['practical'], practise),
    item('guide', 'Томьёоны гарын авлага', 'Formula guide', <Sigma className={icon} aria-hidden="true" />, ['guide'], lookUp),
    item('blueprint', 'Олимпиадын блюпринт', 'Olympiad blueprint', <BarChart3 className={icon} aria-hidden="true" />, ['blueprint'], lookUp),
    item('exam', 'Шалгалтын горим', 'Exam mode', <Timer className={icon} aria-hidden="true" />, ['exam'], check),
    item('prep', 'Миний бэлтгэл', 'My preparation', <TrendingUp className={icon} aria-hidden="true" />, ['prep'], check),
    ...(teacher ? [item('teacher', 'Багшийн хэсэг', 'Teacher area', <Users className={icon} aria-hidden="true" />, ['teacher', 'report'], teaching)] : [])
  ];
  const active = menu.find(m => m.match.includes(screen)) ?? menu[0];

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
    case 'guide':
      body = <GuideView route={route} />;
      break;
    case 'blueprint':
      body = <BlueprintView route={route} />;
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
  if (loading) body = null;
  else if (!open) body = <AccessGate user={user} access={access ?? null} />;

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
          {/* The olympiad's menu, folded to the screen on show: a phone shows its icon alone */}
          {open && !loading && <nav aria-label={tr('Олимпиадын цэс', 'Olympiad menu')}>
            <Dropdown<string>
              ariaLabel={`${tr('Цэс', 'Menu')}: ${active.label}`}
              value={active.id}
              width="w-72"
              buttonClass="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 hover:border-slate-400 sm:text-sm"
              button={
                <>
                  <span className="text-amber-700">{active.icon}</span>
                  <span className="hidden whitespace-nowrap sm:inline">{active.short}</span>
                </>
              }
              options={menu.map(m => ({ id: m.id, href: href(m.id), icon: m.icon, label: m.label, group: m.group }))}
            />
          </nav>}
          <span className="flex-1" />
          <LangSwitch />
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
            {/* The teacher has the teacher area in the menu, and the report inside it: the footer leaves them out then */}
            {open && !teacher && (
              <>
                <a href={href('report')} className="hover:text-slate-900">{tr('Импортын тайлан', 'Import report')}</a>
                <a href={href('teacher')} className="hover:text-slate-900">{tr('Багшийн хэсэг', 'Teacher area')}</a>
              </>
            )}
            {/* Who is signed in, and the way out (the gate has its own) */}
            {open && user && (
              <span className="inline-flex items-center gap-2">
                <span className="max-w-[12rem] truncate">{user.displayName || user.email}</span>
                <button type="button" onClick={() => signOutUser().catch(() => undefined)} className="font-semibold text-slate-700 underline hover:text-rose-600">
                  {tr('Гарах', 'Sign out')}
                </button>
              </span>
            )}
          </span>
        </div>
      </footer>
    </div>
  );
};
