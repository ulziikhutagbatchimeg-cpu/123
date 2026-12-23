import React, { useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { clearOlympiadReturn, olympiadUrl, readOlympiadReturn } from '../lib/levelSites';

// A student who opened a base lesson from an olympiad problem ("Суурь ойлголтоо давтах") sees this bar on the Cambridge
// pages: one press goes back to the same problem, where the filters and the answer begun are kept (olympiad/progress).
export const OlympiadReturn: React.FC = () => {
  const [back, setBack] = useState(readOlympiadReturn);
  if (!back) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40">
      <div className="max-w-[1600px] mx-auto flex items-center gap-2 px-3 sm:px-6 py-1.5 text-xs sm:text-sm">
        <a
          href={olympiadUrl(`#/problem/${encodeURIComponent(back.problemId)}`)}
          className="inline-flex min-w-0 items-center gap-1.5 font-bold text-amber-900 hover:underline dark:text-amber-200"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Олимпиадын бодлого руу буцах: {back.title}</span>
        </a>
        <button
          type="button"
          onClick={() => {
            clearOlympiadReturn();
            setBack(null);
          }}
          aria-label="Энэ мөрийг хаах"
          className="ml-auto rounded p-1 text-amber-800 hover:bg-amber-100 dark:text-amber-200"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
