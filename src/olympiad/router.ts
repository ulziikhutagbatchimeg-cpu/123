import { useEffect, useState } from 'react';

// The olympiad site is one page at /123/olympiad/. Each screen has its own address after the #, such as #/topics?topic=amount
// or #/problem/<id>: a direct link opens that screen, a refresh keeps it, and the browser's back button goes to the screen
// before, because every move is a new hash in the history.

export interface Route {
  path: string[]; // ['problem', '<id>'], ['topics'], [] for the home screen
  params: URLSearchParams;
}

export const parseRoute = (hash: string): Route => {
  const body = hash.replace(/^#\/?/, '');
  const at = body.indexOf('?');
  const path = (at >= 0 ? body.slice(0, at) : body).split('/').filter(Boolean).map(decodeURIComponent);
  return { path, params: new URLSearchParams(at >= 0 ? body.slice(at + 1) : '') };
};

export const useRoute = (): Route => {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  useEffect(() => {
    const again = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', again);
    return () => window.removeEventListener('hashchange', again);
  }, []);
  return route;
};

// The address of a screen, from its path and its filters (empty filters are left out)
export const href = (path: string, params?: Record<string, string | undefined>): string => {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v) query.set(k, v);
  });
  const q = query.toString();
  return `#/${path}${q ? `?${q}` : ''}`;
};

// Moves to a screen: a new step in the history, and the page back at the top
export const go = (path: string, params?: Record<string, string | undefined>) => {
  const next = href(path, params);
  if (window.location.hash !== next) window.location.hash = next;
  window.scrollTo({ top: 0 });
};

// Changes the filters of the screen on show without a new history step, so back leaves the screen rather than each filter
export const replaceParams = (path: string, params: Record<string, string | undefined>) => {
  const next = href(path, params);
  if (window.location.hash !== next) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${next}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
};
