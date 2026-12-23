import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TOPICS, labelOf, nameOf, type TopicId } from '../taxonomy';
import { readAllProgress, useStored } from '../progress';
import { filterProblems, lessonFor, openProblems, problemById } from '../bank';
import { href } from '../router';
import { T, getLang, tr } from '../i18n';
import type { Problem } from '../types';
import { BaseLinks, BookList, Chem, Empty, Fold, GuideLinks, Panel, ProblemCard, SelfStatusChip } from '../ui';

const PAGE = 12;

// A topic as a preparation lesson, in this order: prior knowledge → short theory → a source example worked step by step →
// the same method alone → an unfamiliar problem whose method the student chooses → common mistakes, and what to do next.
// The lesson's own steps use problems the teacher has checked; the topic's other problems follow, archive ones included.
export const TopicLessonView: React.FC<{ topicId: string }> = ({ topicId }) => {
  const topic = TOPICS.find(t => t.id === topicId);
  const progress = useStored(readAllProgress);
  const lesson = lessonFor(topicId);
  const open = openProblems();
  const [shown, setShown] = useState(PAGE);
  const back = (
    <a href={href('topics')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {tr('Сэдэв ба бодлого', 'Topics and problems')}
    </a>
  );

  if (!topic) {
    return (
      <div className="space-y-4">
        {back}
        <Empty>{tr('Ийм сэдэв алга.', 'No such topic.')}</Empty>
      </div>
    );
  }

  const inTopic = filterProblems(open, { topic: topic.id as TopicId });
  const list = (ids: string[]) => ids.map(problemById).filter((p): p is Problem => !!p && p.status === 'ready');
  const more = (items: Problem[], hideMethod = false) => (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {items.slice(0, shown).map(p => <ProblemCard key={p.id} problem={p} hideMethod={hideMethod} note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
      </div>
      {items.length > shown && (
        <button type="button" onClick={() => setShown(n => n + PAGE)} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-amber-400">
          {tr(`Дахиад харуулах (${items.length - shown} үлдсэн)`, `Show more (${items.length - shown} left)`)}
        </button>
      )}
    </>
  );

  if (!lesson) {
    return (
      <div className="space-y-5">
        {back}
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{nameOf(topic)}</h1>
        <GuideLinks topics={[topic.id]} />
        <Empty>{tr('Энэ сэдвийн бэлтгэлийн хичээл бэлтгэгдэж байна. Доорх бодлогоор бэлтгэж болно.', 'The lesson for this topic is being prepared. You can practise with the problems below.')}</Empty>
        {inTopic.length > 0 ? more(inTopic) : <p className="text-sm text-slate-600">{tr('Энэ сэдвийн бодлого одоогоор алга.', 'No problems on this topic yet.')}</p>}
      </div>
    );
  }

  const example = lesson.exampleId ? problemById(lesson.exampleId) : undefined;
  const same = list(lesson.sameMethodIds);
  const unfamiliar = list(lesson.unfamiliarIds);
  const sequence = [example, ...same, ...unfamiliar].filter((p): p is Problem => !!p && p.status === 'ready');
  const nextProblem = sequence.find(p => progress[p.id]?.status !== 'independent');
  const others = inTopic.filter(p => !sequence.some(x => x.id === p.id));
  const stepTitle = (n: number, text: string) => (
    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white">{n}</span>
      {text}
    </h2>
  );

  return (
    <article className="space-y-5">
      {back}
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">{tr('Сэдвийн хичээл', 'Topic lesson')}</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{nameOf(topic)}</h1>
        {getLang() === 'en' && <p className="mt-1 text-xs text-slate-500">The lesson is written in Mongolian.</p>}
        <div className="mt-2">
          <GuideLinks topics={[topic.id]} />
        </div>
      </header>

      <Panel className="space-y-2">
        {stepTitle(1, tr('Өмнөх мэдлэгээ шалгах', 'Check your prior knowledge'))}
        <p className="text-sm text-slate-700">{tr('Асуулт бүрийг эхлээд өөрөө бодоод, дараа нь хариугаа нээгээрэй.', 'Answer each question yourself first, then open the answer.')}</p>
        {lesson.priorChecks.map((c, i) => (
          <Fold key={i} title={<Chem text={`${i + 1}. ${c.q}`} />} summary={tr('Хариуг харах', 'See the answer')}>
            <p><Chem text={c.a} /></p>
          </Fold>
        ))}
      </Panel>

      <Panel className="space-y-3">
        {stepTitle(2, tr('Товч онол', 'Short theory'))}
        <p className="text-sm leading-relaxed text-slate-800"><Chem text={lesson.theory.idea} /></p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">{tr('Томьёо', 'Formulas')}</p>
            <ul className="mt-1 space-y-1 text-sm font-medium">{lesson.theory.formulas.map((f, i) => <li key={i}><Chem text={f} /></li>)}</ul>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">{tr('Нэгж', 'Units')}</p>
            <ul className="mt-1 space-y-1 text-sm">{lesson.theory.units.map((u, i) => <li key={i}><Chem text={u} /></li>)}</ul>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">{tr('Нөхцөл', 'Conditions')}</p>
            <ul className="mt-1 space-y-1 text-sm">{lesson.theory.conditions.map((c, i) => <li key={i}><Chem text={c} /></li>)}</ul>
          </div>
        </div>
        <Fold title={tr('Номын холбоос', 'Books')} summary={tr('11-р ангийн сурах бичиг, багшийн ном, Coursebook — бүлэг, хуудсыг номноос шалгасан', 'Grade 11 textbook, teacher’s book, Coursebook — chapters and pages checked in the books')}>
          <BookList books={lesson.books} />
        </Fold>
        {example?.base.length ? (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">{tr('Кэмбрижийн суурь хичээл', 'Cambridge base lessons')}</p>
            <BaseLinks links={example.base.slice(0, 2)} />
          </div>
        ) : null}
      </Panel>

      {example && (
        <Panel className="space-y-2">
          {stepTitle(3, tr('Эх бодлогын жишээ, алхамчилсан бодолттой', 'A source problem, worked step by step'))}
          <ProblemCard problem={example} note={<SelfStatusChip status={progress[example.id]?.status} />} />
        </Panel>
      )}

      {same.length > 0 && (
        <Panel className="space-y-2">
          {stepTitle(4, tr('Ижил аргаар бие даан бодох', 'The same method, on your own'))}
          {same.map(p => <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
        </Panel>
      )}

      {unfamiliar.length > 0 && (
        <Panel className="space-y-2">
          {stepTitle(5, tr('Танил бус нөхцөлтэй бодлого', 'A problem in unfamiliar conditions'))}
          <p className="text-sm text-slate-700">{tr('Энд арга нь заагдаагүй: аль хамаарлыг хэрэглэхээ өөрөө сонгоорой.', 'The method is not given here: choose the relation to use yourself.')}</p>
          {unfamiliar.map(p => <ProblemCard key={p.id} problem={p} hideMethod note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
        </Panel>
      )}

      <Panel className="space-y-3">
        {stepTitle(6, tr('Алдаа ба дараагийн алхам', 'Mistakes and the next step'))}
        <Fold title={tr('Түгээмэл алдаа', 'Common mistakes')} summary={tr(`${lesson.mistakes.length} алдаа`, `${lesson.mistakes.length} mistakes`)} tone="rose">
          <ul className="list-disc space-y-1 pl-5">{lesson.mistakes.map((m, i) => <li key={i}><Chem text={m} /></li>)}</ul>
        </Fold>
        {lesson.extraIdeas?.length ? (
          <Fold title={tr('Олимпиадын нэмэлт ойлголт', 'Beyond the syllabus')} summary={tr('Үндсэн хөтөлбөрөөс давсан санаа', 'An idea beyond the core curriculum')} tone="violet">
            <ul className="list-disc space-y-1 pl-5">{lesson.extraIdeas.map((m, i) => <li key={i}><Chem text={m} /></li>)}</ul>
          </Fold>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          {nextProblem ? (
            <a href={href(`problem/${encodeURIComponent(nextProblem.id)}`)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600">
              {tr('Дараагийн бодлого', 'Next problem')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <p className="text-sm font-semibold text-emerald-800">{tr('Энэ сэдвийн бодлогыг бүгдийг бие дааж бодсон байна.', 'You have solved every problem of this lesson on your own.')}</p>
          )}
          <a
            href="#top"
            onClick={e => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800"
          >
            {tr('Дахин давтах ойлголт: өмнөх мэдлэг, онол', 'Review again: prior knowledge and theory')}
          </a>
        </div>
      </Panel>

      {others.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">{tr('Холимог давталт', 'Mixed review')}</h2>
          <p className="text-sm text-slate-700">
            <T
              block
              mn={`Арга нь заагдаагүй. Сэдвийн бусад ${others.length} бодлого: багш баталсан нь эхэнд, архиваас автоматаар уншсан нь дараа нь.`}
              en={`The method is not given. The topic's other ${others.length} problems: those checked by the teacher first, then those read automatically from the archive.`}
            />
          </p>
          {more(others, true)}
        </section>
      )}
      <p className="text-xs text-slate-500">
        {labelOf(TOPICS, topic.id as TopicId)} ·{' '}
        {tr('сайтын «Нэмэлт дадлага» бодлого бүр тэмдэгтэй, олимпиадын эх бодлого биш.', 'every «Extra practice» problem of the site is marked: it is not an olympiad source problem.')}
      </p>
    </article>
  );
};
