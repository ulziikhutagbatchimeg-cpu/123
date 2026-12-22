import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid, Maximize2, Minimize2, X } from 'lucide-react';
import { courseOf, deckTitle, partsKey, type SlidePart } from '../data/chapterSlides';
import { previewUrl } from '../lib/slidePreviews';
import { useAuthUser } from '../lib/cloud';
import { useTeacherOnScreen } from '../lib/viewAs';
import { Whiteboard } from './Whiteboard';

// A view-only slide show. Each click of the PowerPoint animation is one picture (NN-KK.jpg). A student sees one whole
// slide per click: its last picture, which has every part of it. A question slide (marked ask by tag-slides.ps1) shows
// the question first and the answer on the next click, so the student thinks before they look. Any slide can still be
// stepped through with «Step through». The teacher, who shows the slides in class, gets the animation steps; either
// can switch between the two, and the choice is kept in this browser. «All» shows the slides as small pictures to jump
// to one. The full-screen mode covers the page. The .pptx file is never linked here. The pictures and manifest.json
// come from public/slides (see slidePreviews.ts). The keys work while the viewer has focus, so several viewers can
// share a page.

type Manifest = { deck: string; slides: Array<{ slide: number; steps: number; ask?: boolean; exit?: boolean }> };
type Slide = { part: SlidePart; slide: number; steps: number; ask: boolean; exit: boolean };

const pad = (n: number) => String(n).padStart(2, '0');

const folderOf = (part: SlidePart) => part.deck.file.replace(/\.pptx$/, '');
const manifestOf = (part: SlidePart) => previewUrl(courseOf(part.deck), folderOf(part), 'manifest.json');
const pictureOf = (s: Slide, step: number) => previewUrl(courseOf(s.part.deck), folderOf(s.part), `${pad(s.slide)}-${pad(step)}.jpg`);

// '1' steps through the animations, '0' shows one whole slide per click; unset, the teacher steps and a student does not
const MODE_KEY = 'chem_slides_steps';
const readMode = (): boolean | null => {
  try {
    const v = localStorage.getItem(MODE_KEY);
    return v === null ? null : v === '1';
  } catch {
    return null;
  }
};

// The pictures a slide shows, in order. Stepping (the animation, a hiding animation or «Step through»): every picture.
// A question slide: the question, then the answer. Any other slide: its last picture only.
const picturesOf = (s: Slide, stepping: boolean): number[] => {
  const last = s.steps - 1;
  if (s.steps <= 1) return [0];
  if (stepping || s.exit) return Array.from({ length: s.steps }, (_, k) => k);
  if (s.ask) return [0, last];
  return [last];
};

// The parts are the slides to show, in order. Each part is a run of slides of one deck.
export const SlideViewer: React.FC<{ parts: SlidePart[]; mn: boolean; onClose?: () => void }> = ({ parts, mn, onClose }) => {
  // Parts are compared by their text, so a new array with the same slides does not reload the pictures
  const key = partsKey(parts);
  // The whiteboard beside the slides keeps its drawing for these slides
  const boardKey = `chem_board_${key}`;
  const { user } = useAuthUser();
  const teacher = useTeacherOnScreen(user);
  const [savedMode, setSavedMode] = useState<boolean | null>(readMode);
  const animated = savedMode ?? teacher;
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [notReady, setNotReady] = useState(false);
  const [pos, setPos] = useState(0); // which slide
  const [at, setAt] = useState(0); // which of its pictures
  const [stepThrough, setStepThrough] = useState(false); // «Step through» on this slide only
  const [grid, setGrid] = useState(false);
  const [shown, setShown] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Reads the picture list of each deck: the slides of the parts, with how many click steps each has
  useEffect(() => {
    let cancelled = false;
    const urls = [...new Set(parts.map(manifestOf))];
    Promise.all(
      urls.map(url =>
        fetch(url)
          .then(r => {
            if (!r.ok) throw new Error('not uploaded');
            return r.json() as Promise<Manifest>;
          })
          .then(m => [url, m] as const)
      )
    )
      .then(loaded => {
        if (cancelled) return;
        const manifests = new Map(loaded);
        const list: Slide[] = [];
        for (const part of parts) {
          for (const s of manifests.get(manifestOf(part))?.slides ?? []) {
            if (s.slide < part.from || s.slide > part.to) continue;
            list.push({ part, slide: s.slide, steps: Math.max(1, s.steps), ask: !!s.ask, exit: !!s.exit });
          }
        }
        setSlides(list);
      })
      .catch(() => {
        if (!cancelled) setNotReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  // Leaving full screen puts the focus back on the viewer, so the keys keep working there
  useEffect(() => {
    if (fullscreen) rootRef.current?.focus();
  }, [fullscreen]);

  const total = slides?.length ?? 0;
  const current = slides?.[pos];
  const stepping = animated || stepThrough;
  const pictures = current ? picturesOf(current, stepping) : [0];
  const step = pictures[Math.min(at, pictures.length - 1)];

  // Goes to slide i: at its first picture going forward, at its last coming back
  const goSlide = (i: number, back = false) => {
    if (!slides || i < 0 || i >= slides.length) return;
    setImageFailed(false);
    setStepThrough(false);
    setPos(i);
    setAt(back ? picturesOf(slides[i], animated).length - 1 : 0);
  };
  const next = () => {
    if (at < pictures.length - 1) {
      setImageFailed(false);
      setAt(at + 1);
    } else goSlide(pos + 1);
  };
  const prev = () => {
    if (at > 0) {
      setImageFailed(false);
      setAt(at - 1);
    } else goSlide(pos - 1, true);
  };
  const atStart = pos === 0 && at === 0;
  const atEnd = pos >= total - 1 && at >= pictures.length - 1;

  const setMode = (steps: boolean) => {
    setSavedMode(steps);
    try {
      localStorage.setItem(MODE_KEY, steps ? '1' : '0');
    } catch {
      // the choice then lasts until the page is reloaded
    }
    setStepThrough(false);
    setImageFailed(false);
    // Switching to the animation replays this slide from its start; switching back shows it whole
    setAt(steps || !current ? 0 : picturesOf(current, false).length - 1);
  };

  // Keys work while the viewer has focus: a click inside it focuses it (tabIndex -1)
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      if (grid) setGrid(false);
      else if (fullscreen) setFullscreen(false);
      else onClose?.();
      return;
    }
    if (grid) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && e.target === e.currentTarget)) {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev();
  };

  // Load the next picture in the background so the change is quick
  useEffect(() => {
    if (!slides || !current) return;
    const img = new Image();
    if (at < pictures.length - 1) img.src = pictureOf(current, pictures[at + 1]);
    else if (pos + 1 < slides.length) img.src = pictureOf(slides[pos + 1], picturesOf(slides[pos + 1], animated)[0]);
  }, [pos, at, slides, animated]);

  // Fades each picture in once it is on the page (a cached picture may not fire onLoad, so this does not wait for it)
  useEffect(() => {
    setShown(false);
    const id = window.setTimeout(() => setShown(true), 30);
    return () => window.clearTimeout(id);
  }, [pos, step]);

  if (notReady) {
    return (
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
        {mn
          ? 'Энэ слайд show ачаалж чадсангүй. Нэвтэрсэн эсэхээ шалгана уу, эсвэл багш зургийг байршуулаагүй байж магадгүй.'
          : 'This slide show could not be loaded. Check that you are signed in, or the teacher may not have uploaded the pictures yet.'}
      </div>
    );
  }

  if (slides && slides.length === 0) {
    return <div className="p-4 text-xs text-slate-600 dark:text-slate-300">{mn ? 'Энэ хэсэгт слайд байхгүй.' : 'No slides in this part.'}</div>;
  }

  if (!slides || !current) {
    return <div className="p-4 text-xs text-slate-600 dark:text-slate-300">{mn ? 'Ачаалж байна…' : 'Loading…'}</div>;
  }

  // In full screen the page is dark and the text light; in the page the viewer keeps the page's own colours
  const ink = fullscreen ? 'text-white' : 'text-slate-900 dark:text-white';
  const muted = fullscreen ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300';
  const ghost = fullscreen
    ? 'border-slate-600 text-slate-100 hover:bg-slate-800'
    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200';
  const track = fullscreen ? 'bg-slate-700' : 'bg-slate-200 dark:bg-slate-800';
  const shell = fullscreen
    ? 'fixed inset-0 z-[70] bg-slate-950 p-3 sm:p-6 flex flex-col gap-3'
    : 'space-y-3 p-3 sm:p-4 rounded-2xl border border-violet-200 dark:border-violet-900 bg-violet-50/40 dark:bg-slate-950';
  const stage = fullscreen
    ? 'relative flex-1 min-h-0 bg-white rounded-xl overflow-hidden'
    : 'relative bg-white rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-video';
  const chip = (on: boolean) =>
    `px-2 py-1 text-[11px] font-bold ${
      on ? 'bg-violet-600 text-white' : fullscreen ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 dark:text-slate-200 hover:bg-violet-100 dark:hover:bg-slate-800'
    }`;

  // A question slide waits on its question until the student asks for the answer
  const onQuestion = !stepping && current.ask && !current.exit && current.steps > 1 && at === 0;
  const wholeSlide = () => {
    setStepThrough(false);
    setImageFailed(false);
    setAt(picturesOf(current, false).length - 1);
  };
  const startStepping = () => {
    setStepThrough(true);
    setImageFailed(false);
    setAt(0);
  };

  // The line between Previous and Next: what this slide offers besides the next click
  let middle: React.ReactNode = null;
  if (onQuestion) {
    middle = (
      <button
        onClick={next}
        className="px-3 py-2 rounded-xl border border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 text-xs font-black"
      >
        {mn ? 'Эхлээд өөрөө бод · Хариуг харах' : 'Think first · Show the answer'}
      </button>
    );
  } else if (stepping && current.steps > 1) {
    middle = (
      <span className="flex flex-wrap items-center justify-center gap-2">
        <span className={`text-[11px] font-bold ${muted}`}>
          {mn ? `алхам ${at + 1}/${pictures.length}` : `step ${at + 1}/${pictures.length}`}
        </span>
        {stepThrough && !animated && (
          <button onClick={wholeSlide} className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${ghost}`}>
            {mn ? 'Бүтэн слайд' : 'Whole slide'}
          </button>
        )}
      </span>
    );
  } else if (current.steps > 1) {
    middle = (
      <button onClick={startStepping} className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${ghost}`}>
        {mn ? `▶ Алхамчлан үзэх (${current.steps})` : `▶ Step through (${current.steps})`}
      </button>
    );
  }

  return (
    <div ref={rootRef} tabIndex={-1} onKeyDown={onKeyDown} className={`${shell} outline-none`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`text-xs font-bold ${ink}`}>
          {current.part.deck.deckNo} · {deckTitle(current.part.deck, mn)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-[11px] font-bold ${muted}`}>
            {mn ? 'Слайд' : 'Slide'} {current.slide} · {pos + 1} / {total}
          </span>
          {/* One whole slide per click, or the animation steps (the choice is kept in this browser) */}
          <span
            className={`inline-flex rounded-lg border overflow-hidden ${ghost}`}
            role="group"
            aria-label={mn ? 'Слайдыг харуулах арга' : 'How the slides are shown'}
          >
            <button
              onClick={() => setMode(false)}
              aria-pressed={!animated}
              title={mn ? 'Нэг дарахад нэг бүтэн слайд' : 'One whole slide per click'}
              className={chip(!animated)}
            >
              {mn ? 'Бүтэн слайд' : 'Whole slides'}
            </button>
            <button
              onClick={() => setMode(true)}
              aria-pressed={animated}
              title={mn ? 'PowerPoint-ын анимацийг алхам алхмаар' : 'The PowerPoint animation, click by click'}
              className={chip(animated)}
            >
              {mn ? 'Анимацитай' : 'Animated'}
            </button>
          </span>
          {!fullscreen && (
            <button
              onClick={() => setGrid(g => !g)}
              aria-pressed={grid}
              title={mn ? 'Бүх слайдыг жижиг зургаар' : 'All slides as small pictures'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold ${
                grid ? 'bg-violet-600 border-violet-600 text-white' : ghost
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden />
              {mn ? `Бүгд (${total})` : `All (${total})`}
            </button>
          )}
          <button
            onClick={() => {
              setGrid(false);
              setFullscreen(f => !f);
            }}
            aria-label={fullscreen ? (mn ? 'Жижиг горим' : 'Exit full screen') : mn ? 'Бүтэн дэлгэц' : 'Full screen'}
            title={fullscreen ? (mn ? 'Жижиг горим (Esc)' : 'Exit full screen (Esc)') : mn ? 'Бүтэн дэлгэц' : 'Full screen'}
            className={`p-1.5 rounded-lg border ${ghost}`}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" aria-hidden /> : <Maximize2 className="w-3.5 h-3.5" aria-hidden />}
          </button>
          {onClose && (
            <button onClick={onClose} aria-label={mn ? 'Хаах' : 'Close'} className={`p-1.5 rounded-lg border ${ghost}`}>
              <X className="w-3.5 h-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      {grid ? (
        // Every slide of this part as a small picture (a question slide shows its question): a click opens it. The
        // pictures load as they scroll into view.
        <div className="space-y-2">
          <div className={`text-[11px] ${muted}`}>{mn ? 'Хэрэгтэй слайдаа дарж томруулна.' : 'Click a slide to open it.'}</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[70vh] overflow-y-auto pr-1">
            {slides.map((s, i) => (
              <button
                key={`${s.part.deck.file}-${s.slide}`}
                onClick={() => {
                  goSlide(i);
                  setGrid(false);
                  rootRef.current?.focus();
                }}
                aria-label={`${mn ? 'Слайд' : 'Slide'} ${s.slide}`}
                aria-current={i === pos ? 'true' : undefined}
                className={`relative aspect-video rounded-lg overflow-hidden border bg-white ${
                  i === pos ? 'border-violet-600 ring-2 ring-violet-600' : 'border-slate-200 dark:border-slate-700 hover:border-violet-400'
                }`}
              >
                <img
                  src={pictureOf(s, s.ask ? 0 : s.steps - 1)}
                  loading="lazy"
                  alt=""
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-contain select-none"
                />
                <span className="absolute left-1 top-1 rounded bg-slate-900/75 px-1.5 text-[10px] font-black text-white">{s.slide}</span>
                {s.ask && (
                  <span className="absolute right-1 top-1 rounded bg-amber-500 px-1.5 text-[10px] font-black text-white">
                    {mn ? 'асуулт' : 'question'}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* The slide fills the width; the whiteboard sits under it, as wide as the slide, and folds away. In full screen the
              slide fills the screen alone. The same viewer shows every lesson's slides on IGCSE, AS and A Level. */}
          <div className={fullscreen ? 'flex flex-1 min-h-0 flex-col' : 'flex flex-col gap-3'}>
            <div
              className={stage}
              onTouchStart={e => setTouchX(e.touches[0].clientX)}
              onTouchEnd={e => {
                if (touchX === null) return;
                const dx = e.changedTouches[0].clientX - touchX;
                if (dx < -40) next();
                else if (dx > 40) prev();
                setTouchX(null);
              }}
            >
              {imageFailed ? (
                <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-slate-600">
                  {mn ? 'Энэ зургийг ачаалж чадсангүй.' : 'This picture could not be loaded.'}
                </div>
              ) : (
                <img
                  key={`${pos}-${step}`}
                  src={pictureOf(current, step)}
                  alt={`${deckTitle(current.part.deck, mn)}: ${current.slide}`}
                  onError={() => setImageFailed(true)}
                  draggable={false}
                  className={`absolute inset-0 w-full h-full object-contain select-none transition-opacity duration-500 ${
                    shown ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
            </div>
            {!fullscreen && <Whiteboard storageKey={boardKey} mn={mn} />}
          </div>

          <div className={`h-1 rounded-full overflow-hidden ${track}`}>
            <div className="h-full bg-violet-600 transition-all duration-500" style={{ width: `${((pos + 1) / total) * 100}%` }} />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              onClick={prev}
              disabled={atStart}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 ${ghost}`}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden />
              {mn ? 'Өмнөх' : 'Previous'}
            </button>
            <div className="flex-1 flex justify-center text-center">{middle}</div>
            <button
              onClick={next}
              disabled={atEnd}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white text-xs font-black"
            >
              {mn ? 'Дараах' : 'Next'}
              <ChevronRight className="w-4 h-4" aria-hidden />
            </button>
          </div>
        </>
      )}
    </div>
  );
};

// The closing review slides of a lesson (exam practice and tips, error clinic, summary, concept map, self-check, why it
// matters, exit ticket), folded under its last step. They are not part of the lesson's steps, so the steps stay short;
// the pictures load only once the fold is opened.
export const ReviewSlides: React.FC<{ parts: SlidePart[]; mn: boolean }> = ({ parts, mn }) => {
  const [open, setOpen] = useState(false);
  const count = parts.reduce((sum, p) => sum + (p.to - p.from + 1), 0);
  if (count === 0) return null;
  return (
    <details
      data-review-slides
      onToggle={e => setOpen((e.currentTarget as HTMLDetailsElement).open)}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2"
    >
      <summary className="cursor-pointer select-none">
        <span className="text-sm font-black text-slate-900 dark:text-white">
          {mn ? `Давтлага ба шалгалтын бэлтгэл · ${count} слайд` : `Review and exam practice · ${count} slides`}
        </span>{' '}
        <span className="ml-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-black text-slate-600 dark:text-slate-300">
          {mn ? 'заавал биш' : 'optional'}
        </span>
        <span className="block text-xs text-slate-600 dark:text-slate-300">
          {mn
            ? 'Шалгалтын дасгал, зөвлөгөө, алдаа засах, хураангуй, концепт зураг. Хичээлийн алхамд ороогүй: шалгалтын өмнө давтахад.'
            : 'Exam practice and tips, error clinic, summary and concept map. Not part of the lesson steps: for revising before a test.'}
        </span>
      </summary>
      {open && (
        <div className="mt-2">
          <SlideViewer parts={parts} mn={mn} />
        </div>
      )}
    </details>
  );
};
