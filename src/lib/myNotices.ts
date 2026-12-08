import { useEffect, useState } from 'react';
import { isTeacher, useAuthUser, useEnrollment } from './cloud';
import { subscribeNotices, type Notice, type NoticeProgramme } from './notices';
import { ACTIVITY_MAX, QUARTERS, quarterKey } from './quarterActivity';

// The notices a signed-in student sees, newest first: the teacher's notices to their programme, and their own ones, kept on
// their own enrollment, which no other student reads: the teacher's word with each quarter's activity mark (lib/
// quarterActivity), dated when the teacher saved it. The bell (components/NoticeBell) and the line on Home (components/
// NoticePanel) both use it, so they count the same unread notices.
export const useMyNotices = (programme: NoticeProgramme, mn: boolean): Notice[] => {
  const { user } = useAuthUser();
  const enrollment = useEnrollment(user && !isTeacher(user) ? user.uid : undefined, programme);
  const [items, setItems] = useState<Notice[]>([]);
  useEffect(() => subscribeNotices(programme, setItems, () => setItems([])), [programme]);

  const own: Notice[] = enrollment
    ? QUARTERS.flatMap(q => {
        const key = quarterKey(q);
        const note = enrollment.activityNote?.[key];
        const score = enrollment.activity?.[key];
        if (!note || typeof score !== 'number') return [];
        return [
          {
            id: `activity-${key}`,
            programme,
            title: mn ? `${q}-р улирлын идэвх: ${score}/${ACTIVITY_MAX}` : `Quarter ${q} activity: ${score}/${ACTIVITY_MAX}`,
            body: `${note.text}\n\n${mn ? 'Нүүр хуудсан дээрх оноон дээрээ дарж задаргааг нь хараарай.' : 'Press your mark on Home to see what it is made of.'}`,
            createdAt: note.savedAt
          }
        ];
      })
    : [];
  return [...own, ...items].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
};
