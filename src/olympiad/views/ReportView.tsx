import React from 'react';
import { CATEGORIES, CHOOSABLE_CATEGORIES, RECORD_STATUSES, STAGES, nameOf } from '../taxonomy';
import { IMPORT_SUMMARY as S, PACKETS } from '../data/catalogue';
import { ARCHIVE_SUMMARY as A } from '../data/archive';
import { allProblems, filterProblems } from '../bank';
import { T, getLang, tr } from '../i18n';
import { DataTable, Fold, Panel } from '../ui';

const sure = (s: string) =>
  ({ strong: tr('тодорхой', 'clear'), medium: tr('нотолгоотой', 'with evidence'), weak: tr('нотолгоо сул: багш нягтална', 'weak evidence: the teacher checks') })[s] ?? s;

// Why a packet of the archive is not yet on the site, as scripts/olympiad-bank.mjs writes it
const LEFT_EN: Record<string, string> = {
  'текстгүй скан': 'scans without text',
  'текст нь хуучин фонтоор эвдэрсэн': 'text broken by an old font',
  'зураг хуудас': 'picture pages',
  'бодлогын гарчиг, сонгох асуулт илэрсэнгүй': 'no problem headings or choice questions found',
  'шат эсвэл ангилал нь тодорхойгүй': 'stage or category unknown',
  'бодлогын тексттэй файл алга': 'no file with the problem text'
};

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

const ymd = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

export const ReportView: React.FC = () => {
  const problems = allProblems();
  const archive = problems.filter(p => p.origin === 'archive');
  const practice = problems.filter(p => p.origin === 'practice');
  const imported = archive.filter(p => p.imported);

  // The problems of the site by grade or category and stage
  const grid = CHOOSABLE_CATEGORIES.map(c => [nameOf(c), ...STAGES.map(s => String(filterProblems(archive, { category: c.id, stage: s.id }).length || '—'))]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900"><T mn="Импортын тайлан" en="Import report" /></h1>
        <p className="mt-1 text-sm text-slate-700">
          {tr(
            `Сүүлийн импорт: ${ymd(S.importedAt)}; бодлогыг хуваасан: ${ymd(A.builtAt)}. Файлын нэрс бүхий дэлгэрэнгүй тайлан зөвхөн багшийн компьютерт үлдэнэ.`,
            `Last import: ${ymd(S.importedAt)}; problems cut: ${ymd(A.builtAt)}. The detailed report with file names stays on the teacher's computer.`
          )}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-base font-bold text-slate-900">{tr('Архив', 'Archive')}</h2>
          <Row label={tr('ZIP дахь файл', 'Files in the ZIP')} value={S.archiveFiles} note={tr('Бүртгэлийн мөр, CSV ба унших заавар', 'Registry rows, the CSV and the reading notes')} />
          <Row label={tr('Бүртгэлийн мөр («Файлын бүртгэл.csv»)', 'Registry rows («Файлын бүртгэл.csv»)')} value={S.registryRows} />
          <Row label={tr('Уншсан файл', 'Files read')} value={S.filesRead} />
          <Row label={tr('Бодлоготой файл', 'Files with problems')} value={S.problemFiles} />
          <Row label={tr('Бодолт, шалгуурын файл', 'Solution and mark-scheme files')} value={S.solutionFiles} />
          <Row label={tr('Удирдамж, ерөнхий материал', 'Guidance and general material')} value={S.guidanceFiles} note={tr('Бодлогын сангаас тусад нь', 'Kept apart from the problem bank')} />
          <Row label={tr('Хувийн мэдээлэлтэй файл', 'Files with personal data')} value={S.privateFiles} note={tr('Бүртгэл, дүн, шагнал: сайт, нийтийн репод орохгүй', 'Registration, results, awards: never on the site or the public repository')} />
          <Row label={tr('Зураг файл', 'Picture files')} value={S.pictureFiles} />
          <Row label={tr('Яг ижил хуулбар', 'Exact copies')} value={S.exactCopies} />
          <Row label={tr('Ангиар салгасан эх PDF', 'PDFs also split by grade')} value={S.multiGradeOriginals} note={tr('Салгасан хувилбар нь тус тусдаа тоологдсон', 'The split versions are counted on their own')} />
        </Panel>

        <Panel>
          <h2 className="text-base font-bold text-slate-900">{tr('Бодлого, багц', 'Problems and papers')}</h2>
          <Row label={tr('Шалгалтын багц', 'Exam papers')} value={S.packets} note={tr('Нэг шат, нэг анги, нэг оны нэг материал, хувилбаруудтайгаа', 'One paper of one stage, grade and year, with its versions')} />
          <Row label={tr('Бодлогын дугаар уншигдсан багц', 'Papers whose problem numbers were read')} value={S.packetsWithProblems} />
          <Row label={tr('Текстгүй скан, зурагтай багц', 'Papers that are scans or pictures')} value={S.packetsToRead} note={tr('Гараар уншиж оруулах', 'To be read in by hand')} />
          <Row label={tr('Хуучин фонтоор текст нь эвдэрсэн багц', 'Papers whose text is broken by an old font')} value={S.packetsGarbled} />
          <Row label={tr('Илрүүлсэн бодлого', 'Problems found')} value={S.problemsFound} note={tr('Тексттэй багцаас', 'In the papers with text')} />
          <Row label={tr('Давхардал нэгтгэсэн', 'Duplicates merged')} value={S.duplicatesMerged} note={tr('Ижил бодлогын өөр хувилбар дахь бичлэг', 'Records of the same problem in another version')} />
          <Row label={tr('Хувилбар болгон нэгтгэсэн файл', 'Files merged as versions')} value={S.versionsMerged} note={tr('PDF ба Word, ангиар салгасан хуулбар', 'PDF and Word, copies split by grade')} />
          <Row label={tr('Багш нягтлах шаардлагатай файл', 'Files the teacher still has to check')} value={S.needsCheck} />
        </Panel>
      </div>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">{tr('Архивын текстээс сайтад оруулсан бодлого', 'Problems put on the site from the archive text')}</h2>
        <p className="mt-1 text-xs text-slate-600">
          {tr(
            'Тексттэй багц бүрийг бодлогын гарчгаар («1-р зэрэглэл», «Бодлого 1», «Problem 1») хувааж, шат, ангиллыг хавтсаас нь, сэдэв, төрөл, түвшинг үгээр нь тогтоосон. Бүгд «Багш нягтлах» төлөвтэй.',
            'Each paper with text was cut at its problem headings («1-р зэрэглэл», «Бодлого 1», «Problem 1»); the stage and category come from its folder, the topic, kind and level from its words. All are «Awaiting teacher check».'
          )}
        </p>
        <Row label={tr('Багц', 'Papers')} value={A.packets} />
        <Row label={tr('Бодлого', 'Problems')} value={A.problems} />
        <Row label={tr('Сонгох асуулт (тест)', 'Multiple-choice questions')} value={A.choiceQuestions} note={tr('Хариултын түлхүүр архивт алга', 'The archive has no answer key')} />
        <Row label={tr('Эх бодолттой', 'With the source solution')} value={A.withSourceAnswer} />
        <Row label={tr('Сайтад ороогүй багц', 'Papers not yet on the site')} value={A.packetsLeft} note={Object.entries(A.leftByReason).map(([w, n]) => `${getLang() === 'en' ? LEFT_EN[w] ?? w : w} ${n}`).join(' · ')} />
      </Panel>

      <Panel>
        <h2 className="text-base font-bold text-slate-900">{tr('Сайтын бодлогын сан', "The site's problem bank")}</h2>
        <p className="mt-1 text-xs text-slate-600">{tr('Импортолсон, шалгасан, дасгалд бэлэн бодлогыг тусад нь тоолно.', 'Imported, checked and ready problems are counted apart.')}</p>
        <Row label={tr('Сайтад оруулсан олимпиадын эх бодлого', 'Olympiad source problems on the site')} value={archive.length} note={tr(`${PACKETS.length} багцаас; ${imported.length} нь текстээс автоматаар`, `from ${PACKETS.length} papers; ${imported.length} cut automatically from the text`)} />
        {RECORD_STATUSES.map(s => (
          <Row key={s.id} label={`— «${nameOf(s)}»`} value={archive.filter(p => p.status === s.id).length} />
        ))}
        <Row label={tr('Шалгасан багц (сэдвийн давтамжид тоологдоно)', 'Checked papers (counted in the topic frequencies)')} value={PACKETS.filter(k => k.checked).length} />
        <Row label={tr('Сайтад зориулсан «Нэмэлт дадлага»', '«Extra practice» written for the site')} value={practice.length} note={tr('Олимпиадын эх бодлогоос тусад нь', 'Apart from the olympiad source problems')} />
      </Panel>

      <Fold title={tr('Эх бодлого: анги, ангилал × шат', 'Source problems: grade or category × stage')} summary={tr('Сайтад орсон бодлогын хуваарилалт', 'How the problems on the site are spread')} defaultOpen>
        <DataTable head={[tr('Анги, ангилал', 'Grade or category'), ...STAGES.map(nameOf)]} rows={grid} />
        <p className="text-xs text-slate-600">
          {tr('А бүлгийн бодлого 9-р ангид, Б бүлгийнх 12-р ангид тоологдоно.', 'Group A problems count under grade 9, group B problems under grade 12.')}
        </p>
      </Fold>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-base font-bold text-slate-900">{tr('Шатаар (бүртгэлийн файл)', 'By stage (registry files)')}</h2>
          {Object.entries(S.byStage).map(([k, v]) => <Row key={k} label={k} value={v} />)}
        </Panel>
        <Panel>
          <h2 className="text-base font-bold text-slate-900">{tr('Файлын төрлөөр', 'By kind of file')}</h2>
          {Object.entries(S.byType).map(([k, v]) => <Row key={k} label={k} value={v} />)}
        </Panel>
      </div>

      {S.placed && S.placed.files > 0 && (
        <Fold
          title={tr('05, 06 хавтаснаас шатанд оруулсан файл', 'Files of folders 05 and 06 placed in a stage')}
          summary={tr(
            `${S.placed.files} файл: бэлтгэл, сорилго, ерөнхий материал ба шат тодорхойгүй файлыг уншиж шатанд нь оруулсан`,
            `${S.placed.files} files: preparation, selection tests, general material and files of unknown stage, read and placed in their stage`
          )}
        >
          {S.placed.rules.map(r => (
            <Row key={r.why} label={r.why} note={`${r.to} · ${sure(r.sure)}`} value={r.files} />
          ))}
        </Fold>
      )}
    </div>
  );
};
