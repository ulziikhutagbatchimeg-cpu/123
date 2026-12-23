import React from 'react';
import { readAllProgress, useStored } from '../progress';
import { allProblems, readyProblems } from '../bank';
import { Empty, Panel, ProblemCard, SelfStatusChip } from '../ui';

// Туршилтын даалгавар: tables to fill, graphs to read, units and precision, from the problems marked practical
export const PracticalView: React.FC = () => {
  const progress = useStored(readAllProgress);
  const ready = readyProblems().filter(p => p.practical);
  const waiting = allProblems().filter(p => p.practical && p.status !== 'ready');

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Туршилтын даалгавар</h1>
        <p className="mt-1 text-sm text-slate-700">Хэмжилтийн хүснэгт бөглөх, график унших, нэгж хувиргах, хариуны нарийвчлалыг зөв сонгох дадлага.</p>
      </header>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">Шалгах дөрвөн зүйл</h2>
        <ul className="mt-2 grid grid-cols-1 gap-2 text-sm text-slate-800 sm:grid-cols-2">
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-bold">Хүснэгт:</span> багана бүрийн толгойд хэмжигдэхүүн ба нэгжийг бич (t, °C · ρ, г/л); мөр бүрийг ижил дарааллаар бод.</li>
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-bold">График:</span> тэнхлэгийн хэмжигдэхүүн, нэгжийг уншаад цэгийг хуваарийн хагас хүртэл нарийвчлалтай ав.</li>
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-bold">Нэгж:</span> 1 бар = 100 кПа, 1 л = 1 дм³ = 1000 см³, T = t + 273, 1 кЖ = 1000 Ж.</li>
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-bold">Нарийвчлал:</span> хариуны оронтой тоо хамгийн бага нарийвчлалтай өгөгдлөөс илүү байхгүй.</li>
        </ul>
      </Panel>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-slate-900">Бэлэн даалгавар: {ready.length}</h2>
        {ready.length === 0 ? (
          <Empty>Туршилтын бэлэн даалгавар одоогоор алга.</Empty>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {ready.map(p => <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
          </div>
        )}
        {waiting.length > 0 && <p className="text-xs text-slate-600">Өөр {waiting.length} туршилтын даалгавар (график, зурагтай) багш нягтлах шатанд байна.</p>}
      </section>
    </div>
  );
};
