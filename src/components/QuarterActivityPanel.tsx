import React, { useMemo, useState } from 'react';
import type { CourseChoice } from '../context/AppContext';
import type { Enrollment, saveQuarterActivity } from '../lib/cloud';
import { chaptersOf, type Checklist } from '../lib/chapterChecklist';
import {
  ACTIVITY_MAX,
  activityBreakdown,
  defaultUpTo,
  liveQuarter,
  NOTE_MAX,
  parseMark,
  QUARTERS,
  quarterKey,
  suggestActivity,
  suggestNote,
  type Quarter
} from '../lib/quarterActivity';

// The teacher's activity mark of a school quarter, 0 to 10, for the students of the chosen classes (Student record). Each
// student's mark is suggested from their checklist: every lesson passed up to the chosen chapter is the full mark (for 0620,
// chapter 4 Electrochemistry), otherwise the share of those lessons passed. The teacher may change any mark, then saves at
// once those whose mark or word changed onto the students' enrollments; each student then sees their mark on Home, where the
// latest quarter's mark rises live as lessons are passed. A student who has moved on since their mark was saved is shown,
// with the mark they see, so the record can be brought up to date.

export interface ActivityRow {
  uid: string;
  name: string;
  cls: string;
  checklist: Checklist | null;
}

export const QuarterActivityPanel: React.FC<{
  course: CourseChoice;
  rows: ActivityRow[];
  enrolments: Enrollment[];
  save?: typeof saveQuarterActivity;
  onSaved: () => void;
  mn: boolean;
}> = ({ course, rows, enrolments, save, onSaved, mn }) => {
  const [quarter, setQuarter] = useState<Quarter>(1);
  const [upToChoice, setUpTo] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [state, setState] = useState<{ busy: boolean; note: string | null; error: string | null }>({ busy: false, note: null, error: null });
  const key = quarterKey(quarter);
  const chapters = chaptersOf(course);
  // The chapters counted: from the programme's first (1, or 23 on the A Level site) up to the one chosen, by default its 4th
  const from = chapters[0]?.number ?? 1;
  const upTo = upToChoice !== null && chapters.some(c => c.number === upToChoice) ? upToChoice : defaultUpTo(chapters.map(c => c.number));

  // The students who can be marked: enrolled in this programme (approved or paused)
  const enrolmentOf = useMemo(
    () => new Map(enrolments.filter(e => e.programme === course && (e.status === 'approved' || e.status === 'suspended')).map(e => [e.uid, e] as const)),
    [enrolments, course]
  );
  const markable = rows.filter(r => enrolmentOf.has(r.uid));
  const classes = [...new Set(markable.map(r => r.cls))].sort();
  // By default the grade-10 classes when there are any, else every class
  const [picked, setPicked] = useState<string[] | null>(null);
  const chosen = picked ?? (classes.some(c => c.startsWith('10')) ? classes.filter(c => c.startsWith('10')) : classes);
  const list = markable
    .filter(r => chosen.includes(r.cls))
    .sort((a, b) => a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name));

  const lines = list.map(r => {
    const enrolment = enrolmentOf.get(r.uid)!;
    const suggestion = suggestActivity(r.checklist, upTo);
    const breakdown = r.checklist ? activityBreakdown(r.checklist, upTo) : null;
    const saved = enrolment.activity[key];
    const draftKey = `${key}|${r.uid}`;
    const text = drafts[draftKey] ?? String(saved ?? suggestion?.score ?? 0);
    const mark = parseMark(text);
    // The word to the student: the one typed, else the one saved while the mark is the one saved (it was written for that
    // mark), else one suggested from the mark and the breakdown
    const noteKey = `${key}|${r.uid}|note`;
    const noteSaved = enrolment.activityNote[key]?.text;
    const noteSuggested = suggestNote(mark ?? suggestion?.score ?? 0, breakdown, upTo, from);
    const noteText = drafts[noteKey] ?? (mark === saved ? noteSaved : undefined) ?? noteSuggested;
    // Saved only when the mark or the word differs from what is saved, so a student whose mark stays gets no new notice
    const changed = saved === undefined || mark !== saved || noteText.trim() !== (noteSaved ?? '');
    // The student has passed more (or fewer) lessons since the mark was saved
    const behind = !!suggestion && saved !== undefined && suggestion.score !== saved;
    // The mark the student sees on Home: the latest quarter marked follows their lessons live, never below the one saved
    // (lib/quarterActivity liveMark); an earlier quarter, the one saved
    const seen = saved !== undefined && suggestion && liveQuarter(enrolment.activity) === quarter ? Math.max(saved, suggestion.score) : saved;
    return { r, enrolment, suggestion, breakdown, saved, seen, draftKey, text, mark, noteKey, noteSaved, noteSuggested, noteText, changed, behind };
  });
  const toSave = lines.filter(l => l.changed);
  const invalid = lines.filter(l => l.mark === null).length;
  const tooLong = lines.filter(l => l.noteText.length > NOTE_MAX).length;
  const savedCount = lines.filter(l => l.saved !== undefined).length;
  const behindCount = lines.filter(l => l.behind).length;

  const toggleClass = (c: string) => setPicked(chosen.includes(c) ? chosen.filter(x => x !== c) : [...chosen, c]);
  const useSuggestions = () =>
    setDrafts(prev => {
      const next = { ...prev };
      lines.forEach(l => {
        next[l.draftKey] = String(l.suggestion?.score ?? 0);
      });
      return next;
    });
  // Every word back to the one suggested for the student's mark as it stands
  const useSuggestedNotes = () =>
    setDrafts(prev => {
      const next = { ...prev };
      lines.forEach(l => {
        next[l.noteKey] = suggestNote(l.mark ?? l.suggestion?.score ?? 0, l.breakdown, upTo, from);
      });
      return next;
    });
  const saveAll = async () => {
    if (!save || invalid > 0 || tooLong > 0 || toSave.length === 0) return;
    const count = toSave.length;
    setState({ busy: true, note: null, error: null });
    try {
      // Each mark goes with what it was given for and the teacher's word, which the student opens on Home and gets in
      // their bell
      const savedAt = new Date().toISOString();
      await save(
        key,
        toSave.map(l => ({
          enrollmentId: l.enrolment.id,
          score: l.mark as number,
          detail: l.breakdown ? { upTo, savedAt, chapters: l.breakdown } : null,
          note: l.noteText.trim() ? { text: l.noteText.trim(), savedAt } : null
        }))
      );
      setDrafts(prev => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(`${key}|`))));
      setState({
        busy: false,
        error: null,
        note: mn
          ? `${count} сурагчийн ${quarter}-р улирлын идэвхийг хадгаллаа. Тэд нүүр хуудсандаа өөрийн оноо, задаргаагаа харж, багшийн үгийг хонхондоо мэдэгдлээр авна.`
          : `Saved the quarter ${quarter} activity of ${count} students. They see their own mark and breakdown on Home, and get your word as a notice in their bell.`
      });
      onSaved();
    } catch (e) {
      setState({ busy: false, note: null, error: String((e as { code?: string }).code ?? (e as Error).message) });
    }
  };

  const chip = (on: boolean) =>
    `px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
      on ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-700 border-slate-300 hover:border-violet-400'
    }`;
  const th = 'px-2 py-2 text-left text-[11px] font-bold text-slate-600 whitespace-nowrap';
  const td = 'px-2 py-1.5 text-xs whitespace-nowrap';

  return (
    <details className="bg-white border border-slate-300 rounded-2xl shadow-sm group">
      <summary className="cursor-pointer list-none p-4 flex flex-wrap items-center gap-2">
        <span className="text-slate-400 group-open:rotate-90 transition-transform">▶</span>
        <span className="text-sm font-black text-slate-900">{mn ? 'Улирлын идэвхийн оноо (0–10)' : 'Quarter activity mark (0–10)'}</span>
        <span className="text-[11px] text-slate-500">
          {mn
            ? `${quarter}-р улирал · ${chosen.join(', ') || '—'} · ${savedCount}/${lines.length} хадгалсан`
            : `Quarter ${quarter} · ${chosen.join(', ') || '—'} · ${savedCount}/${lines.length} saved`}
        </span>
      </summary>
      <div className="px-4 pb-4 space-y-3">
        <p className="text-xs text-slate-700">
          {mn
            ? `Санал болгох оноо: ${upTo}-р бүлэг хүртэлх бүх хичээлээ давсан бол ${ACTIVITY_MAX}, үгүй бол давсан хичээлийнх нь хувиар (хамгийн ихдээ ${ACTIVITY_MAX - 1}). Оноог засаж болно. Хадгалсны дараа сурагч бүр нүүр хуудсандаа «${quarter}-р улирлын идэвх» гэж өөрийн оноогоо л харна; оноон дээр дарахад хадгалсан үеийн задаргаа (бүлэг бүрийн хичээл, алхам, сэдвийн тест, +10 ажил) гарна. «Сурагчид хэлэх үг»-ийг сурагч бүрийн тоонд тохируулж санал болгосон, засаж болно; хадгалахад тухайн сурагчид л хонхоор мэдэгдэл болж очно. Зөвхөн оноо эсвэл үг нь өөрчлөгдсөн (шараар тэмдэглэсэн) сурагчид хадгалагдана; бусдад дахин мэдэгдэл очихгүй. Хамгийн сүүлд оноо тавьсан улирлын оноо сурагч хичээл давах бүрд нүүр хуудсанд нь шууд нэмэгдэнэ (хадгалсан онооноос доош буухгүй).`
            : `Suggested mark: ${ACTIVITY_MAX} when every lesson up to chapter ${upTo} is passed, otherwise the share of those lessons passed (at most ${ACTIVITY_MAX - 1}). You may change any mark. Once saved, each student sees only their own mark on Home; clicking it opens what it was given for at the time (each chapter's lessons, steps, topic tests and +10 work). The word to each student is suggested from their own numbers and may be changed; saving sends it to that student alone, as a notice in their bell. Only the students whose mark or word changed (marked in yellow) are saved; the others get no new notice. The mark of the latest quarter marked rises on each student's Home as soon as they pass a lesson (never below the mark saved).`}
        </p>
        {behindCount > 0 && (
          <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
            {mn
              ? `${behindCount} сурагчийн ахиц хадгалсан онооноос хойш өөрчлөгдсөн (Санал нь шар). Сүүлийн улирлын оноо ахицаар шууд нэмэгддэг тул ахисан сурагч шинэ оноогоо нүүр хуудсандаа аль хэдийн харж байна («Хадгалсан» баганад →). «Саналын оноог бүгдэд нь тавих» дарж хадгалбал бүртгэлд орж, шинэ үг нь мэдэгдлээр очно.`
              : `${behindCount} student(s) have moved on since their mark was saved (suggestion in yellow). The latest quarter's mark rises live, so a student who moved on already sees the new mark on Home (→ under Saved). "Use the suggested marks" and saving puts it on record and sends the new word as a notice.`}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase">{mn ? 'Улирал' : 'Quarter'}</span>
          {QUARTERS.map(q => (
            <button key={q} type="button" onClick={() => setQuarter(q)} className={chip(quarter === q)} aria-pressed={quarter === q}>
              {q}
            </button>
          ))}
          <span className="ml-3 text-[11px] font-bold text-slate-500 uppercase">{mn ? 'Хүртэл' : 'Up to'}</span>
          <select value={upTo} onChange={e => setUpTo(Number(e.target.value))} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs">
            {chapters.map(c => (
              <option key={c.id} value={c.number}>
                {c.number}. {mn ? c.titleMn : c.titleEn}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase">{mn ? 'Анги' : 'Class'}</span>
          {classes.map(c => (
            <button key={c} type="button" onClick={() => toggleClass(c)} className={chip(chosen.includes(c))} aria-pressed={chosen.includes(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-300">
          <table className="w-full border-collapse">
            <thead className="bg-slate-100 border-b border-slate-300">
              <tr>
                <th className={th}>#</th>
                <th className={th}>{mn ? 'Нэр' : 'Name'}</th>
                <th className={th}>{mn ? 'Анги' : 'Class'}</th>
                <th className={th}>{mn ? `Хичээл (${from}–${upTo}-р бүлэг)` : `Lessons (ch ${from}–${upTo})`}</th>
                <th className={th}>{mn ? 'Санал' : 'Suggested'}</th>
                <th className={th}>{mn ? `Оноо (0–${ACTIVITY_MAX})` : `Mark (0–${ACTIVITY_MAX})`}</th>
                <th className={th}>{mn ? 'Хадгалсан' : 'Saved'}</th>
                <th className={th}>{mn ? 'Сурагчид хэлэх үг (мэдэгдлээр очно)' : 'Word to the student (sent as a notice)'}</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.r.uid} className={`border-b border-slate-200 ${l.changed ? 'bg-amber-50' : ''}`}>
                  <td className={`${td} text-slate-500`}>{i + 1}</td>
                  <td className={`${td} font-bold text-slate-900`}>{l.r.name}</td>
                  <td className={td}>{l.r.cls}</td>
                  <td className={td}>
                    {l.suggestion ? `${l.suggestion.passed}/${l.suggestion.total}` : <span className="text-slate-400">{mn ? 'мэдээлэлгүй' : 'no data'}</span>}
                  </td>
                  <td
                    className={`${td} font-bold ${l.behind ? 'text-amber-800 bg-amber-100' : ''}`}
                    title={l.behind ? (mn ? 'Хадгалсан онооноос хойш ахиц өөрчлөгдсөн' : 'Progress has changed since the mark was saved') : undefined}
                  >
                    {l.suggestion ? l.suggestion.score : 0}
                  </td>
                  <td className={td}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={l.text}
                      onChange={e => setDrafts(prev => ({ ...prev, [l.draftKey]: e.target.value }))}
                      aria-label={mn ? `${l.r.name}: оноо` : `${l.r.name}: mark`}
                      className={`w-14 px-2 py-1 rounded border text-xs font-bold text-center ${l.mark === null ? 'border-rose-500 bg-rose-50' : 'border-slate-300'}`}
                    />
                  </td>
                  <td className={`${td} ${l.saved !== undefined && l.saved === l.mark ? 'text-emerald-700 font-bold' : 'text-slate-500'}`}>
                    {l.saved !== undefined ? `${l.saved}/${ACTIVITY_MAX}` : '—'}
                    {l.seen !== undefined && l.saved !== undefined && l.seen > l.saved && (
                      <span
                        className="ml-1 font-bold text-emerald-700"
                        title={mn ? `Сурагч нүүр хуудсандаа ${l.seen} гэж харж байна` : `The student sees ${l.seen} on Home`}
                      >
                        → {l.seen}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 align-top">
                    <textarea
                      value={l.noteText}
                      rows={3}
                      onChange={e => setDrafts(prev => ({ ...prev, [l.noteKey]: e.target.value }))}
                      aria-label={mn ? `${l.r.name}: сурагчид хэлэх үг` : `${l.r.name}: word to the student`}
                      className={`w-80 min-w-[16rem] px-2 py-1 rounded border text-xs leading-snug ${
                        l.noteText.length > NOTE_MAX ? 'border-rose-500 bg-rose-50' : l.noteSaved !== undefined && l.noteSaved === l.noteText ? 'border-emerald-300' : 'border-slate-300'
                      }`}
                    />
                  </td>
                </tr>
              ))}
              {lines.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-4 text-center text-xs text-slate-500">
                    {mn ? 'Сонгосон ангид бүртгэлтэй сурагч алга.' : 'No enrolled students in the classes chosen.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={saveAll}
            disabled={!save || state.busy || invalid > 0 || tooLong > 0 || toSave.length === 0}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {state.busy
              ? mn ? 'Хадгалж байна…' : 'Saving…'
              : mn ? `Сайтад хадгалах (${toSave.length} сурагч)` : `Save on the site (${toSave.length} students)`}
          </button>
          <button type="button" onClick={useSuggestions} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100">
            {mn ? 'Саналын оноог бүгдэд нь тавих' : 'Use the suggested marks'}
          </button>
          <button type="button" onClick={useSuggestedNotes} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100">
            {mn ? 'Санал болгох үгийг бүгдэд нь тавих' : 'Use the suggested words'}
          </button>
          {invalid > 0 && (
            <span className="text-xs font-bold text-rose-700">
              {mn ? `${invalid} оноо 0–${ACTIVITY_MAX} бүхэл тоо биш байна.` : `${invalid} mark(s) are not whole numbers from 0 to ${ACTIVITY_MAX}.`}
            </span>
          )}
          {tooLong > 0 && (
            <span className="text-xs font-bold text-rose-700">
              {mn ? `${tooLong} үг ${NOTE_MAX} тэмдэгтээс урт байна.` : `${tooLong} word(s) are longer than ${NOTE_MAX} characters.`}
            </span>
          )}
          {state.note && <span className="text-xs font-bold text-emerald-700">{state.note}</span>}
          {state.error && (
            <span className="text-xs font-bold text-rose-700">
              {mn ? 'Хадгалж чадсангүй: ' : 'Could not save: '}
              <span className="font-mono">{state.error}</span>
            </span>
          )}
        </div>
      </div>
    </details>
  );
};
