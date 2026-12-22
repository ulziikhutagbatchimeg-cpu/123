import type { CourseChoice } from '../context/AppContext';
import type { Bi } from '../data/statesLessons';

// One piece of the student's work as it was handed in (lib/workLog), and how the teacher reads it from the account

export type WorkKind = 'exit' | 'practice' | 'prediction' | 'written' | 'rating';

export interface WorkQuestion {
  q: Bi; // the question
  picked?: Bi | null; // the option picked; null when left out
  answer?: Bi; // the right option
  right?: boolean;
  written?: string; // the student's own answer
}

export interface WorkRating {
  code: string; // the objective's code (2.3.1), the key word's id, the 9701 term, or the lesson objective's tag
  text?: Bi; // what it says, where the rating knows it
  can: boolean;
}

export interface WorkDetail {
  percent?: number; // an exit ticket's score
  items?: WorkQuestion[]; // the questions answered
  text?: string; // a prediction or written answer
  ratings?: WorkRating[];
  topicId?: string; // the topic of a key-word rating
}

export interface WorkEntry {
  id: string;
  kind: WorkKind;
  course: CourseChoice;
  savedAt: number; // milliseconds since 1970
  label: Bi; // what it was: the lesson, the practice, the question
  detail: WorkDetail;
  uid?: string; // on this browser only: the account signed in when it was done
}

// An entry as the teacher reads it from the account; a damaged detail is read as empty
export const toWorkEntry = (id: string, data: Record<string, unknown>): WorkEntry => {
  let detail: WorkDetail = {};
  try {
    detail = typeof data.detail === 'string' ? (JSON.parse(data.detail) as WorkDetail) : {};
  } catch {
    detail = {};
  }
  const label = (data.label ?? {}) as Partial<Bi>;
  return {
    id,
    kind: (data.kind as WorkKind) ?? 'written',
    course: (data.course as CourseChoice) ?? 'igcse',
    savedAt: Number(data.savedAt) || 0,
    label: { mn: String(label.mn ?? ''), en: String(label.en ?? '') },
    detail
  };
};
