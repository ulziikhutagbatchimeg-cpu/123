import React, { useState } from 'react';
import { ChevronDown, Trophy } from 'lucide-react';
import type { EnrollmentStatus, OlympiadAccess } from '../lib/cloud';
import { olympiadUrl } from '../lib/levelSites';

const btn = 'px-2.5 py-1.5 rounded-lg text-xs font-bold border disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
const primary = `${btn} bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700`;
const plain = `${btn} text-slate-800 border-slate-400 hover:bg-slate-300`;
const danger = `${btn} text-rose-700 border-rose-500/40 hover:bg-rose-500/10`;

const ORDER: Record<EnrollmentStatus, number> = { requested: 0, approved: 1, suspended: 2, rejected: 3 };

export const olympiadStatusText = (status: EnrollmentStatus, mn: boolean) =>
  status === 'requested'
    ? (mn ? 'Хүсэлт ирсэн' : 'Asked')
    : status === 'approved'
      ? (mn ? 'Эрхтэй' : 'Has the right')
      : status === 'suspended'
        ? (mn ? 'Түр хаасан' : 'Paused')
        : (mn ? 'Татгалзсан' : 'Declined');

interface Props {
  mn: boolean;
  items: OlympiadAccess[];
  busy: boolean;
  onSet: (students: OlympiadAccess[], status: EnrollmentStatus) => void;
  onRemove: (item: OlympiadAccess) => void;
}

// The olympiad right in the teacher's enrollment panel: every student who has it or asked for it, with the decisions, in one
// fold. Students are given the right here or from their rows below (one at a time, or all the students chosen at once).
export const OlympiadAccessPanel: React.FC<Props> = ({ mn, items, busy, onSet, onRemove }) => {
  const waiting = items.filter(i => i.status === 'requested').length;
  const granted = items.filter(i => i.status === 'approved').length;
  // Open while a request waits; the teacher may fold or open it any time
  const [open, setOpen] = useState<boolean | null>(null);
  const isOpen = open ?? waiting > 0;
  const list = [...items].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || (a.grade ?? '~').localeCompare(b.grade ?? '~') || a.name.localeCompare(b.name)
  );

  const actions = (i: OlympiadAccess) => {
    if (i.status === 'approved') {
      return (
        <button type="button" className={danger} disabled={busy} onClick={() => onSet([i], 'suspended')}>
          {mn ? 'Эрхийг хаах' : 'Take the right away'}
        </button>
      );
    }
    return (
      <>
        <button type="button" className={primary} disabled={busy} onClick={() => onSet([i], 'approved')}>
          {i.status === 'suspended' ? (mn ? 'Сэргээх' : 'Restore') : (mn ? 'Эрх олгох' : 'Give the right')}
        </button>
        {i.status === 'requested' && (
          <button type="button" className={danger} disabled={busy} onClick={() => onSet([i], 'rejected')}>
            {mn ? 'Татгалзах' : 'Decline'}
          </button>
        )}
      </>
    );
  };

  return (
    <section className="rounded-xl border border-amber-400 bg-amber-50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-2 px-4 py-3 text-left"
      >
        <Trophy className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span className="text-sm font-black text-amber-950">{mn ? 'Химийн олимпиадын эрх' : 'Chemistry Olympiad right'}</span>
        <span className="text-xs text-amber-900">· {mn ? `${granted} эрхтэй` : `${granted} with the right`}</span>
        {waiting > 0 && (
          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
            {mn ? `${waiting} хүсэлт` : `${waiting} asked`}
          </span>
        )}
        <ChevronDown aria-hidden="true" className={`ml-auto h-4 w-4 shrink-0 text-amber-900 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="space-y-3 border-t border-amber-300 px-4 py-3">
          <p className="text-xs leading-relaxed text-slate-700">
            {mn
              ? 'Олимпиадын сайт зөвхөн багш болон энд эрх олгосон сурагчдад нээгдэнэ. Сурагч нэвтэрч ороод эрх хүсэж болно, эсвэл доорх жагсаалтаас сурагчдаа сонгоод «Олимпиадын эрх олгох» товчийг дарна. Энэ эрх сурагчийн хөтөлбөрийн элсэлтийг өөрчлөхгүй.'
              : 'The olympiad site opens only for the teacher and the students given the right here. A student may sign in there and ask, or choose students in the list below and press «Give the olympiad right». The right does not change the student’s programme enrollment.'}{' '}
            <a href={olympiadUrl()} className="font-bold text-amber-800 underline">{mn ? 'Олимпиадын сайт' : 'The olympiad site'}</a>
          </p>
          {list.length === 0 ? (
            <p className="text-xs text-slate-600">{mn ? 'Одоогоор эрхтэй эсвэл хүсэлт илгээсэн сурагч алга.' : 'No student has the right or has asked yet.'}</p>
          ) : (
            <ul className="space-y-1.5">
              {list.map(i => (
                <li key={i.uid} className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-slate-900">{i.name}</span>
                    <span className="block text-xs text-slate-600">
                      {i.grade ?? (mn ? 'Анги алга' : 'No class')} · {olympiadStatusText(i.status, mn)}
                      {(i.decidedAt || i.requestedAt) && ` · ${new Date(i.decidedAt || i.requestedAt).toLocaleDateString()}`}
                    </span>
                  </span>
                  {actions(i)}
                  <button type="button" className={plain} disabled={busy} onClick={() => onRemove(i)}>
                    {mn ? 'Устгах' : 'Remove'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
