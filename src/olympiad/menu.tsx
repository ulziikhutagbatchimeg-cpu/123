import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

// A menu that stays folded: one button shows what is chosen, and a click opens the list to choose from. The site's menus,
// the language and the home page's grade and stage use it, so the page stays clean. It closes on a choice, a click outside
// or Escape.

export interface MenuOption<T extends string> {
  id: T;
  label: React.ReactNode;
  note?: React.ReactNode; // a second, smaller line: a count, a short explanation
  icon?: React.ReactNode;
  href?: string; // a link (the site's screens); without it the option calls onSelect
  dim?: boolean; // shown lighter: nothing behind it yet, though it can still be chosen
  lang?: string;
  group?: string; // options of one kind sit together under a small heading; a new group starts with a line
}

export const Dropdown = <T extends string>({
  button,
  ariaLabel,
  options,
  value,
  onSelect,
  align = 'left',
  full = false,
  buttonClass,
  width = 'w-64',
  footer
}: {
  button: React.ReactNode;
  ariaLabel: string;
  options: MenuOption<T>[];
  value?: T;
  onSelect?: (id: T) => void;
  align?: 'left' | 'right';
  full?: boolean; // the button takes the whole width, and the list too
  buttonClass?: string;
  width?: string;
  footer?: React.ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  // A list that would run past the screen's edge moves back inside it (a phone, or a menu in the middle of the bar)
  useLayoutEffect(() => {
    if (!open || !pop.current) return setShift(0);
    const r = pop.current.getBoundingClientRect();
    const room = window.innerWidth - 8;
    setShift(r.right > room ? room - r.right : r.left < 8 ? 8 - r.left : 0);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const place = full ? 'left-0 right-0' : `${align === 'right' ? 'right-0' : 'left-0'} ${width} max-w-[calc(100vw-1.5rem)]`;
  const row = (selected: boolean, dim?: boolean) =>
    `flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
      selected ? 'bg-amber-500 font-bold text-white' : `${dim ? 'text-slate-500' : 'text-slate-800'} font-semibold hover:bg-slate-100`
    }`;

  return (
    <div className={`relative ${full ? 'block w-full' : 'inline-block'}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={ariaLabel}
        className={
          buttonClass ??
          'flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 hover:border-slate-400'
        }
      >
        {button}
        <ChevronDown className={`h-4 w-4 shrink-0 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={pop}
          style={shift ? { transform: `translateX(${shift}px)` } : undefined}
          className={`absolute z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl ${place}`}
        >
          <ul className="space-y-0.5">
            {options.map((o, i) => {
              const selected = o.id === value;
              const newGroup = i > 0 && o.group !== options[i - 1].group;
              const head = (newGroup || i === 0) && o.group;
              const inner = (
                <>
                  {o.icon && <span className="mt-0.5 shrink-0">{o.icon}</span>}
                  <span className="min-w-0 flex-1" lang={o.lang}>
                    <span className="block">{o.label}</span>
                    {o.note && <span className={`block text-[11px] font-normal ${selected ? 'text-white/85' : 'text-slate-500'}`}>{o.note}</span>}
                  </span>
                  {selected && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                </>
              );
              return (
                <li key={o.id || '_'} className={newGroup ? 'mt-1 border-t border-slate-100 pt-1' : undefined}>
                  {head && <p className="px-3 pb-0.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{head}</p>}
                  {o.href ? (
                    <a href={o.href} onClick={() => setOpen(false)} aria-current={selected ? 'page' : undefined} className={row(selected, o.dim)}>
                      {inner}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelect?.(o.id);
                      }}
                      aria-pressed={selected}
                      className={row(selected, o.dim)}
                    >
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {footer && <div className="border-t border-slate-100 px-3 pb-1.5 pt-2 text-[11px] text-slate-500">{footer}</div>}
        </div>
      )}
    </div>
  );
};
