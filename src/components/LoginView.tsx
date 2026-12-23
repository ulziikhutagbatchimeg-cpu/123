import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useApp } from '../context/AppContext';
import { isTeacher, signInTeacher, signOutUser, useAuthUser } from '../lib/cloud';
import { SITE_ADDRESSES } from './SiteAddresses';
import { BUTTON, LoginForm, teacherErrorText } from './LoginForm';

// The sign-in card lives in LoginForm.tsx; it is named here too, where StudentAccount has always found it
export { LoginForm };

const CARD =
  'max-w-md mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4';

// The Log in tab: the student's sign-in or register and the teacher's Google sign-in. Once signed in, it shows Sign out.
export const LoginView: React.FC = () => {
  const { mode } = useLanguage();
  const mn = mode === 'mn';
  const { setActiveTab } = useApp();
  const { user } = useAuthUser();
  const [teacherError, setTeacherError] = useState<string | null>(null);

  // The error is shown on the page, so a failed Google sign-in is no longer silent
  // Only the teacher's own Google account stays signed in here; any other Google account is signed out again at once
  const teacherSignIn = () => {
    setTeacherError(null);
    signInTeacher()
      .then(async result => {
        if (!isTeacher(result.user)) {
          await signOutUser();
          setTeacherError(mn ? 'Энэ данс багшийн данс биш байна.' : 'This is not the teacher account.');
        }
      })
      .catch((err: unknown) => {
        setTeacherError(teacherErrorText((err as { code?: string }).code ?? '', mn));
      });
  };

  return (
    <section className={CARD}>
      <h1 className="text-lg font-black text-slate-900 dark:text-white">{mn ? 'Нэвтрэх' : 'Log in'}</h1>

      {/* The three programme sites, one tap each, so a student does not have to search for their own */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {mn ? 'Хөтөлбөрөө сонгох' : 'Choose your programme'}
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {SITE_ADDRESSES.map(site => (
            <a
              key={site.id}
              href={site.url}
              className="block rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white hover:border-emerald-500"
            >
              {site.label}
            </a>
          ))}
        </div>
      </div>

      {user ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300">{mn ? 'Та нэвтэрсэн байна.' : 'You are signed in.'}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setActiveTab('dashboard')} className={BUTTON}>
              {mn ? 'Хяналт руу' : 'Go to Dashboard'}
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              {mn ? 'Гарах' : 'Sign out'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <LoginForm mn={mn} onDone={() => setActiveTab('dashboard')} />
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={teacherSignIn}
              className="text-xs font-bold text-violet-700 dark:text-violet-300 hover:underline"
            >
              {mn ? 'Багш нэвтрэх (Google)' : 'Teacher sign-in (Google)'}
            </button>
            {teacherError && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{teacherError}</p>}
          </div>
        </>
      )}
    </section>
  );
};
