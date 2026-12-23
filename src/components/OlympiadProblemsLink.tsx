import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { olympiadUrl } from '../lib/levelSites';
import type { SkillId } from '../olympiad/taxonomy';

// From a calculation topic to the olympiad problems that use the same skill. The link carries the grade and stage the
// student chose on the olympiad home page, when there are problems for them; otherwise the olympiad page asks for them.
// The olympiad's bank is loaded only when a matching topic is on screen, so the Cambridge pages stay as light as they were.

// The calculation topics that have an olympiad skill, by their syllabus reference
export const olympiadSkillOf = (syllabusRef: string): SkillId | null => {
  const ref = syllabusRef.replace(/\s+/g, ' ');
  if (/^0620\/(Topic )?3\.1\b/.test(ref)) return 'mole';
  if (/^0620\/(Topic )?3\.2\b/.test(ref)) return 'mole-ratio';
  if (/^0620\/(Topic )?3\.3\b/.test(ref)) return 'gas-volume';
  if (/^0620\/(Topic )?(3\.4|7\.2)\b/.test(ref)) return 'concentration';
  if (/^9701\/2\.7\b/.test(ref)) return 'mole-ratio';
  if (/^9701\/2\./.test(ref)) return 'mole';
  if (/^9701\/4\./.test(ref)) return 'gas-volume';
  return null;
};

const PROFILE_KEY = 'olymp_profile_v1';

const readProfile = (): { category?: string; stage?: string } => {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
};

interface Target {
  count: number;
  hash: string;
  withProfile: boolean;
}

export const OlympiadProblemsLink: React.FC<{ syllabusRef: string; mn: boolean }> = ({ syllabusRef, mn }) => {
  const skill = olympiadSkillOf(syllabusRef);
  const [target, setTarget] = useState<Target | null>(null);

  useEffect(() => {
    if (!skill) return;
    let live = true;
    import('../olympiad/bank').then(({ filterProblems, readyProblems }) => {
      if (!live) return;
      const ready = readyProblems();
      const profile = readProfile();
      const all = filterProblems(ready, { skill }).length;
      const mine = profile.category || profile.stage ? filterProblems(ready, { skill, category: profile.category, stage: profile.stage }).length : 0;
      const params = new URLSearchParams({ skill });
      if (mine > 0) {
        if (profile.category) params.set('category', profile.category);
        if (profile.stage) params.set('stage', profile.stage);
      } else params.set('from', 'calc');
      setTarget({ count: mine > 0 ? mine : all, hash: `#/topics?${params.toString()}`, withProfile: mine > 0 });
    });
    return () => {
      live = false;
    };
  }, [skill]);

  if (!skill || !target || target.count === 0) return null;
  return (
    <a
      href={olympiadUrl(target.hash)}
      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:border-amber-500 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
      {mn ? 'Олимпиадын бодлого' : 'Olympiad problems'} · {target.count}
      {!target.withProfile && <span className="font-normal opacity-80">{mn ? ' (анги, шатаа сонгоно)' : ' (choose your grade and stage)'}</span>}
    </a>
  );
};
