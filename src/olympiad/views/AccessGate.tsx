import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Lock, LogOut, Send } from 'lucide-react';
import { GRADES, isTeacher, requestOlympiadAccess, signInTeacher, signOutUser, type OlympiadAccess } from '../../lib/cloud';
import { LoginForm, teacherErrorText } from '../../components/LoginForm';
import { getLang, T, tr } from '../i18n';
import { Panel } from '../ui';

// A full name is at least two words: the surname and the given name
const isFullName = (name: string) => name.trim().split(/\s+/).filter(Boolean).length >= 2;

const field =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500';

// The student's own request for the olympiad right, with their name and class. Sent again only after a refusal.
const RequestForm: React.FC<{ user: User }> = ({ user }) => {
  const [name, setName] = useState(user.displayName ?? '');
  const [grade, setGrade] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = isFullName(name) && grade !== '';

  const send = async () => {
    setSending(true);
    setFailed(false);
    try {
      await requestOlympiadAccess(user.uid, name, grade);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-sm font-bold text-slate-900">{tr('Овог, нэр', 'Full name')}</span>
          <input type="text" value={name} onChange={e => setName(e.target.value)} maxLength={40} className={field} />
          {!isFullName(name) && <span className="block text-xs text-rose-600">{tr('Овог, нэрээ бүтнээр нь бичнэ үү.', 'Write your surname and given name.')}</span>}
        </label>
        <label className="space-y-1">
          <span className="text-sm font-bold text-slate-900">{tr('Анги', 'Class')}</span>
          <select value={grade} onChange={e => setGrade(e.target.value)} className={field}>
            <option value="">{tr('Ангиа сонгоно уу', 'Choose your class')}</option>
            {GRADES.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      {failed && <p className="text-sm text-rose-600">{tr('Хүсэлт илгээж чадсангүй. Дахин оролдоно уу.', 'The request could not be sent. Please try again.')}</p>}
      <button
        type="button"
        onClick={send}
        disabled={sending || !ready}
        className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {sending ? tr('Илгээж байна…', 'Sending…') : tr('Олимпиадын эрх хүсэх', 'Ask for the olympiad right')}
      </button>
    </div>
  );
};

// The teacher's Google sign-in. Any other Google account is signed out again at once.
const TeacherSignIn: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const signIn = () => {
    setError(null);
    signInTeacher()
      .then(async result => {
        if (!isTeacher(result.user)) {
          await signOutUser();
          setError(tr('Энэ данс багшийн данс биш байна.', 'This is not the teacher account.'));
        }
      })
      .catch((err: unknown) => setError(teacherErrorText((err as { code?: string }).code ?? '', getLang() !== 'en')));
  };
  return (
    <div className="border-t border-slate-200 pt-4">
      <button type="button" onClick={signIn} className="text-xs font-bold text-violet-700 hover:underline">
        {tr('Багш нэвтрэх (Google)', 'Teacher sign-in (Google)')}
      </button>
      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </div>
  );
};

// What the olympiad site shows a visitor without the olympiad right: the sign-in, the request, or where the request stands.
// The site opens for the teacher and for the students the teacher has given the right (lib/cloud, OlympiadAccess).
export const AccessGate: React.FC<{ user: User | null; access: OlympiadAccess | null }> = ({ user, access }) => {
  const status = access?.status ?? null;
  const message = !user
    ? tr(
        'Олимпиадын бэлтгэлийн сайт багшийн эрх олгосон сурагчдад нээгдэнэ. Study Hub-ийн бүртгэлээрээ нэвтэрнэ үү. Бүртгэлгүй бол «Бүртгүүлэх»-ийг сонгоно.',
        'The olympiad preparation site opens for the students the teacher has given the right. Sign in with your Study Hub account; without one, choose Register.'
      )
    : status === 'requested'
      ? tr('Таны хүсэлт багшид хүрсэн. Багш зөвшөөрмөгц сайт автоматаар нээгдэнэ.', 'Your request has reached the teacher. The site opens by itself once it is approved.')
      : status === 'suspended'
        ? tr('Таны олимпиадын эрхийг багш түр хаасан байна. Багштайгаа холбогдоно уу.', 'The teacher has paused your olympiad right. Please contact your teacher.')
        : status === 'rejected'
          ? tr('Таны өмнөх хүсэлтийг багш татгалзсан. Нэр, ангиа шалгаад дахин илгээж болно.', 'Your last request was declined. Check your name and class, then send it again.')
          : tr(
              'Танд олимпиадын эрх хараахан олгогдоогүй байна. Нэр, ангиа бөглөөд багшаас эрх хүсэнэ үү.',
              'You do not have the olympiad right yet. Fill in your name and class and ask the teacher for it.'
            );
  const canRequest = !!user && (status === null || status === 'rejected');

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Panel className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">{tr('Химийн олимпиад', 'Chemistry Olympiad')}</p>
            <h1 className="text-lg font-black text-slate-900">
              <T mn={user ? 'Олимпиадын эрх' : 'Нэвтрэх'} en={user ? 'The olympiad right' : 'Sign in'} />
            </h1>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-slate-700">{message}</p>
        {canRequest && user && <RequestForm user={user} />}
        {user && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-sm text-slate-600">
            <span>{tr('Өөр бүртгэлээр нэвтрэх бол эхлээд гарна уу.', 'To sign in with another account, sign out first.')}</span>
            <button
              type="button"
              onClick={() => signOutUser().catch(() => undefined)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rose-400 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {tr('Гарах', 'Sign out')}
            </button>
          </div>
        )}
      </Panel>
      {!user && (
        <Panel className="space-y-4">
          {/* The Study Hub's own sign-in card: the same accounts as the three Cambridge sites */}
          <LoginForm mn={getLang() !== 'en'} />
          <TeacherSignIn />
        </Panel>
      )}
    </div>
  );
};
