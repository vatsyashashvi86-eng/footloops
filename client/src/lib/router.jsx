/**
 * A tiny router (about 100 lines) with the same names as React Router:
 * Link, NavLink, Navigate, useNavigate, useLocation, useParams, useSearchParams.
 * It uses the browser History API, so URLs look normal (/product/123).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const LocationCtx = createContext(null);
const ParamsCtx = createContext({});

const read = () => ({ pathname: window.location.pathname, search: window.location.search, state: window.history.state?.usr ?? null });
// The preview build keeps the route in memory (it runs inside a sandboxed frame)
const MEMORY = typeof window !== 'undefined' && window.__footloopMemoryRouter;
const memStack = [];

export function Router({ children }) {
  const [location, setLocation] = useState(() => (MEMORY ? { pathname: '/', search: '', state: null } : read()));

  useEffect(() => {
    if (MEMORY) return undefined;
    const onPop = () => setLocation(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to, { replace = false, state = null } = {}) => {
    if (MEMORY) {
      setLocation((cur) => {
        if (typeof to === 'number') return memStack.pop() || cur;
        const url = new URL(to, 'http://x' + cur.pathname);
        if (!replace) memStack.push(cur);
        return { pathname: url.pathname, search: url.search, state };
      });
      return;
    }
    if (typeof to === 'number') {
      window.history.go(to);
      return;
    }
    const url = new URL(to, window.location.origin + window.location.pathname);
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method]({ usr: state }, '', url.pathname + url.search + url.hash);
    setLocation(read());
  }, []);

  const value = useMemo(() => ({ location, navigate }), [location, navigate]);
  return <LocationCtx.Provider value={value}>{children}</LocationCtx.Provider>;
}

export const useLocation = () => useContext(LocationCtx).location;
export const useNavigate = () => useContext(LocationCtx).navigate;
export const useParams = () => useContext(ParamsCtx);

export function useSearchParams() {
  const { location, navigate } = useContext(LocationCtx);
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const setParams = useCallback(
    (next) => {
      const s = new URLSearchParams(next).toString();
      navigate(location.pathname + (s ? `?${s}` : ''));
    },
    [location.pathname, navigate]
  );
  return [params, setParams];
}

export function Link({ to, state, replace, onClick, children, ...rest }) {
  const navigate = useNavigate();
  const handle = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to, { state, replace });
  };
  return (
    <a href={to} onClick={handle} {...rest}>
      {children}
    </a>
  );
}

export function NavLink({ to, end, className, children, ...rest }) {
  const { pathname, search } = useLocation();
  const [toPath, toSearch = ''] = to.split('?');
  const isActive = toSearch
    ? pathname === toPath && search === `?${toSearch}`
    : end
      ? pathname === toPath && !search
      : pathname.startsWith(toPath);
  return (
    <Link to={to} className={typeof className === 'function' ? className({ isActive }) : className} {...rest}>
      {children}
    </Link>
  );
}

export function Navigate({ to, replace, state }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace, state });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// Matches a pattern like "/product/:id" against a path. Returns params or null.
export function matchPath(pattern, pathname) {
  const keys = [];
  const rx = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$');
  const m = pathname.match(rx);
  if (!m) return null;
  return Object.fromEntries(keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
}

export function Params({ value, children }) {
  return <ParamsCtx.Provider value={value}>{children}</ParamsCtx.Provider>;
}
