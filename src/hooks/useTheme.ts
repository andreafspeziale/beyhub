import { useCallback, useEffect, useState } from 'react';

export function useTheme() {
  // index.html applies the saved theme before React starts.
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggleTheme = useCallback(() => setIsDark((dark) => !dark), []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('beyhub-theme', isDark ? 'dark' : 'light');
    } catch {
      // The in-memory preference still works if the browser blocks storage.
    }
  }, [isDark]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'd') {
        event.preventDefault();
        toggleTheme();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [toggleTheme]);

  return { isDark, toggleTheme };
}
