import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// UI-only state: the slide-in cart drawer and the "saved" (wishlist) hearts.
// Saved shoes live in the browser (localStorage), so they work even when logged out.
const UIContext = createContext(null);
const KEY = 'footloop_saved';
const RECENT = 'footloop_recent';

const readList = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};
const readSaved = () => readList(KEY);

export function UIProvider({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saved, setSaved] = useState(readSaved);
  const [recent, setRecent] = useState(() => readList(RECENT));

  useEffect(() => {
    try {
      localStorage.setItem(RECENT, JSON.stringify(recent));
    } catch {
      /* ignore */
    }
  }, [recent]);

  // Recently viewed shoes (newest first, max 8)
  const addRecent = useCallback((id) => {
    setRecent((list) => [id, ...list.filter((x) => x !== id)].slice(0, 8));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      /* storage blocked: hearts still work for this visit */
    }
  }, [saved]);

  const toggleSave = useCallback((id) => {
    setSaved((list) => (list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]));
  }, []);

  return (
    <UIContext.Provider
      value={{
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        saved,
        isSaved: (id) => saved.includes(id),
        toggleSave,
        recent,
        addRecent,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

export const useUI = () => useContext(UIContext);
