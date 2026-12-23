import React, { useState } from 'react';
import { readAllProgress, useStored } from '../progress';
import { openProblems } from '../bank';
import { T, tr } from '../i18n';
import { Empty, Panel, ProblemCard, SelfStatusChip } from '../ui';

const PAGE = 24;

// Туршилтын даалгавар: tables to fill, graphs to read, units and precision, from the problems marked practical (the checked
// ones first, then those read from the archive)
export const PracticalView: React.FC = () => {
  const progress = useStored(readAllProgress);
  const list = openProblems().filter(p => p.practical);
  const checked = list.filter(p => p.status === 'ready').length;
  const [shown, setShown] = useState(PAGE);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900"><T mn="Туршилтын даалгавар" en="Practical tasks" /></h1>
        <p className="mt-1 text-sm text-slate-700">
          <T
            block
            mn="Хэмжилтийн хүснэгт бөглөх, график унших, нэгж хувиргах, хариуны нарийвчлалыг зөв сонгох дадлага."
            en="Practice filling in measurement tables, reading graphs, converting units and giving answers to the right precision."
          />
        </p>
      </header>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">{tr('Шалгах дөрвөн зүйл', 'Four things to check')}</h2>
        <ul className="mt-2 grid grid-cols-1 gap-2 text-sm text-slate-800 sm:grid-cols-2">
          <li className="rounded-xl bg-slate-50 p-3">
            <span className="font-bold">{tr('Хүснэгт', 'Table')}:</span>{' '}
            {tr('багана бүрийн толгойд хэмжигдэхүүн ба нэгжийг бич (t, °C · ρ, г/л); мөр бүрийг ижил дарааллаар бод.', 'head each column with the quantity and its unit (t, °C · ρ, g/l); work every row in the same order.')}
          </li>
          <li className="rounded-xl bg-slate-50 p-3">
            <span className="font-bold">{tr('График', 'Graph')}:</span>{' '}
            {tr('тэнхлэгийн хэмжигдэхүүн, нэгжийг уншаад цэгийг хуваарийн хагас хүртэл нарийвчлалтай ав.', 'read the quantity and unit of each axis, and read points to half a division.')}
          </li>
          <li className="rounded-xl bg-slate-50 p-3">
            <span className="font-bold">{tr('Нэгж', 'Units')}:</span> {tr('1 бар = 100 кПа, 1 л = 1 дм³ = 1000 см³, T = t + 273, 1 кЖ = 1000 Ж.', '1 bar = 100 kPa, 1 l = 1 dm³ = 1000 cm³, T = t + 273, 1 kJ = 1000 J.')}
          </li>
          <li className="rounded-xl bg-slate-50 p-3">
            <span className="font-bold">{tr('Нарийвчлал', 'Precision')}:</span>{' '}
            {tr('хариуны оронтой тоо хамгийн бага нарийвчлалтай өгөгдлөөс илүү байхгүй.', 'give no more significant figures than the least precise data.')}
          </li>
        </ul>
      </Panel>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">
          {tr('Даалгавар', 'Tasks')}: {list.length}
          {list.length > 0 && <span className="ml-2 text-xs font-semibold text-slate-600">{tr(`багш баталсан ${checked}`, `${checked} checked by the teacher`)}</span>}
        </h2>
        {list.length === 0 ? (
          <Empty>{tr('Туршилтын даалгавар одоогоор алга.', 'No practical tasks yet.')}</Empty>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {list.slice(0, shown).map(p => <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
            </div>
            {list.length > shown && (
              <button type="button" onClick={() => setShown(n => n + PAGE)} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400">
                {tr(`Дахиад харуулах (${list.length - shown} үлдсэн)`, `Show more (${list.length - shown} left)`)}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
};
