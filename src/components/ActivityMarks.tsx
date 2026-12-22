import React, { useState } from 'react';
import type { CourseChoice } from '../context/AppContext';
import { chaptersOf, PASS_ABOVE, type Checklist } from '../lib/chapterChecklist';
import { BONUS_POINTS } from '../lib/lessonGate';
import {
  ACTIVITY_MAX,
  activityBreakdown,
  breakdownTotals,
  defaultUpTo,
  liveMark,
  liveQuarter,
  markOf,
  QUARTERS,
  quarterKey,
  type ActivityChapter,
  type ActivityDetail,
  type ActivityNote,
  type Quarter,
  type Tally
} from '../lib/quarterActivity';
import { ChevronDown, Target } from 'lucide-react';

// The teacher's activity mark of each quarter on Home, the student's own only. Pressing a mark opens the teacher's word with it
// (also sent to the student's bell, lib/myNotices) and what it was given for:
// the breakdown the teacher's page saved with it (each chapter's lessons passed, which the mark counts, the lesson steps,
// the end-of-topic tests and the +10 bonus work), and the rule. A mark saved before the breakdown was kept shows the
// student's checklist as it is now instead, and says so. The latest quarter the teacher has marked is live: its mark and
// breakdown follow the student's lessons as they are passed, never below the mark the teacher saved (liveMark).

const dateText = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};
const pct = (t: Tally) => (t.total > 0 ? Math.round((100 * t.done) / t.total) : 0);

export const ActivityMarks: React.FC<{
  course: CourseChoice;
  activity: Record<string, number>;
  details: Record<string, ActivityDetail>;
  notes: Record<string, ActivityNote>;
  checklist: Checklist;
  mn: boolean;
}> = ({ course, activity, details, notes, checklist, mn }) => {
  const [open, setOpen] = useState<Quarter | null>(null);
  const t = (en: string, m: string) => (mn ? m : en);
  const chapters = chaptersOf(course);
  // The chapters a quarter counts: as saved with its mark, else the programme's first (1, or 23 on the A Level site) to its 4th
  const upToOf = (q: Quarter) => details?.[quarterKey(q)]?.upTo ?? defaultUpTo(chapters.map(c => c.number));
  const current = liveQuarter(activity);
  const marks = QUARTERS.flatMap(q => {
    const saved = activity[quarterKey(q)];
    if (typeof saved !== 'number') return [];
    const live = q === current;
    return [{ q, saved, live, score: live ? liveMark(saved, checklist, upToOf(q)) : saved }];
  });
  if (marks.length === 0) return null;
  const titleOf = (n: number) => {
    const ch = chapters.find(c => c.number === n);
    return ch ? `${n}. ${mn ? ch.titleMn : ch.titleEn}` : String(n);
  };

  const opened = marks.find(m => m.q === open);
  const saved = opened ? details?.[quarterKey(opened.q)] : undefined;
  const note = opened ? notes?.[quarterKey(opened.q)] : undefined;
  const upTo = opened ? upToOf(opened.q) : defaultUpTo(chapters.map(c => c.number));
  const live = checklist.chapters.length > 0 ? activityBreakdown(checklist, upTo) : [];
  // The quarter going on shows the progress as it is now; an earlier one, as it was when the teacher gave the mark
  const showingLive = !!opened?.live && live.length > 0;
  const rows: ActivityChapter[] = showingLive ? live : (saved?.chapters ?? live);
  const from = rows[0]?.n ?? chapters[0]?.number ?? 1;
  const sum = breakdownTotals(rows);
  const nowLessons = breakdownTotals(live).lessons;

  const cell = (v: Tally) =>
    v.total === 0 ? (
      <span className="text-slate-400">—</span>
    ) : (
      <span className={v.done >= v.total ? 'font-bold text-emerald-700 dark:text-emerald-300' : ''}>
        {v.done}/{v.total}
      </span>
    );
  const th = 'px-1.5 sm:px-2 py-1.5 text-left text-[11px] font-bold text-slate-600 dark:text-slate-300 align-bottom';
  const td = 'px-1.5 sm:px-2 py-1.5 text-xs whitespace-nowrap';

  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap gap-2">
        {marks.map(({ q, score, live: isLive }) => (
          <button
            key={q}
            type="button"
            onClick={() => setOpen(o => (o === q ? null : q))}
            aria-expanded={open === q}
            title={
              isLive
                ? t('Rises as you pass lessons. Show what it is made of', 'Хичээл давах бүрд шууд нэмэгдэнэ. Юунаас бүрдсэнийг харах')
                : t('Show what this mark was given for', 'Оноо юунаас бүрдсэнийг харах')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-sm text-emerald-900 hover:border-emerald-500 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
          >
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            {t(`Quarter ${q} activity:`, `${q}-р улирлын идэвх:`)}
            <b>
              {score}/{ACTIVITY_MAX}
            </b>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open === q ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        ))}
      </div>

      {opened && (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-3 text-slate-800 shadow-sm dark:border-emerald-800 dark:bg-slate-900 dark:text-slate-100">
          <p className="text-sm font-bold">
            {t(`Quarter ${opened.q} activity ${opened.score}/${ACTIVITY_MAX}: what it is made of`, `${opened.q}-р улирлын идэвх ${opened.score}/${ACTIVITY_MAX}: задаргаа`)}
          </p>
          {/* The teacher's word with the mark, also sent to the student's bell; dated, since a live mark may have risen since */}
          {note && (
            <div className="rounded-lg border-l-4 border-emerald-500 bg-emerald-50 px-3 py-2 text-sm text-slate-800 dark:bg-emerald-950/40 dark:text-slate-100">
              <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                {t('Your teacher says', 'Багшийн үг')}
                {dateText(note.savedAt) && <span className="font-normal normal-case"> · {dateText(note.savedAt)}</span>}
              </div>
              <p className="mt-0.5 whitespace-pre-line">{note.text}</p>
            </div>
          )}
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {showingLive
              ? t(
                  `Your progress as it is now, chapters ${from}–${upTo}. This quarter's mark rises as soon as you pass a lesson.${
                    saved && opened.score > opened.saved ? ` Your teacher gave ${opened.saved} on ${dateText(saved.savedAt)}; you have moved on since.` : ''
                  }`,
                  `Одоогийн ахиц чинь, ${from}–${upTo}-р бүлэг. Энэ улирлын оноо чинь хичээл давах бүрд шууд нэмэгдэнэ.${
                    saved && opened.score > opened.saved ? ` Багш ${dateText(saved.savedAt)}-нд ${opened.saved} гэж тавьсан; түүнээс хойш ахижээ.` : ''
                  }`
                )
              : saved
              ? t(
                  `As it was when your teacher gave the mark on ${dateText(saved.savedAt)}, chapters ${from}–${upTo}.`,
                  `Багш ${dateText(saved.savedAt)}-нд оноо тавих үеийн байдал, ${from}–${upTo}-р бүлэг.`
                )
              : t(
                  `Your progress as it is now, chapters ${from}–${upTo} (the breakdown was not kept when this mark was given).`,
                  `Одоогийн ахиц чинь, ${from}–${upTo}-р бүлэг (энэ оноог тавихад задаргаа хадгалагдаагүй).`
                )}
          </p>

          {rows.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className={th}>{t('Chapter', 'Бүлэг')}</th>
                    <th className={th}>{t('Lessons passed', 'Давсан хичээл')}</th>
                    <th className={th}>{t('Lesson steps', 'Хичээлийн алхам')}</th>
                    <th className={th}>{t('Topic tests', 'Сэдвийн тест')}</th>
                    <th className={th}>{t(`+${BONUS_POINTS} work`, `+${BONUS_POINTS} ажил`)}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.n} className="border-b border-slate-100 dark:border-slate-800">
                      <td className={`${td} sm:max-w-[16rem] sm:truncate`} title={titleOf(r.n)}>
                        <span className="sm:hidden">{t(`Ch ${r.n}`, `${r.n}-р бүлэг`)}</span>
                        <span className="hidden sm:inline">{titleOf(r.n)}</span>
                      </td>
                      <td className={td}>{cell(r.lessons)}</td>
                      <td className={td}>{cell(r.steps)}</td>
                      <td className={td}>{cell(r.topics)}</td>
                      <td className={td}>{cell(r.bonus)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold dark:bg-slate-800">
                    <td className={td}>{t('Total', 'Нийт')}</td>
                    <td className={td}>{cell(sum.lessons)}</td>
                    <td className={td}>{cell(sum.steps)}</td>
                    <td className={td}>{cell(sum.topics)}</td>
                    <td className={td}>{cell(sum.bonus)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500">{t('Your site has not recorded any progress yet.', 'Сайтад ахиц чинь бүртгэгдээгүй байна.')}</p>
          )}

          {rows.length > 0 && (
            <ul className="space-y-1 text-xs">
              <li>
                <b>{t('Everything to do', 'Нийт хийх зүйл')}:</b> {sum.all.done}/{sum.all.total} ({pct(sum.all)}%){' '}
                <span className="text-slate-500">{t('— lessons, steps and topic tests', '— хичээл, алхам, сэдвийн тест')}</span>
              </li>
              <li>
                <b>{t(`+${BONUS_POINTS} bonus points`, `+${BONUS_POINTS} нэмэлт оноо`)}:</b> {sum.bonus.done * BONUS_POINTS}/{sum.bonus.total * BONUS_POINTS}
              </li>
              <li>
                <b>{t('The mark', 'Оноо')}:</b>{' '}
                {t(
                  `counts only the lessons passed: ${sum.lessons.done}/${sum.lessons.total} → ${markOf(sum.lessons.done, sum.lessons.total)}/${ACTIVITY_MAX}. Every lesson passed is ${ACTIVITY_MAX}; otherwise the share passed, at most ${ACTIVITY_MAX - 1}.`,
                  `зөвхөн давсан хичээлээс бодогдоно: ${sum.lessons.done}/${sum.lessons.total} → ${markOf(sum.lessons.done, sum.lessons.total)}/${ACTIVITY_MAX}. Бүх хичээлээ давсан бол ${ACTIVITY_MAX}, үгүй бол давсан хувиар (хамгийн ихдээ ${ACTIVITY_MAX - 1}).`
                )}
                {(saved || showingLive) && markOf(sum.lessons.done, sum.lessons.total) !== opened.score && (
                  <span className="text-slate-500"> {t(`Your teacher set the mark to ${opened.score}.`, `Багш оноог ${opened.score} гэж тавьсан.`)}</span>
                )}
              </li>
              {!showingLive && saved && nowLessons.total > 0 && nowLessons.done > sum.lessons.done && (
                <li className="text-emerald-700 dark:text-emerald-300">
                  {t(`Since then: ${nowLessons.done}/${nowLessons.total} lessons passed now.`, `Түүнээс хойш: одоо ${nowLessons.done}/${nowLessons.total} хичээл давсан байна.`)}
                </li>
              )}
            </ul>
          )}
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t(
              `Lesson steps: write the prediction, answer the quick check, do the practice, and in a chapter's last lesson the self-check of its objectives and key words. Lesson passed: exit ticket above ${PASS_ABOVE}%. +${BONUS_POINTS} work (not required): the simulation and all the practice.`,
              `Хичээлийн алхам: таамаглал бичих, түргэн шалгалт, бие даах дасгал, бүлгийн сүүлийн хичээлд зорилт, түлхүүр үгийн өөрийн үнэлгээ. Хичээл давсан: гарах билет ${PASS_ABOVE}%-аас дээш. +${BONUS_POINTS} ажил (заавал биш): симуляц, бүх дасгал.`
            )}
          </p>
        </div>
      )}
    </div>
  );
};
