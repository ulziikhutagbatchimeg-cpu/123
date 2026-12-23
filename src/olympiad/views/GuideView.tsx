import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, Sigma } from 'lucide-react';
import { ANSWER_TIPS, CONSTANTS, CONVERSIONS, GUIDE, type Bi, type GuideFormula, type GuideSection, type Line } from '../data/guide';
import { filterProblems, openProblems } from '../bank';
import { href, replaceParams, type Route } from '../router';
import { T, tr, useLang } from '../i18n';
import { Dropdown } from '../menu';
import { Fold, Panel } from '../ui';

// «Томьёоны гарын авлага»: a quick reference for calculation problems. Each topic lists its formulas folded, so the folded
// page is itself a formula sheet; opening one shows its symbols and units, a short theory, how it comes about or how to use
// it, a worked example and a common slip. A menu chooses one topic (#/guide?t=<topic>), and a search finds a formula
// across the topics. Constants and unit conversions are folded at the top.

// A formula or a text with the guide's markup: _{…} subscript, ^{…} superscript; one character needs no braces
const markup = (s: string, depth = 0): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  let buf = '';
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ((ch === '_' || ch === '^') && i + 1 < s.length && s[i + 1] !== ' ') {
      let inner: string;
      let next: number;
      if (s[i + 1] === '{') {
        const end = s.indexOf('}', i + 2);
        if (end < 0) {
          buf += ch;
          i += 1;
          continue;
        }
        inner = s.slice(i + 2, end);
        next = end + 1;
      } else {
        inner = s[i + 1];
        next = i + 2;
      }
      if (buf) out.push(buf);
      buf = '';
      const body = depth < 1 ? markup(inner, depth + 1) : inner;
      out.push(ch === '_' ? <sub key={`${depth}-${i}`}>{body}</sub> : <sup key={`${depth}-${i}`}>{body}</sup>);
      i = next;
      continue;
    }
    buf += ch;
    i += 1;
  }
  if (buf) out.push(buf);
  return out;
};

const M: React.FC<{ s: string; className?: string }> = ({ s, className }) => <span className={className}>{markup(s)}</span>;

// A text in the language chosen; mixed puts the English on its own lighter line
const BiText: React.FC<{ b: Bi; block?: boolean }> = ({ b, block }) => <T mn={<M s={b.mn} />} en={<M s={b.en} />} block={block} />;

// A formula line: most are the same in both languages; those with words follow the language (mixed: the Mongolian)
const lineText = (l: Line, lang: string): string => (typeof l === 'string' ? l : lang === 'en' ? l.en : l.mn);

const matches = (f: GuideFormula, q: string): boolean => {
  const all = [f.name.mn, f.name.en, ...f.formula.map(l => (typeof l === 'string' ? l : `${l.mn} ${l.en}`)), f.theory.mn, f.theory.en, ...f.symbols.map(s => `${s.s} ${s.mn} ${s.en}`)]
    .join(' ')
    .toLowerCase()
    .replace(/[_^{}]/g, '');
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(w => all.includes(w));
};

const FormulaFold: React.FC<{ f: GuideFormula; open: boolean }> = ({ f, open }) => {
  const lang = useLang();
  const both = lang === 'mixed';
  const steps = lang === 'en' ? f.steps.en : f.steps.mn;
  const answer = lang === 'en' ? f.example.a.en : f.example.a.mn;
  return (
    <Fold
      title={<BiText b={f.name} />}
      summary={<M s={f.formula.map(l => lineText(l, lang)).join('   ·   ')} className="text-sm font-semibold text-slate-800" />}
      defaultOpen={open}
    >
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5">
        {f.formula.map((l, i) => (
          <p key={i} className="text-base font-semibold text-slate-900">
            <M s={lineText(l, lang)} />
          </p>
        ))}
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500"><T mn="Тэмдэглэгээ ба нэгж" en="Symbols and units" /></p>
        <table className="mt-1 w-full text-left text-sm">
          <tbody>
            {f.symbols.map(s => (
              <tr key={s.s} className="border-b border-slate-100 align-top last:border-0">
                <td className="whitespace-nowrap py-1 pr-3 font-semibold text-slate-900"><M s={s.s} /></td>
                <td className="py-1 pr-3 text-slate-700"><T mn={<M s={s.mn} />} en={<M s={s.en} />} /></td>
                <td className="whitespace-nowrap py-1 text-slate-600"><M s={lang === 'en' ? s.unit[1] : s.unit[0]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500"><T mn="Товч онол" en="Short theory" /></p>
        <p className="mt-1"><BiText b={f.theory} block /></p>
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500"><T mn="Задаргаа: хэрхэн хэрэглэх" en="Breakdown: how to use it" /></p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5">
          {steps.map((s, i) => (
            <li key={i}>
              <M s={s} />
              {both && <span lang="en" className="block text-[0.92em] opacity-75"><M s={f.steps.en[i] ?? ''} /></span>}
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-xl border border-sky-200 bg-sky-50/60 px-3 py-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-sky-800"><T mn="Жишээ бодлого" en="Worked example" /></p>
        <p className="mt-1 font-semibold text-slate-900"><BiText b={f.example.q} block /></p>
        <ol className="mt-2 space-y-0.5 border-l-2 border-sky-300 pl-3">
          {answer.map((a, i) => (
            <li key={i}>
              <M s={a} />
              {both && f.example.a.en[i] !== a && <span lang="en" className="block text-[0.92em] opacity-75"><M s={f.example.a.en[i] ?? ''} /></span>}
            </li>
          ))}
        </ol>
      </div>

      {f.tip && (
        <p className="rounded-xl border border-rose-200 bg-rose-50/60 px-3 py-2 text-sm text-rose-900">
          <span className="font-bold">{tr('Түгээмэл алдаа', 'Common slip')}: </span>
          <BiText b={f.tip} />
        </p>
      )}
    </Fold>
  );
};

export const GuideView: React.FC<{ route: Route }> = ({ route }) => {
  const lang = useLang();
  const chosen = route.params.get('t') ?? '';
  const [query, setQuery] = useState(route.params.get('q') ?? '');
  const q = query.trim();
  // A link to another search opens on this screen without drawing it afresh: the box takes the address's word then
  const routeQ = route.params.get('q') ?? '';
  useEffect(() => {
    if (routeQ !== q) setQuery(routeQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeQ]);
  const open = openProblems();

  const choose = (t: string) => replaceParams('guide', { t: t || undefined, q: q || undefined });
  const shown: { section: GuideSection; formulas: GuideFormula[] }[] = useMemo(
    () =>
      GUIDE.filter(s => !chosen || s.id === chosen)
        .map(section => ({ section, formulas: q ? section.formulas.filter(f => matches(f, q)) : section.formulas }))
        .filter(x => x.formulas.length > 0),
    [chosen, q]
  );
  const total = GUIDE.reduce((n, s) => n + s.formulas.length, 0);
  const found = shown.reduce((n, x) => n + x.formulas.length, 0);
  const current = GUIDE.find(s => s.id === chosen);

  return (
    <div className="space-y-5">
      <header>
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
          <Sigma className="h-4 w-4" aria-hidden="true" /> <T mn="Гарын авлага" en="Quick reference" />
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"><T mn="Томьёоны гарын авлага" en="Formula guide" block /></h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          <T
            block
            mn="Тооцоот бодлогод хэрэглэдэг томьёо, товч онол, задаргаа, нэгж, жишээ бодлого. Хаалттай үед томьёо нь харагдана; нээвэл тайлбар, жишээ нь гарна."
            en="The formulas of calculation problems with a short theory, a breakdown, units and a worked example. Folded, each shows its formula; open it for the explanation and the example."
          />
        </p>
      </header>

      <Panel className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Dropdown<string>
            full
            ariaLabel={tr('Сэдэв сонгох', 'Choose the topic')}
            buttonClass="flex w-full items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left text-sm font-bold text-slate-900 hover:border-amber-400"
            value={chosen}
            onSelect={choose}
            button={<span className="min-w-0 flex-1 truncate">{current ? tr(current.name.mn, current.name.en) : tr('Бүх сэдэв', 'Every topic')}</span>}
            options={[
              { id: '', label: tr('Бүх сэдэв', 'Every topic'), note: `${total} ${tr('томьёо', 'formulas')}` },
              ...GUIDE.map(s => ({ id: s.id, label: tr(s.name.mn, s.name.en), note: `${s.formulas.length} ${tr('томьёо', 'formulas')}` }))
            ]}
          />
          <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 focus-within:border-amber-400">
            <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                replaceParams('guide', { t: chosen || undefined, q: e.target.value.trim() || undefined });
              }}
              placeholder={tr('Томьёо хайх: Нернст, pH, Kp, хагас задрал…', 'Search: Nernst, pH, Kp, half-life…')}
              aria-label={tr('Томьёо хайх', 'Search the formulas')}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>
        {(q || chosen) && (
          <p className="text-xs text-slate-600">
            {found} / {total} {tr('томьёо', 'formulas')}
            {found === 0 && ` · ${tr('олдсонгүй: өөр үгээр хайгаарай', 'none found: try another word')}`}
          </p>
        )}
      </Panel>

      {!q && !chosen && (
        <Fold title={<T mn="Тогтмол, нэгж хувиргалт, хариу бичих" en="Constants, unit conversions, writing the answer" />} summary={<M s={lang === 'en' ? 'R, N_A, F, h, c, V_m, K_w · atm ↔ Pa · L ↔ m³' : 'R, N_A, F, h, c, V_m, K_w · атм ↔ Па · л ↔ м³'} />} tone="amber">
          <table className="w-full text-left text-sm">
            <tbody>
              {CONSTANTS.map(c => (
                <tr key={c.s} className="border-b border-amber-100 align-top last:border-0">
                  <td className="whitespace-nowrap py-1 pr-3 font-semibold text-slate-900"><M s={c.s} /></td>
                  <td className="py-1 pr-3 text-slate-700"><BiText b={c.name} /></td>
                  <td className="py-1 text-slate-800"><M s={lang === 'en' ? c.value.en : c.value.mn} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500"><T mn="Нэгж хувиргалт" en="Unit conversions" /></p>
            <ul className="mt-1 space-y-0.5">
              {CONVERSIONS.map((c, i) => (
                <li key={i}><M s={lang === 'en' ? c.en : c.mn} /></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500"><T mn="Хариу бичихдээ" en="When writing the answer" /></p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {ANSWER_TIPS.map((t, i) => (
                <li key={i}><BiText b={t} block /></li>
              ))}
            </ul>
          </div>
        </Fold>
      )}

      {shown.map(({ section, formulas }) => {
        const n = filterProblems(open, { topic: section.topics[0] }).length;
        return (
          <section key={section.id} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 className="text-lg font-bold text-slate-900"><BiText b={section.name} /></h2>
              {n > 0 && (
                <a href={href('topics', { topic: section.topics[0] })} className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 underline">
                  {tr('Энэ сэдвийн бодлого', 'Problems on this topic')} ({n}) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <p className="text-sm text-slate-600"><BiText b={section.intro} block /></p>
            <div className="space-y-2">
              {formulas.map(f => (
                <FormulaFold key={`${f.id}-${q ? 'q' : ''}`} f={f} open={!!q && found <= 2} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};
