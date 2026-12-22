import React, { useState } from 'react';
import type { ReactNode } from 'react';
import {
  BookOpen,
  Calculator,
  ChevronDown,
  ClipboardList,
  FileText,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Grid,
  HelpCircle,
  Home,
  Layers,
  Lock,
  NotebookPen,
  RotateCcw,
  Settings,
  Target,
  TrendingUp,
  type LucideIcon
} from 'lucide-react';
import { useApp, type AppTab } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { useActivity } from '../lib/activity';
import { StudyCycle } from './StudyCycle';
import { OverviewVideo } from './OverviewVideo';
import { todayGoalOf, useObjectiveGoals } from '../lib/objectiveGoal';

// The guide for students: where each part of the site is, how a lesson goes, how the checks and tests differ, what opens what,
// and how the work is kept. Every page named here is a button that opens it. The same guide is on all three sites; the few
// lines that differ between IGCSE 0620 and 9701 say so.

type Bi = { en: string; mn: string };

interface Place {
  tab: AppTab;
  icon: LucideIcon;
  name: Bi;
  what: Bi;
}

interface Menu {
  icon: LucideIcon;
  name: Bi;
  how: Bi;
  places: Place[];
}

const CARD = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 space-y-4';
const HEADING = 'text-base font-black text-slate-900 dark:text-white';

// One numbered part of the guide (1 to 6). It starts folded: its heading and one line on what it holds stay in view, and a
// press on the heading opens or folds the rest, so the student opens only the part they need.
const FoldSection: React.FC<{
  title: ReactNode;
  hint: ReactNode; // one line on what the part holds, shown under the heading
  icon?: LucideIcon;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}> = ({ title, hint, icon: Icon, open, onToggle, children }) => (
  <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <h2 className={HEADING}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start justify-between gap-3 p-5 text-left sm:px-6">
        <span className="min-w-0 space-y-1">
          <span className="flex items-start gap-2">
            {Icon && <Icon className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{title}</span>
          </span>
          <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{hint}</span>
        </span>
        <ChevronDown className={`mt-1 h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
    </h2>
    {open && <div className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>}
  </section>
);

export const HowToStudy: React.FC = () => {
  const { mode } = useLanguage();
  const { setActiveTab, programme, courseChoice } = useApp();
  const igcse = programme === 'igcse';
  // The parts of the guide that are open (1 to 6); every part starts folded
  const [openParts, setOpenParts] = useState<number[]>([]);
  const toggle = (n: number) => setOpenParts(list => (list.includes(n) ? list.filter(x => x !== n) : [...list, n]));
  const allOpen = openParts.length === 6;
  const part = (n: number) => ({ open: openParts.includes(n), onToggle: () => toggle(n) });
  const aLevel = courseChoice === 'a';
  // Which of today's three steps are done, as on Home: Plan once today's goal is set; Do and monitor once the lessons of the
  // goal are done (a lesson, with no number chosen); Evaluate once "Did today match your goal?" is answered
  const activity = useActivity();
  const today = new Date().toDateString();
  const savedToday = <T,>(key: string): T | null => {
    try {
      const raw = window.localStorage.getItem(key);
      const saved = raw ? (JSON.parse(raw) as T & { day?: string }) : null;
      return saved && saved.day === today ? saved : null;
    } catch {
      return null;
    }
  };
  const goalLessons = savedToday<{ lessons?: number }>('chem_today_goal')?.lessons ?? null;
  const lessonsToday = activity.filter(r => r.course === courseChoice && r.kind === 'exit' && new Date(r.takenAt).toDateString() === today).length;
  // Plan is done with either goal of today: the number of lessons, or the objectives to master (lib/objectiveGoal)
  const objectivesSet = !!todayGoalOf(useObjectiveGoals(), courseChoice);
  const cycleDone: [boolean, boolean, boolean] = [
    goalLessons !== null || objectivesSet,
    goalLessons !== null ? lessonsToday >= goalLessons : lessonsToday > 0,
    !!savedToday<{ answer?: string }>('chem_goal_kept')?.answer
  ];

  // English only, Mongolian only, or both in Dual (English first, Mongolian under it in a lighter tone)
  const txt = (b: Bi): ReactNode => {
    if (mode === 'en') return b.en;
    if (mode === 'mn') return b.mn;
    return (
      <>
        {b.en}
        <span className="block text-[0.85em] font-normal text-slate-500 dark:text-slate-400">{b.mn}</span>
      </>
    );
  };
  const t = (en: string, mn: string) => txt({ en, mn });

  const go = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  // The menus of the top bar and what is in each, in the order they stand
  const MENUS: Menu[] = [
    {
      icon: Home,
      name: { en: 'Home', mn: 'Нүүр' },
      how: { en: 'The Home tab, or the flask logo at the top left', mn: '«Нүүр» товч, эсвэл зүүн дээд буланд байгаа колбоны дүрс' },
      places: [
        {
          tab: 'dashboard',
          icon: Home,
          name: { en: 'Home page', mn: 'Нүүр хуудас' },
          what: {
            en: 'Today’s three steps: 1 Plan (today’s goal and the 40 minutes), 2 Do and monitor (the next lesson, cards due for review), 3 Evaluate (did today match your goal, mistakes to fix). A new notice from your teacher shows in one line above them; all notices are in the bell at the top. The 2-minute tour video is on this page.',
            mn: 'Өнөөдрийн гурван алхам: 1 Төлөвлөх (өнөөдрийн зорилго, 40 минут), 2 Хийх, хянах (дараагийн хичээл, давтах карт), 3 Үнэлэх (зорилгодоо нийцсэн үү, засах алдаа). Багшийн шинэ мэдэгдэл тэдгээрийн дээр нэг мөрөөр гарна; бүх мэдэгдэл дээд талын хонхонд байна. 2 минутын танилцуулга видео энэ хуудсанд байна.'
          }
        }
      ]
    },
    {
      icon: BookOpen,
      name: { en: 'Study: learn something new', mn: 'Сурах: шинэ зүйл сурах' },
      how: { en: 'Study, then the page you need', mn: '«Сурах» → хэрэгтэй хуудсаа сонгоно' },
      places: [
        {
          tab: 'curriculum',
          icon: BookOpen,
          name: { en: 'Lessons', mn: 'Хичээл' },
          what: {
            en: 'Every chapter and topic: the 40-minute lessons with slides, the key words, the topic quiz and the end-of-topic test. Most of your work is here.',
            mn: 'Бүх бүлэг, сэдэв: слайдтай 40 минутын хичээл, түлхүүр үг, сэдвийн шалгалтын тест, сэдвийн шалгалт. Ихэнх ажил энд хийгдэнэ.'
          }
        },
        {
          tab: 'labs',
          icon: FlaskConical,
          name: { en: 'Virtual labs', mn: 'Виртуал лаб' },
          what: { en: 'Every simulation in one place: change the conditions and see what happens.', mn: 'Бүх симуляци нэг дор: нөхцөлийг өөрчилж юу болохыг харна.' }
        },
        {
          tab: 'periodictable',
          icon: Grid,
          name: { en: 'Periodic table', mn: 'Үелэх хүснэгт' },
          what: { en: 'Click an element to see its data.', mn: 'Элемент дээр дарж мэдээллийг нь харна.' }
        }
      ]
    },
    {
      icon: ClipboardList,
      name: { en: 'Practice: go over it, get ready for the exam', mn: 'Дадлага: давтах, шалгалтад бэлтгэх' },
      how: { en: 'Practice, then the card you need', mn: '«Дадлага» → хэрэгтэй картаа сонгоно' },
      places: [
        {
          tab: 'exam',
          icon: ClipboardList,
          name: igcse ? { en: 'Exam practice (Paper 2, 4, 6)', mn: 'Шалгалтын дасгал (Paper 2, 4, 6)' } : { en: 'Past papers (9701)', mn: 'Past paper (9701)' },
          what: igcse
            ? { en: 'Exam-style questions with mark schemes, a timed mode and 5 mock tests.', mn: 'Онооны заалттай шалгалтын асуулт, цагтай горим, 5 туршилтын тест.' }
            : { en: 'Links to the official Cambridge 9701 papers.', mn: 'Cambridge-ийн албан ёсны 9701 шалгалтын материалын холбоос.' }
        },
        {
          tab: 'tests',
          icon: FileText,
          name: { en: 'Timed chapter tests', mn: 'Бүлгийн цагтай тест' },
          what: {
            en: 'A long test over several chapters. It opens once every topic of those chapters is finished; only the tests marked ready can be taken.',
            mn: 'Хэд хэдэн бүлгийн урт тест. Тэр бүлгүүдийн бүх сэдвийг дуусгасны дараа нээгдэнэ; зөвхөн бэлэн болсон тест өгөгдөнө.'
          }
        },
        {
          tab: 'calculations',
          icon: Calculator,
          name: { en: 'Calculations', mn: 'Тооцоолол' },
          what: { en: 'Worked examples step by step, then problems to solve yourself.', mn: 'Алхам алхмаар бодсон жишээ, дараа нь өөрөө бодох бодлого.' }
        },
        {
          tab: 'skills',
          icon: Target,
          name: { en: 'Exam skills', mn: 'Шалгалтын ур чадвар' },
          what: { en: 'The command words (state, explain, calculate…) with tasks and model answers.', mn: 'Command word (state, explain, calculate…), даалгавар, жишиг хариулттай.' }
        },
        {
          tab: 'flashcards',
          icon: Layers,
          name: { en: 'Flashcards', mn: 'Үг цээжлэх карт' },
          what: { en: 'Every key word, English and Mongolian, reviewed on the right day. Filter by chapter.', mn: 'Бүх түлхүүр үг англи, монголоор, давтах өдрөөрөө гарна. Бүлгээр шүүж болно.' }
        },
        {
          tab: 'games',
          icon: Gamepad2,
          name: { en: 'Practice games', mn: 'Дасгалын тоглоом' },
          what: { en: 'Short games with key words and questions, alone or in teams. The outside practice sites are on this menu too.', mn: 'Түлхүүр үг, асуултын богино тоглоом, ганцаараа эсвэл багаар. Гадаад дасгалын сайтууд ч энэ цэсэнд бий.' }
        }
      ]
    },
    {
      icon: TrendingUp,
      name: { en: 'My progress: your results, mistakes and notes', mn: 'Миний явц: өөрийн дүн, алдаа, тэмдэглэл' },
      how: { en: 'My progress, then the page you need', mn: '«Миний явц» → хэрэгтэй хуудсаа сонгоно' },
      places: [
        {
          tab: 'student',
          icon: GraduationCap,
          name: { en: 'Progress and rewards', mn: 'Явц ба шагнал' },
          what: { en: 'Your results in lessons, tests and games, your self-check of objectives and key words, and your rewards.', mn: 'Хичээл, шалгалт, тоглоомын дүн, зорилт, түлхүүр үгийн үнэлгээ, шагнал.' }
        },
        {
          tab: 'mistakes',
          icon: NotebookPen,
          name: { en: 'Mistake notebook', mn: 'Алдааны сан' },
          what: { en: 'Every question you got wrong, with the reason. Fix them and mark them done.', mn: 'Буруу хариулсан асуулт бүр шалтгаантайгаа. Засаад «зассан» гэж тэмдэглэнэ.' }
        },
        {
          tab: 'notebook',
          icon: NotebookPen,
          name: { en: 'My notebook', mn: 'Миний дэвтэр' },
          what: { en: 'Lessons you pinned and your own notes, ready to print.', mn: 'Хадсан хичээл, өөрийн тэмдэглэл, хэвлэх боломжтой.' }
        }
      ]
    }
  ];

  // The five steps of a 40-minute lesson
  const STEPS: { name: Bi; what: Bi }[] = [
    {
      name: { en: 'Question and prediction', mn: 'Асуулт, таамаглал' },
      what: { en: 'Write what you think will happen and why (at least 10 characters). This opens the next steps.', mn: 'Юу болохыг, яагаад гэдгээ бичнэ (дор хаяж 10 тэмдэгт). Ингэснээр дараагийн алхмууд нээгдэнэ.' }
    },
    {
      name: { en: 'Test (simulation)', mn: 'Туршилт (симуляци)' },
      what: {
        en: 'Watch the slides. Where there is a simulation, work with it as in part 3 below.',
        mn: 'Слайдаа үзнэ. Симуляци байвал доорх 3-р хэсэгт заасны дагуу ажиллана.'
      }
    },
    {
      name: { en: 'Explain + quick check', mn: 'Тайлбар + түргэн шалгалт' },
      what: { en: 'Read the slides, then answer every quick-check question. This opens steps 4 and 5.', mn: 'Слайдаа уншаад түргэн шалгалтын бүх асуултад хариулна. Ингэснээр 4, 5-р алхам нээгдэнэ.' }
    },
    {
      name: { en: 'Apply: practice', mn: 'Хэрэглэх: дасгал' },
      what: { en: 'Easy, medium and hard practice. For a hard one, write your answer, then compare it with the model answer.', mn: 'Хялбар, дунд, хүнд дасгал. Хүнд асуултад хариултаа бичээд жишиг хариулттай харьцуулна.' }
    },
    {
      name: { en: 'Conclude: exit ticket', mn: 'Дүгнэлт: гарах билет' },
      what: { en: 'The short test of the lesson. Above 60% opens the next lesson. Your teacher sees the score.', mn: 'Хичээлийн богино шалгалт. 60%-иас дээш авбал дараагийн хичээл нээгдэнэ. Оноог багш харна.' }
    }
  ];

  // Where the simulations are, how to work with one, and how its score is made (components/LabFrame.tsx)
  const SIM_PLACES: { name: Bi; what: Bi }[] = [
    {
      name: { en: 'In a lesson', mn: 'Хичээл дотор' },
      what: { en: 'Usually in step 2, Test. Its Next step button moves the lesson on.', mn: 'Ихэвчлэн 2-р алхам «Туршилт»-д. «Дараагийн алхам» товчоор хичээл үргэлжилнэ.' }
    },
    {
      name: { en: 'In a topic', mn: 'Сэдэв дотор' },
      what: { en: 'The topic’s Simulation button, under the lesson.', mn: 'Хичээлийн доорх сэдвийн «Симуляц» товч.' }
    },
    {
      name: { en: 'Study, Virtual labs', mn: '«Сурах» → «Виртуал лаб»' },
      what: { en: 'All the labs in one place, to try freely at any time.', mn: 'Бүх лаб нэг дор, хүссэн үедээ чөлөөтэй туршина.' }
    }
  ];
  const SIM_STEPS: { name: Bi; what: Bi }[] = [
    {
      name: { en: 'Read the question first', mn: 'Эхлээд асуултаа унш' },
      what: { en: 'Know what you are looking for, and write your prediction in step 1.', mn: 'Юуг хайж байгаагаа мэдээд, 1-р алхамд таамаглалаа бич.' }
    },
    {
      name: { en: 'Try it yourself', mn: 'Өөрөө турш' },
      what: {
        en: 'Move the sliders, press the buttons, change one thing at a time and watch what changes. Wait until the lab has loaded.',
        mn: 'Гулсуурыг хөдөлгө, товч дар, нэг удаад нэг л зүйл өөрчилж юу өөрчлөгдөхийг ажигла. Лаб бүрэн ачаалагдтал хүлээ.'
      }
    },
    {
      name: { en: 'Open every part', mn: 'Бүх хэсгийг нь нээ' },
      what: { en: 'Many labs have tabs along the top (for example Solid, Liquid, Gas). Open each one.', mn: 'Олон лабын дээд талд таб байдаг (жишээ нь Solid, Liquid, Gas). Нэг бүрчлэн нээ.' }
    },
    {
      name: { en: 'Press Submit', mn: '«Илгээх» товч дар' },
      what: { en: 'The violet bar under the lab: Finished the lab? Submit it to get your score.', mn: 'Лабын доорх ягаан мөр: «Лабаа хийж дуусаад илгээгээрэй, оноо тань гарна».' }
    },
    {
      name: { en: 'Answer 2 short questions', mn: '2 богино асуултад хариул' },
      what: {
        en: 'About what you saw, then See my score. Back to the lab lets you look again first.',
        mn: 'Ажигласан зүйлийнхээ талаар, дараа нь «Дүнгээ харах». «Лаб руу буцах» дарж дахин харж болно.'
      }
    },
    {
      name: { en: 'Read your score', mn: 'Оноогоо хар' },
      what: {
        en: 'A wrong answer shows the right one. Try again does it once more; Next step goes on. Your teacher sees the score.',
        mn: 'Буруу хариултын зөвийг харуулна. «Дахин хийх» дарж дахин хийнэ, «Дараагийн алхам» дарж үргэлжлүүлнэ. Оноог багш харна.'
      }
    }
  ];
  const SIM_SCORE: { points: string; name: Bi; what: Bi }[] = [
    {
      points: '30',
      name: { en: 'Tried it yourself', mn: 'Өөрөө туршсан' },
      what: { en: 'Full marks after about 8 uses of the controls.', mn: 'Удирдлагыг 8 орчим удаа хэрэглэвэл бүтэн оноо.' }
    },
    {
      points: '20',
      name: { en: 'Looked at its parts', mn: 'Хэсгүүдийг үзсэн' },
      what: { en: 'Full marks for opening its tabs (up to 3).', mn: 'Табуудыг нь нээвэл бүтэн оноо (3 хүртэл).' }
    },
    {
      points: '50',
      name: { en: 'The 2 questions', mn: '2 асуулт' },
      what: { en: '25 for each right answer.', mn: 'Зөв хариулт бүрт 25 оноо.' }
    }
  ];
  const SIM_TIPS: Bi[] = [
    { en: 'Compare what you saw with your prediction: were you right, and why?', mn: 'Ажигласнаа таамаглалтайгаа харьцуул: зөв байсан уу, яагаад?' },
    { en: 'On a phone, turn it sideways; the lab is easier to use on a computer.', mn: 'Утсаа хэвтээ эргүүл; компьютер дээр илүү хялбар.' },
    { en: 'If the lab stays blank, press the refresh arrow at the top and wait.', mn: 'Лаб хоосон хэвээр байвал дээд талын сэргээх сумыг дараад хүлээ.' }
  ];

  // The checks and tests, from the smallest to the largest
  const CHECKS: { name: Bi; where: Bi; what: Bi; opens: Bi }[] = [
    {
      name: { en: 'Quick check', mn: 'Түргэн шалгалт (quick check)' },
      where: { en: 'Lesson, step 3', mn: 'Хичээлийн 3-р алхам' },
      what: { en: 'A few short questions on the slides', mn: 'Слайдаа ойлгосон эсэхийг шалгах богино асуултууд' },
      opens: { en: 'Step 4', mn: '4-р алхам' }
    },
    {
      name: { en: 'Simulation: Submit', mn: 'Симуляци: «Илгээх»' },
      where: { en: 'Under each lab', mn: 'Лаб бүрийн доор' },
      what: { en: '2 questions and a score out of 100', mn: '2 асуулт, 100 онооны дүн' },
      opens: { en: 'Not required: +10 bonus points in a lesson', mn: 'Заавал биш: хичээл дотор +10 нэмэлт оноо' }
    },
    {
      name: { en: 'Practice set', mn: 'Бие даах дасгал' },
      where: { en: 'Lesson, step 4', mn: 'Хичээлийн 4-р алхам' },
      what: { en: 'Easy, medium, hard practice', mn: 'Хялбар, дунд, хүнд дасгал' },
      opens: { en: 'At least 3 tasks: step 5. All of them: +10 bonus points', mn: 'Дор хаяж 3 даалгавар: 5-р алхам. Бүгдийг хийвэл +10 нэмэлт оноо' }
    },
    {
      name: { en: 'Exit ticket', mn: 'Гарах билет' },
      where: { en: 'Lesson, step 5', mn: 'Хичээлийн 5-р алхам' },
      what: { en: 'The test of the lesson', mn: 'Хичээлийн шалгалт' },
      opens: { en: 'Above 60%: the next lesson', mn: '60%-иас дээш: дараагийн хичээл' }
    },
    {
      name: { en: 'Exam quiz (topic quiz)', mn: 'Шалгалтын тест (сэдвийн дасгал)' },
      where: { en: 'Lessons, the topic’s Exam quiz button', mn: 'Хичээл → сэдвийн «Шалгалтын тест» товч' },
      what: aLevel
        ? { en: 'The topic’s questions (easy, medium, hard), 30 minutes', mn: 'Сэдвийн асуултууд (хялбар, дунд, хүнд), 30 минут' }
        : { en: 'At least 6 questions (easy, medium, hard), 30 minutes', mn: 'Дор хаяж 6 асуулт (хялбар, дунд, хүнд), 30 минут' },
      opens: { en: 'Nothing; practice only', mn: 'Юу ч нээхгүй, зөвхөн дасгал' }
    },
    {
      name: { en: 'Self-check: objectives and key words', mn: 'Өөрийн үнэлгээ: зорилт, түлхүүр үг' },
      where: { en: 'The topic’s Objectives and Key words parts, and the last lesson of a chapter', mn: 'Сэдвийн «Зорилго», «Түлхүүр үг» хэсэг, бүлгийн сүүлийн хичээл' },
      what: { en: 'Rate each one: I can, or not yet', mn: 'Тус бүрийг «Чадна» эсвэл «Хараахан» гэж үнэлнэ' },
      opens: {
        en: 'Required. The topic’s: Mark as completed, its end-of-topic test and the next topic. The whole chapter’s: the exit ticket of its last lesson',
        mn: 'Заавал. Сэдвийнх: «Судалснаар тэмдэглэх», сэдвийн шалгалт, дараагийн сэдэв. Бүлгийнх бүгд: бүлгийн сүүлийн хичээлийн гарах билет'
      }
    },
    {
      name: { en: 'End-of-topic test', mn: 'Сэдвийн шалгалт' },
      where: { en: 'Lessons, at the foot of the topic', mn: 'Хичээл → сэдвийн хамгийн доор' },
      what: aLevel
        ? { en: 'The topic’s questions, 1 minute each', mn: 'Сэдвийн асуултууд, асуулт бүрт 1 минут' }
        : { en: '5 questions not in the exam quiz, 1 minute each', mn: 'Шалгалтын тестэд ороогүй 5 асуулт, асуулт бүрт 1 минут' },
      opens: { en: 'Above 60%: the topic is finished', mn: '60%-иас дээш: сэдэв дууссанд тооцогдоно' }
    },
    {
      name: { en: 'Timed chapter test', mn: 'Бүлгийн цагтай тест' },
      where: { en: 'Practice, Timed chapter tests', mn: 'Дадлага → Бүлгийн цагтай тест' },
      what: { en: 'A long test over several chapters', mn: 'Хэд хэдэн бүлгийн урт тест' },
      opens: { en: 'Nothing; it is your chapter grade', mn: 'Юу ч нээхгүй, бүлгийн дүн' }
    },
    // 9701 only: the timed practice in the style of the papers (components/AlevelExamPractice)
    ...(igcse
      ? []
      : [
          {
            name: { en: 'Paper 1/2-style practice', mn: 'Paper 1/2 хэв маягийн дасгал' },
            where: { en: 'Practice, Paper 1/2-style practice', mn: 'Дадлага → Paper 1/2 хэв маягийн дасгал' },
            what: {
              en: 'Timed: multiple choice (about 1 min 50 s a question) or structured (about 1 min 15 s a mark, you tick the mark scheme)',
              mn: 'Цагтай: олон сонголттой (асуулт тутамд ~1 мин 50 сек) эсвэл бүтэцтэй (оноо тутамд ~1 мин 15 сек, mark scheme-ээр өөрөө дүгнэнэ)'
            },
            opens: { en: 'Nothing; what you miss goes to your mistake notebook', mn: 'Юу ч нээхгүй, алдсан нь алдааны санд орно' }
          }
        ])
  ];

  // What opens what, in the order a student meets it
  const LOCKS: Bi[] = [
    { en: 'The site opens once your teacher approves your request to join.', mn: 'Элсэх хүсэлтийг тань багш зөвшөөрсний дараа сайт нээгдэнэ.' },
    { en: 'The lessons open once you rate the five self-rating questions (1–5).', mn: 'Өөрийн үнэлгээний 5 асуултыг (1–5) үнэлсний дараа хичээлүүд нээгдэнэ.' },
    { en: 'In a lesson: the prediction opens step 2; the quick check opens step 4; at least 3 practice tasks open the exit ticket.', mn: 'Хичээл дотор: таамаглал бичихэд 2-р алхам, түргэн шалгалтыг дуусгахад 4-р алхам, дасгалаас дор хаяж 3-ыг хийхэд гарах билет нээгдэнэ.' },
    { en: 'In a chapter’s last lesson, the exit ticket also waits for the self-check: every objective and key word of the chapter rated, I can or not yet.', mn: 'Бүлгийн сүүлийн хичээлд гарах билет мөн өөрийн үнэлгээг хүлээнэ: бүлгийн бүх зорилт, түлхүүр үгийг «Чадна / Хараахан» гэж үнэлнэ.' },
    { en: 'Not required, +10 bonus points each: the lesson’s simulation and the whole practice set.', mn: 'Заавал биш, тус бүр +10 нэмэлт оноо: хичээлийн симуляц, бүх дасгал.' },
    { en: 'An exit ticket above 60% opens the next lesson. After the last lesson of a chapter, the next chapter opens.', mn: 'Гарах билетэд 60%-иас дээш авбал дараагийн хичээл нээгдэнэ. Бүлгийн сүүлийн хичээлийн дараа дараагийн бүлэг нээгдэнэ.' },
    { en: 'Objectives and Key words are always open. A topic’s other parts open once every lesson of its chapter is passed.', mn: '«Зорилго», «Түлхүүр үг» үргэлж нээлттэй. Сэдвийн бусад хэсэг тухайн бүлгийн бүх хичээлийг давсны дараа нээгдэнэ.' },
    { en: 'A topic’s Mark as completed, its end-of-topic test (at the foot of the topic) and the Next topic button open once every objective and key word of the topic is rated, I can or not yet. It shows you what to review. Your teacher sees the ratings.', mn: 'Сэдвийн «Судалснаар тэмдэглэх», сэдвийн шалгалт (сэдвийн доор), «Дараагийн сэдэв» товч тухайн сэдвийн бүх зорилт, түлхүүр үгийг «Чадна / Хараахан» гэж үнэлсний дараа нээгдэнэ. Юуг давтахаа харуулна. Үнэлгээг багш харна.' },
    { en: 'A chapter without lessons: each topic opens when the one before is finished (end-of-topic test above 60%, or Mark as completed).', mn: 'Хичээлгүй бүлэгт: өмнөх сэдэв дуусахад дараагийн сэдэв нээгдэнэ (сэдвийн шалгалт 60%-иас дээш, эсвэл «Судалснаар тэмдэглэх»).' },
    { en: 'Full access from your teacher opens everything at once.', mn: 'Багш бүрэн эрх өгвөл бүх зүйл нэг дор нээгдэнэ.' }
  ];

  const placeButton = (p: Place) => {
    const Icon = p.icon;
    return (
      <button
        key={p.tab}
        type="button"
        onClick={() => go(p.tab)}
        className="flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-teal-500/60"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-teal-950/60 dark:text-teal-300">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 space-y-0.5">
          <span className="block text-sm font-bold text-slate-900 dark:text-white">{txt(p.name)} →</span>
          <span className="block text-xs leading-snug text-slate-600 dark:text-slate-400">{txt(p.what)}</span>
        </span>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <section className={CARD}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{t('How to study here', 'Хэрхэн суралцах вэ?')}</h1>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          {t(
            'What to do each day, how a lesson goes, where each page is, and how a locked lesson opens. Press a page name to open that page. To come back here: Study → Start here, or the round button at the top right → How to study here.',
            'Өдөр бүр юу хийх, хичээл хэрхэн явагддаг, хуудас бүр хаана байгаа, түгжээтэй хичээл хэрхэн нээгддэгийг энд тайлбарлав. Хуудасны нэр дээр дарвал тэр хуудас нээгдэнэ. Энд буцаж ирэх: «Сурах» → «Эхлэх заавар», эсвэл баруун дээд буланд байгаа дугуй товч → «Хэрхэн суралцах вэ?».'
          )}
        </p>
        {/* The 2-minute site tour (folded until opened); Home's help line and first-visit note point here */}
        <OverviewVideo />
        {/* The day's three steps, the same as on Home: Plan → Do and monitor → Evaluate, each with its sentence and its button */}
        <div className="space-y-2">
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {t('Every day: Plan → Do and monitor → Evaluate', 'Өдөр бүр: Төлөвлөх → Хийх, хянах → Үнэлэх')}
          </div>
          <StudyCycle
            course={courseChoice}
            mn={mode === 'mn'}
            done={cycleDone}
            actions={[() => setActiveTab('dashboard'), () => setActiveTab('curriculum'), () => setActiveTab('mistakes')]}
            alwaysExplain
          />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t(
              'Home is these three steps, one under another; the step to do now is open. Each ticks itself: Plan when you set today’s goal, Do and monitor once you have done the lessons of your goal, Evaluate once you answer “Did today match your goal?”.',
              '«Нүүр» хуудас бол эдгээр гурван алхам, дээрээс доош. Одоо хийх алхам нь нээлттэй байна. Алхам бүр өөрөө ✓ болно: өнөөдрийн зорилгоо тавихад Төлөвлөх, зорилгынхоо хичээлийг хийхэд Хийх, хянах, «Зорилгодоо нийцсэн үү?» гэдэгт хариулахад Үнэлэх.'
            )}
          </p>
          {/* The two short questions of the Evaluate step (lib/reflection), one line each */}
          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
            <li>
              {t(
                'Today’s goal: besides how many lessons, choose 1 to 3 objectives to master today (those you rated Not yet come first). At the end of the day, after “Did today match your goal?”, rate them again: I can or Not yet.',
                'Өнөөдрийн зорилго: хичээлийн тооноос гадна өнөөдөр эзэмших 1–3 зорилтоо сонго («Хараахан» гэж үнэлсэн нь эхэндээ). Өдрийн төгсгөлд «Зорилгодоо нийцсэн үү?» гэдэгт хариулаад зорилтоо «Чадна / Хараахан» гэж дахин үнэл.'
              )}
            </li>
            <li>
              {t(
                'Before an exit ticket: guess your score. After it, your guess is set beside your score, so you learn to judge yourself well.',
                'Гарах билетийн өмнө: хэдэн хувь авахаа таамагла. Оноо гарсны дараа таамаглал тань оноотой таарсан эсэхийг харуулна. Ингэж өөрийгөө зөв үнэлж сурна.'
              )}
            </li>
            <li>
              {t(
                'After an exit ticket or a topic check: choose why you got that score, and one button takes you to the step that fits (the slides, the practice, the mistake notebook or the next lesson).',
                'Гарах билет, сэдвийн шалгалтын дараа: «Яагаад ийм дүн гарсан бэ?» гэдгийг сонго. Тохирох алхам руу (слайд, дасгал, алдааны сан, дараагийн хичээл) нэг товчоор очно.'
              )}
            </li>
            <li>
              {t(
                'Once a week, in step 3 Evaluate on Home: three short questions (what went well, what was hard, what you will do differently). Your decision then stands in step 1 Plan all week.',
                '7 хоногт нэг удаа «Нүүр» хуудасны 3-р алхам «Үнэлэх»-д: 3 богино асуулт (юу сайн болов, юу хэцүү байв, ирэх 7 хоногт юуг өөрөөр хийх). Шийдвэр чинь 7 хоногийн турш 1-р алхам «Төлөвлөх»-д харагдана.'
              )}
            </li>
            <li>
              {t(
                'Schedule: in Lessons, at the top of the chapter list, set your start and end dates. Each chapter gets its date; a chapter not done by then shows Late in red.',
                'Хуваарь: «Хичээл» хуудасны бүлгийн жагсаалтын дээд талд эхлэх, дуусах огноогоо тавь. Бүлэг бүр дуусах огноотой болно; тэр хугацаанд дуусаагүй бүлэг улаанаар «Хоцорсон» гэж харагдана.'
              )}
            </li>
            <li>
              {t(
                'Every one of these questions takes one press and can be skipped. Your teacher sees your answers. Once you pass a ticket, the Next lesson button is under your score.',
                'Эдгээр асуулт бүгд нэг дарж хариулна, алгасаж болно. Хариултыг тань багш харна. Гарах билетэд тэнцсэн бол «Дараагийн хичээл» товч оноон доор гарна.'
              )}
            </li>
          </ul>
        </div>
      </section>

      {/* Parts 1 to 6, folded; one press opens or folds them all */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpenParts(allOpen ? [] : [1, 2, 3, 4, 5, 6])}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {allOpen ? t('Fold all', 'Бүгдийг хураах') : t('Open all', 'Бүгдийг нээх')}
        </button>
      </div>

      <FoldSection
        title={t('1. Where is what', '1. Хаана юу байна вэ?')}
        hint={t('The four menus and where each page is', 'Дөрвөн цэс, хуудас бүр хаана байгаа')}
        {...part(1)}
      >
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {t(
            'The four menus are in the row of buttons at the top of every page.',
            'Дөрвөн цэс хуудас бүрийн дээд хэсгийн товчны эгнээнд байна.'
          )}
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {MENUS.map(menu => {
            const Icon = menu.icon;
            return (
              <div key={menu.name.en} className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-emerald-700 dark:text-teal-300" aria-hidden="true" />
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">{txt(menu.name)}</h3>
                </div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{txt(menu.how)}</p>
                <div className="space-y-2">{menu.places.map(placeButton)}</div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <HelpCircle className="h-4 w-4" aria-hidden="true" /> {t('this guide', 'энэ заавар')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Settings className="h-4 w-4" aria-hidden="true" /> {t('language: English, Монгол or Dual', 'хэл: English, Монгол, Dual')}
          </span>
          <span>🔔 {t('notices from your teacher', 'багшийн мэдэгдэл')}</span>
        </div>
      </FoldSection>

      <FoldSection
        title={t('2. The Lessons page', '2. Хичээлийн хуудас')}
        hint={t('How the page is laid out, and the 5 steps of a lesson', 'Хуудасны бүтэц, хичээлийн 5 алхам')}
        {...part(2)}
      >
        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
          <li>
            <b>{t('Left side', 'Зүүн тал')}:</b>{' '}
            {t('the chapters and their topics. Other chapters opens the rest of the list.', 'бүлэг, сэдвийн жагсаалт. «Бусад бүлгүүд» дарвал бусад бүлэг гарна.')}
          </li>
          <li>
            <b>{t('Buttons at the top', 'Дээд талын товч')}:</b>{' '}
            {t(
              'Lesson: the 40-minute lesson, step by step, with its slides and quick check. Review: the key words, concept maps, slides and simulations, and a mixed quick check for the whole chapter.',
              '«Хичээл»: 40 минутын хичээл алхам алхмаар, слайд, түргэн шалгалттайгаа. «Давтах»: түлхүүр үгийн сан, концепт зураг, слайд ба симуляц, бүлгийн холимог түргэн шалгалт.'
            )}
          </li>
          <li>
            <b>{t('Under the lesson', 'Хичээлийн доор')}:</b>{' '}
            {t(
              'the topic, with its parts: Objectives and Key words at once; Concepts, Worked example, Simulation and Exam quiz once the chapter’s lessons are done.',
              'сэдэв ба түүний хэсгүүд: «Зорилго», «Түлхүүр үг» шууд; «Тайлбар», «Жишээ», «Симуляц», «Шалгалтын тест» бүлгийн хичээлүүдийг дуусгасны дараа.'
            )}
          </li>
          <li>
            <b>{t('At the very foot', 'Хамгийн доор')}:</b>{' '}
            {t('the end-of-topic test, then the Previous topic and Next topic buttons.', 'сэдвийн шалгалт, дараа нь «Өмнөх сэдэв», «Дараагийн сэдэв» товч.')}
          </li>
          {!igcse && (
            <li>
              <b>9701:</b>{' '}
              {t(
                'some chapters have 40-minute lessons or an inquiry lesson; in the others you start straight from the topics.',
                'зарим бүлэгт 40 минутын хичээл эсвэл судалгааны хичээл бий; бусад бүлэгт шууд сэдвээс эхэлнэ.'
              )}
            </li>
          )}
        </ul>
        <h3 className="pt-2 text-sm font-black text-slate-900 dark:text-white">{t('The 5 steps of a lesson', 'Хичээлийн 5 алхам')}</h3>
        <ol className="grid gap-2 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={i} className="space-y-1 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-black text-white">{i + 1}</span>
                <span className="text-xs font-black text-slate-900 dark:text-white">{txt(s.name)}</span>
              </div>
              <p className="text-xs leading-snug text-slate-600 dark:text-slate-400">{txt(s.what)}</p>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => go('curriculum')}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white hover:bg-emerald-700"
        >
          {t('Open the lessons →', 'Хичээл нээх →')}
        </button>
      </FoldSection>

      <FoldSection
        icon={FlaskConical}
        title={t('3. Working with a simulation', '3. Симуляцитай хэрхэн ажиллах вэ?')}
        hint={t('The steps, how the score out of 100 is made, and tips', 'Алхмууд, 100 оноо хэрхэн бүрддэг, зөвлөгөө')}
        {...part(3)}
      >
        <div className="grid gap-3 md:grid-cols-3">
          {SIM_PLACES.map(p => (
            <div key={p.name.en} className="space-y-1 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="text-xs font-black text-slate-900 dark:text-white">{txt(p.name)}</div>
              <p className="text-xs leading-snug text-slate-600 dark:text-slate-400">{txt(p.what)}</p>
            </div>
          ))}
        </div>
        <h3 className="pt-1 text-sm font-black text-slate-900 dark:text-white">{t('Step by step', 'Алхам алхмаар')}</h3>
        <ol className="space-y-2">
          {SIM_STEPS.map((s, i) => (
            <li key={i} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-black text-white">{i + 1}</span>
              <span>
                <b className="text-slate-900 dark:text-white">{txt(s.name)}</b>
                <span className="block text-xs leading-snug text-slate-600 dark:text-slate-400">{txt(s.what)}</span>
              </span>
            </li>
          ))}
        </ol>
        <h3 className="pt-1 text-sm font-black text-slate-900 dark:text-white">{t('How the score out of 100 is made', '100 оноо хэрхэн бүрддэг вэ?')}</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {SIM_SCORE.map(s => (
            <div key={s.name.en} className="rounded-xl bg-violet-50 p-3 dark:bg-violet-950/40">
              <div className="text-2xl font-black text-violet-800 dark:text-violet-200">{s.points}</div>
              <div className="text-xs font-black text-slate-900 dark:text-white">{txt(s.name)}</div>
              <p className="text-xs leading-snug text-slate-600 dark:text-slate-400">{txt(s.what)}</p>
            </div>
          ))}
        </div>
        <h3 className="pt-1 text-sm font-black text-slate-900 dark:text-white">{t('Tips', 'Зөвлөгөө')}</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {SIM_TIPS.map(tip => (
            <li key={tip.en}>{txt(tip)}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => go('labs')}
          className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-black text-white hover:bg-violet-700"
        >
          {t('Open the virtual labs →', 'Виртуал лаб нээх →')}
        </button>
      </FoldSection>

      <FoldSection
        title={t('4. The checks and tests', '4. Шалгалт, дасгалуудын ялгаа')}
        hint={t('Where each check is, what it is, and what it opens', 'Шалгалт бүр хаана байдаг, юу вэ, юуг нээдэг')}
        {...part(4)}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-bold">{t('Name', 'Нэр')}</th>
                <th className="py-2 pr-3 font-bold">{t('Where', 'Хаана')}</th>
                <th className="py-2 pr-3 font-bold">{t('What it is', 'Юу вэ')}</th>
                <th className="py-2 font-bold">{t('What it opens', 'Юуг нээдэг')}</th>
              </tr>
            </thead>
            <tbody>
              {CHECKS.map(c => (
                <tr key={c.name.en} className="border-b border-slate-100 align-top text-slate-700 dark:border-slate-800/60 dark:text-slate-300">
                  <td className="py-2 pr-3 font-bold text-slate-900 dark:text-white">{txt(c.name)}</td>
                  <td className="py-2 pr-3">{txt(c.where)}</td>
                  <td className="py-2 pr-3">{txt(c.what)}</td>
                  <td className="py-2">{txt(c.opens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FoldSection>

      <FoldSection
        icon={Lock}
        title={t('5. When something is locked', '5. Түгжээтэй байвал')}
        hint={t('What opens what, in the order you meet it', 'Юу хийвэл юу нээгддэг, таарах дарааллаар')}
        {...part(5)}
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {LOCKS.map(l => (
            <li key={l.en}>{txt(l)}</li>
          ))}
        </ul>
      </FoldSection>

      <FoldSection
        icon={RotateCcw}
        title={t('6. Your work is kept, and can be done again', '6. Хариулт хадгалагдана, дахин хийж болно')}
        hint={t('Where your answers are kept, and how to do a check again', 'Хариулт хаана хадгалагддаг, шалгалтыг хэрхэн дахин хийх')}
        {...part(6)}
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          <li>
            {t(
              'Your answers are kept on your account: sign in on any phone or computer and they come back.',
              'Хариулт тань аккаунтад хадгалагдана: аль ч утас, компьютер дээр нэвтэрсэн ч буцаж гарч ирнэ.'
            )}
          </li>
          <li>
            {t(
              'Do it again, Try again and Start again clear a check so you can do it once more. A lesson keeps its best exit-ticket score.',
              '«Дахин хийх», «Дахин оролдох», «Дахин эхлэх» товч шалгалтыг цэвэрлэж дахин хийх боломж олгоно. Хичээл гарах билетийн хамгийн өндөр оноогоо хадгална.'
            )}
          </li>
          <li>
            {t(
              'On a shared computer, sign out when you finish: the round button at the top right, then Sign out.',
              'Олон хүний хэрэглэдэг компьютер дээр дуусаад гарна: баруун дээд буланд байгаа дугуй товч → «Гарах».'
            )}
          </li>
        </ul>
      </FoldSection>
    </div>
  );
};
