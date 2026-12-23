import React from 'react';
import { RECORD_STATUSES } from '../taxonomy';
import { IMPORT_SUMMARY as S, PACKETS } from '../data/catalogue';
import { allProblems } from '../bank';
import { Fold, Panel } from '../ui';

const SURE: Record<string, string> = { strong: 'тодорхой', medium: 'нотолгоотой', weak: 'нотолгоо сул: багш нягтална' };

// The import report: the real counts of the last import of the archive, and the site's own bank, with the problems
// imported, checked and ready for practice counted apart. Counts only: no file names, and nothing from the files with
// personal data.
const Row: React.FC<{ label: string; value: React.ReactNode; note?: string }> = ({ label, value, note }) => (
  <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0">
    <span className="text-slate-700">
      {label}
      {note && <span className="block text-xs text-slate-500">{note}</span>}
    </span>
    <span className="shrink-0 font-bold tabular-nums text-slate-900">{value}</span>
  </div>
);

export const ReportView: React.FC = () => {
  const problems = allProblems();
  const archive = problems.filter(p => p.origin === 'archive');
  const practice = problems.filter(p => p.origin === 'practice');
  const when = new Date(S.importedAt);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Импортын тайлан</h1>
        <p className="mt-1 text-sm text-slate-700">
          Сүүлийн импорт: {`${when.getFullYear()}.${String(when.getMonth() + 1).padStart(2, '0')}.${String(when.getDate()).padStart(2, '0')}`}. Файлын нэрс бүхий
          дэлгэрэнгүй тайлан зөвхөн багшийн компьютерт үлдэнэ.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-base font-bold text-slate-900">Архив</h2>
          <Row label="ZIP дахь файл" value={S.archiveFiles} note="Бүртгэлийн мөр, CSV ба унших заавар" />
          <Row label="Бүртгэлийн мөр («Файлын бүртгэл.csv»)" value={S.registryRows} />
          <Row label="Уншсан файл" value={S.filesRead} />
          <Row label="Бодлоготой файл" value={S.problemFiles} />
          <Row label="Бодолт, шалгуурын файл" value={S.solutionFiles} />
          <Row label="Удирдамж, ерөнхий материал" value={S.guidanceFiles} note="Бодлогын сангаас тусад нь" />
          <Row label="Хувийн мэдээлэлтэй файл" value={S.privateFiles} note="Бүртгэл, дүн, шагнал: сайт, нийтийн репод орохгүй" />
          <Row label="Зураг файл" value={S.pictureFiles} />
          <Row label="Яг ижил хуулбар" value={S.exactCopies} />
          <Row label="Ангиар салгасан эх PDF" value={S.multiGradeOriginals} note="Салгасан хувилбар нь тус тусдаа тоологдсон" />
        </Panel>

        <Panel>
          <h2 className="text-base font-bold text-slate-900">Бодлого, багц</h2>
          <Row label="Шалгалтын багц" value={S.packets} note="Нэг шат, нэг анги, нэг оны нэг материал, хувилбаруудтайгаа" />
          <Row label="Бодлогын дугаар уншигдсан багц" value={S.packetsWithProblems} />
          <Row label="Текстгүй скан, зурагтай багц" value={S.packetsToRead} note="Гараар уншиж оруулах" />
          <Row label="Хуучин фонтоор текст нь эвдэрсэн багц" value={S.packetsGarbled} />
          <Row label="Илрүүлсэн бодлого" value={S.problemsFound} note="Тексттэй багцаас" />
          <Row label="Давхардал нэгтгэсэн" value={S.duplicatesMerged} note="Ижил бодлогын өөр хувилбар дахь бичлэг" />
          <Row label="Хувилбар болгон нэгтгэсэн файл" value={S.versionsMerged} note="PDF ба Word, ангиар салгасан хуулбар" />
          <Row label="Багш нягтлах шаардлагатай файл" value={S.needsCheck} />
        </Panel>
      </div>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">Сайтын бодлогын сан</h2>
        <p className="mt-1 text-xs text-slate-600">Импортолсон, шалгасан, дасгалд бэлэн бодлогыг тусад нь тоолно.</p>
        <Row label="Сайтад оруулсан олимпиадын эх бодлого" value={archive.length} note={`${PACKETS.length} багцаас`} />
        {RECORD_STATUSES.map(s => (
          <Row key={s.id} label={`— «${s.label}»`} value={archive.filter(p => p.status === s.id).length} />
        ))}
        <Row label="Шалгасан багц (сэдвийн давтамжид тоологдоно)" value={PACKETS.filter(k => k.checked).length} />
        <Row label="Сайтад зориулсан «Нэмэлт дадлага»" value={practice.length} note="Олимпиадын эх бодлогоос тусад нь" />
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-base font-bold text-slate-900">Шатаар (бүртгэлийн файл)</h2>
          {Object.entries(S.byStage).map(([k, v]) => <Row key={k} label={k} value={v} />)}
        </Panel>
        <Panel>
          <h2 className="text-base font-bold text-slate-900">Файлын төрлөөр</h2>
          {Object.entries(S.byType).map(([k, v]) => <Row key={k} label={k} value={v} />)}
        </Panel>
      </div>

      {S.placed && S.placed.files > 0 && (
        <Fold
          title="05, 06 хавтаснаас шатанд оруулсан файл"
          summary={`${S.placed.files} файл: бэлтгэл, сорилго, ерөнхий материал ба шат тодорхойгүй файлыг уншиж шатанд нь оруулсан`}
        >
          {S.placed.rules.map(r => (
            <Row key={r.why} label={r.why} note={`${r.to} · ${SURE[r.sure] ?? r.sure}`} value={r.files} />
          ))}
        </Fold>
      )}
    </div>
  );
};
