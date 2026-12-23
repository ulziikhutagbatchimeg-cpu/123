import React, { useEffect, useState } from 'react';
import { ChevronDown, ExternalLink, Sigma, X, ZoomIn } from 'lucide-react';
import { formatChemText } from '../components/common/ChemText';
import { cambridgeUrl, saveOlympiadReturn } from '../lib/levelSites';
import { BOOKS, BOOKS_EN, CATEGORIES, LEVELS, PROBLEM_TYPES, RECORD_STATUSES, SELF_STATUSES, STAGES, TOPICS, categoryName, labelOf, nameOf, type SelfStatus, type TopicId } from './taxonomy';
import { guideSectionsFor } from './data/guide';
import { getLang, tr } from './i18n';
import type { BaseLink, BookRef, Problem } from './types';
import { SOURCE_FILES } from './data/catalogue';
import { href } from './router';
import { readProgress, useStored, type ProblemProgress } from './progress';

// The olympiad site's small parts: a fold, chips, a picture that opens large, the source line of a problem, a problem card

// Chemistry text: formulas with subscripts and charges (NH3 → NH₃, SO_4^{2-} → SO₄²⁻), arrows and units
export const Chem: React.FC<{ text: string; className?: string }> = ({ text, className }) => (
  <span className={className}>{formatChemText(text)}</span>
);

// A section that folds: its heading and a one-line summary stay in view while folded. One level only: never a fold inside a fold.
export const Fold: React.FC<{
  title: React.ReactNode;
  summary?: React.ReactNode;
  defaultOpen?: boolean;
  tone?: 'plain' | 'amber' | 'sky' | 'emerald' | 'rose' | 'violet';
  locked?: boolean;
  lockedNote?: string;
  onOpen?: () => void;
  children: React.ReactNode;
}> = ({ title, summary, defaultOpen = false, tone = 'plain', locked = false, lockedNote, onOpen, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  const tones: Record<string, string> = {
    plain: 'border-slate-200 bg-white',
    amber: 'border-amber-200 bg-amber-50/60',
    sky: 'border-sky-200 bg-sky-50/60',
    emerald: 'border-emerald-200 bg-emerald-50/60',
    rose: 'border-rose-200 bg-rose-50/60',
    violet: 'border-violet-200 bg-violet-50/60'
  };
  return (
    <section className={`rounded-2xl border ${tones[tone]}`}>
      <button
        type="button"
        disabled={locked}
        onClick={() => {
          if (!open) onOpen?.();
          setOpen(o => !o);
        }}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left disabled:cursor-not-allowed"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-slate-900">{title}</span>
          {!open && (summary || (locked && lockedNote)) && (
            <span className="mt-0.5 block text-xs text-slate-600">{locked ? lockedNote : summary}</span>
          )}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && !locked && <div className="space-y-3 px-4 pb-4 text-sm text-slate-800">{children}</div>}
    </section>
  );
};

export const Chip: React.FC<{ children: React.ReactNode; tone?: string; title?: string }> = ({ children, tone, title }) => (
  <span title={title} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tone ?? 'border-slate-200 bg-slate-50 text-slate-700'}`}>
    {children}
  </span>
);

// A picture, graph or table scan that opens full screen, so a phone can read it
export const ZoomImage: React.FC<{ src: string; caption: string }> = ({ src, caption }) => {
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (!big) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setBig(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [big]);
  return (
    <figure className="space-y-1">
      <button type="button" onClick={() => setBig(true)} className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
        <img src={src} alt={caption} className="mx-auto max-h-72 w-auto max-w-full object-contain" loading="lazy" />
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/70 px-2 py-1 text-[11px] font-bold text-white">
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" /> {tr('Томруулах', 'Enlarge')}
        </span>
      </button>
      <figcaption className="text-xs text-slate-600">{caption}</figcaption>
      {big && (
        <div role="dialog" aria-modal="true" aria-label={caption} className="fixed inset-0 z-[100] flex flex-col bg-slate-950/90 p-2" onClick={() => setBig(false)}>
          <div className="flex items-center justify-between gap-2 px-1 pb-2 text-sm text-white">
            <span className="truncate">{caption}</span>
            <button type="button" aria-label={tr('Хаах', 'Close')} className="rounded-lg bg-white/15 p-2"><X className="h-5 w-5" aria-hidden="true" /></button>
          </div>
          {/* Wider than the screen is allowed, so a graph can be scrolled and pinch-zoomed */}
          <div className="flex-1 overflow-auto" onClick={e => e.stopPropagation()}>
            <img src={src} alt={caption} className="min-w-full max-w-none" style={{ width: '160%' }} />
          </div>
        </div>
      )}
    </figure>
  );
};

// A table of the source, which scrolls sideways on a phone instead of squeezing the columns
export const DataTable: React.FC<{ caption?: string; head: string[]; rows: string[][]; onCell?: (r: number, c: number) => React.ReactNode }> = ({ caption, head, rows, onCell }) => (
  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
    <table className="min-w-full text-sm">
      {caption && <caption className="px-3 pt-2 text-left text-xs font-semibold text-slate-600">{caption}</caption>}
      <thead>
        <tr className="bg-slate-50">
          {head.map((h, i) => (
            <th key={i} className="whitespace-nowrap border-b border-slate-200 px-3 py-2 text-left font-bold text-slate-800"><Chem text={h} /></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r} className="odd:bg-white even:bg-slate-50/60">
            {row.map((cell, c) => (
              <td key={c} className="whitespace-nowrap border-b border-slate-100 px-3 py-1.5 text-slate-800">
                {onCell ? onCell(r, c) ?? <Chem text={cell} /> : <Chem text={cell} />}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// The source of a problem in one line: the olympiad's year, stage and category, the file, the page and the number, and the
// stage word the file itself uses. A problem written for the site says so instead.
export const SourceLine: React.FC<{ problem: Problem }> = ({ problem }) => {
  if (problem.origin === 'practice') {
    return <span className="text-xs font-semibold text-violet-800">{tr('Нэмэлт дадлага · сайтад зориулж боловсруулсан, олимпиадын эх бодлого биш', 'Extra practice · written for the site, not an olympiad source problem')}</span>;
  }
  const en = getLang() === 'en';
  const parts = [
    problem.year ? (en ? String(problem.year) : `${problem.year} он`) : '',
    labelOf(STAGES, problem.stage),
    problem.stageOriginal && problem.stageOriginal !== labelOf(STAGES, problem.stage) ? `(${tr('эх нэр', 'source name')}: «${problem.stageOriginal}»)` : '',
    categoryName(problem.category, problem.sourceGroup),
    problem.confirmedGrade ? tr(`${problem.confirmedGrade}-р анги (эх баримтаар)`, `grade ${problem.confirmedGrade} (by the source paper)`) : ''
  ].filter(Boolean);
  const im = problem.imported;
  return (
    <span className="text-xs text-slate-700">
      {parts.join(' · ')}
      {im && (
        <span className="block text-slate-500">
          {tr('Архивын хавтас', 'Archive folder')}: {im.folder} ·{' '}
          {im.choice ? tr(`${im.number}-р асуулт`, `question ${im.number}`) : tr(`${im.number}-р бодлого`, `problem ${im.number}`)}
        </span>
      )}
      {problem.sources.map((s, i) => {
        const file = SOURCE_FILES.find(f => f.id === s.fileId);
        return (
          <span key={i} className="block text-slate-500">
            {tr('Эх файл', 'Source file')}: {file?.name ?? s.fileId}
            {s.page ? ` · ${tr(`${s.page}-р хуудас`, `page ${s.page}`)}` : ''}
            {s.number ? ` · ${tr(`${s.number}-р бодлого`, `problem ${s.number}`)}` : ''}
          </span>
        );
      })}
    </span>
  );
};

// A problem in a list: its title, source, topic, type and level, and where the student is with it
// hideMethod: a mixed review shows no topic or type, so the card does not give the method away
export const ProblemCard: React.FC<{ problem: Problem; note?: React.ReactNode; teacher?: boolean; hideMethod?: boolean }> = ({ problem, note, teacher, hideMethod }) => (
  <a
    href={href(`problem/${encodeURIComponent(problem.id)}`)}
    className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-amber-400"
  >
    <div className="flex flex-wrap items-center gap-1.5">
      {problem.origin === 'practice' ? (
        <Chip tone="border-violet-300 bg-violet-50 text-violet-800">{tr('Нэмэлт дадлага', 'Extra practice')}</Chip>
      ) : (
        <Chip tone="border-amber-300 bg-amber-50 text-amber-900">
          {problem.imported?.choice ? tr('Олимпиадын сонгох асуулт', 'Olympiad multiple choice') : tr('Олимпиадын эх бодлого', 'Olympiad source problem')}
        </Chip>
      )}
      {problem.status !== 'ready' && (
        <Chip tone="border-slate-300 bg-slate-100 text-slate-700" title={tr('Текстийг багш хараахан нягтлаагүй', 'The teacher has not checked the text yet')}>
          {teacher ? labelOf(RECORD_STATUSES, problem.status) : tr('Багш нягтлаагүй', 'Not yet checked')}
        </Chip>
      )}
      {problem.imported?.lang === 'en' && <Chip tone="border-sky-300 bg-sky-50 text-sky-800">English</Chip>}
      {!hideMethod && <Chip>{labelOf(TOPICS, problem.topic)}</Chip>}
      {!hideMethod && <Chip>{labelOf(PROBLEM_TYPES, problem.type)}</Chip>}
      <Chip>{labelOf(LEVELS, problem.level)}</Chip>
      {teacher && problem.status === 'ready' && <Chip tone="border-slate-300 bg-slate-100 text-slate-800">{labelOf(RECORD_STATUSES, problem.status)}</Chip>}
    </div>
    <div className="mt-2 text-base font-bold text-slate-900"><Chem text={problem.title} /></div>
    <div className="mt-1"><SourceLine problem={problem} /></div>
    {note && <div className="mt-2 text-xs">{note}</div>}
  </a>
);

// A plain select for the filters
export const FilterSelect: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string; count?: number }[];
}> = ({ label, value, onChange, options }) => (
  <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-700">
    {label}
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-900"
    >
      <option value="">{tr('Бүгд', 'All')}</option>
      {options.map(o => (
        <option key={o.id} value={o.id}>
          {o.label}
          {o.count !== undefined ? ` (${o.count})` : ''}
        </option>
      ))}
    </select>
  </label>
);

// The formula guide's sections for these topics, as one line of links: from a problem or a topic lesson
export const GuideLinks: React.FC<{ topics: TopicId[] }> = ({ topics }) => {
  const sections = guideSectionsFor(topics);
  if (!sections.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700">
      <Sigma className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
      <span className="font-semibold">{tr('Томьёоны гарын авлага', 'Formula guide')}:</span>
      {sections.map(s => (
        <a key={s.id} href={href('guide', { t: s.id })} className="font-semibold text-amber-800 underline hover:text-amber-950">
          {tr(s.name.mn, s.name.en)}
        </a>
      ))}
    </p>
  );
};

export const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={`rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm ${className ?? ''}`}>{children}</div>
);

// The book pages a problem or a lesson rests on, each checked in the book itself
export const BookList: React.FC<{ books: BookRef[] }> = ({ books }) => (
  <ul className="space-y-1.5">
    {books.map((b, i) => (
      <li key={i} className="text-sm text-slate-800">
        <span className="font-semibold">{getLang() === 'en' ? BOOKS_EN[b.book] : BOOKS[b.book]}</span> · {b.chapter}
        {b.pages ? ` · ${tr('х.', 'p. ')}${b.pages}` : ''}
        {b.note && <span className="block text-xs text-slate-600"><Chem text={b.note} /></span>}
      </li>
    ))}
  </ul>
);

// Opens a Cambridge lesson or Calculations page, and keeps the way back to the problem the student was on
export const openBase = (base: BaseLink, back?: { problemId: string; title: string }) => {
  if (back) saveOlympiadReturn(back);
  const hash = base.kind === 'calculations' ? `#calculations?chapter=${encodeURIComponent(base.target)}` : `#lessons?topic=${encodeURIComponent(base.target)}`;
  window.location.href = cambridgeUrl(base.course, hash);
};

const COURSE_NAME: Record<BaseLink['course'], string> = { igcse: 'IGCSE 0620', as: 'AS 9701', a: 'A Level 9701' };

export const BaseLinks: React.FC<{ links: BaseLink[]; back?: { problemId: string; title: string } }> = ({ links, back }) => (
  <div className="flex flex-col gap-2">
    {links.map((b, i) => (
      <button
        key={i}
        type="button"
        onClick={() => openBase(b, back)}
        className="flex items-center justify-between gap-3 rounded-xl border border-sky-200 bg-white px-3 py-2.5 text-left text-sm font-semibold text-sky-900 hover:border-sky-400"
      >
        <span>
          <span className="block">{b.label}</span>
          <span className="block text-xs font-normal text-slate-600">
            {b.label.startsWith(COURSE_NAME[b.course]) ? '' : `${COURSE_NAME[b.course]} · `}
            {b.kind === 'calculations' ? tr('Тооцоолол', 'Calculations') : tr('Хичээл', 'Lesson')} —{' '}
            {back ? tr('нээгээд энэ бодлого руу буцах товч гарна', 'opens with a button back to this problem') : tr('Кэмбрижийн сайтад нээгдэнэ', 'opens on the Cambridge site')}
          </span>
        </span>
        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    ))}
  </div>
);

// The student's own record of one problem, kept up to date when it changes
export const useProblemProgress = (id: string): ProblemProgress => useStored(() => readProgress(id));

export const SelfStatusChip: React.FC<{ status?: SelfStatus }> = ({ status }) => {
  const s = SELF_STATUSES.find(x => x.id === status);
  return s ? <Chip tone={s.tone}>{nameOf(s)}</Chip> : null;
};

// A short empty state: what was looked for and what to try
export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-sm text-slate-700">{children}</div>
);
