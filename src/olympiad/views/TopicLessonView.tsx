import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { TOPICS, labelOf, type TopicId } from '../taxonomy';
import { readAllProgress, useStored } from '../progress';
import { filterProblems, lessonFor, problemById, readyProblems } from '../bank';
import { href } from '../router';
import type { Problem } from '../types';
import { BaseLinks, BookList, Chem, Empty, Fold, Panel, ProblemCard, SelfStatusChip } from '../ui';

// A topic as a preparation lesson, in this order: prior knowledge → short theory → a source example worked step by step →
// the same method alone → an unfamiliar problem whose method the student chooses → common mistakes, and what to do next
export const TopicLessonView: React.FC<{ topicId: string }> = ({ topicId }) => {
  const topic = TOPICS.find(t => t.id === topicId);
  const progress = useStored(readAllProgress);
  const lesson = lessonFor(topicId);
  const ready = readyProblems();
  const back = <a href={href('topics')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Сэдэв ба бодлого</a>;

  if (!topic) {
    return (
      <div className="space-y-4">
        {back}
        <Empty>Ийм сэдэв алга.</Empty>
      </div>
    );
  }

  const inTopic = filterProblems(ready, { topic: topic.id as TopicId });
  const list = (ids: string[]) => ids.map(problemById).filter((p): p is Problem => !!p && p.status === 'ready');

  if (!lesson) {
    return (
      <div className="space-y-5">
        {back}
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{topic.label}</h1>
        <Empty>Энэ сэдвийн бэлтгэлийн хичээл бэлтгэгдэж байна. Доорх бэлэн бодлогоор бэлтгэж болно.</Empty>
        {inTopic.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{inTopic.map(p => <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />)}</div>
        ) : (
          <p className="text-sm text-slate-600">Энэ сэдвийн дасгалд бэлэн бодлого одоогоор алга.</p>
        )}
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
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Сэдвийн хичээл</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{topic.label}</h1>
      </header>

      <Panel className="space-y-2">
        {stepTitle(1, 'Өмнөх мэдлэгээ шалгах')}
        <p className="text-sm text-slate-700">Асуулт бүрийг эхлээд өөрөө бодоод, дараа нь хариугаа нээгээрэй.</p>
        {lesson.priorChecks.map((c, i) => (
          <Fold key={i} title={<Chem text={`${i + 1}. ${c.q}`} />} summary="Хариуг харах">
            <p><Chem text={c.a} /></p>
          </Fold>
        ))}
      </Panel>

      <Panel className="space-y-3">
        {stepTitle(2, 'Товч онол')}
        <p className="text-sm leading-relaxed text-slate-800"><Chem text={lesson.theory.idea} /></p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">Томьёо</p>
            <ul className="mt-1 space-y-1 text-sm font-medium">{lesson.theory.formulas.map((f, i) => <li key={i}><Chem text={f} /></li>)}</ul>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">Нэгж</p>
            <ul className="mt-1 space-y-1 text-sm">{lesson.theory.units.map((u, i) => <li key={i}><Chem text={u} /></li>)}</ul>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-600">Нөхцөл</p>
            <ul className="mt-1 space-y-1 text-sm">{lesson.theory.conditions.map((c, i) => <li key={i}><Chem text={c} /></li>)}</ul>
          </div>
        </div>
        <Fold title="Номын холбоос" summary="11-р ангийн сурах бичиг, багшийн ном, Coursebook — бүлэг, хуудсыг номноос шалгасан">
          <BookList books={lesson.books} />
        </Fold>
        {example?.base.length ? (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">Кэмбрижийн суурь хичээл</p>
            <BaseLinks links={example.base.slice(0, 2)} />
          </div>
        ) : null}
      </Panel>

      {example && (
        <Panel className="space-y-2">
          {stepTitle(3, 'Эх бодлогын жишээ, алхамчилсан бодолттой')}
          <ProblemCard problem={example} note={<SelfStatusChip status={progress[example.id]?.status} />} />
        </Panel>
      )}

      {same.length > 0 && (
        <Panel className="space-y-2">
          {stepTitle(4, 'Ижил аргаар бие даан бодох')}
          {same.map(p => <ProblemCard key={p.id} problem={p} note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
        </Panel>
      )}

      {unfamiliar.length > 0 && (
        <Panel className="space-y-2">
          {stepTitle(5, 'Танил бус нөхцөлтэй бодлого')}
          <p className="text-sm text-slate-700">Энд арга нь заагдаагүй: аль хамаарлыг хэрэглэхээ өөрөө сонгоорой.</p>
          {unfamiliar.map(p => <ProblemCard key={p.id} problem={p} hideMethod note={<SelfStatusChip status={progress[p.id]?.status} />} />)}
        </Panel>
      )}

      <Panel className="space-y-3">
        {stepTitle(6, 'Алдаа ба дараагийн алхам')}
        <Fold title="Түгээмэл алдаа" summary={`${lesson.mistakes.length} алдаа`} tone="rose">
          <ul className="list-disc space-y-1 pl-5">{lesson.mistakes.map((m, i) => <li key={i}><Chem text={m} /></li>)}</ul>
        </Fold>
        {lesson.extraIdeas?.length ? (
          <Fold title="Олимпиадын нэмэлт ойлголт" summary="Үндсэн хөтөлбөрөөс давсан санаа" tone="violet">
            <ul className="list-disc space-y-1 pl-5">{lesson.extraIdeas.map((m, i) => <li key={i}><Chem text={m} /></li>)}</ul>
          </Fold>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          {nextProblem ? (
            <a href={href(`problem/${encodeURIComponent(nextProblem.id)}`)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600">
              Дараагийн бодлого <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <p className="text-sm font-semibold text-emerald-800">Энэ сэдвийн бодлогыг бүгдийг бие дааж бодсон байна.</p>
          )}
          <a href="#top" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800">
            Дахин давтах ойлголт: өмнөх мэдлэг, онол
          </a>
        </div>
      </Panel>

      {others.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">Холимог давталт</h2>
          <p className="text-sm text-slate-700">Арга нь заагдаагүй. Сэдвийн бусад бэлэн бодлого.</p>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{others.map(p => <ProblemCard key={p.id} problem={p} hideMethod />)}</div>
        </section>
      )}
      <p className="text-xs text-slate-500">{labelOf(TOPICS, topic.id as TopicId)} · сайтын «Нэмэлт дадлага» бодлого бүр тэмдэгтэй, олимпиадын эх бодлого биш.</p>
    </article>
  );
};
