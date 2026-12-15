'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import styles from './ThemeToggle.module.css';

// Storage key must match the beforeInteractive init script in app/layout.tsx.
const STORAGE_KEY = 'hieuninhcv-theme';

// The theme lives outside React on <html data-theme>; observe it as an
// external store so icon/aria state always matches the applied theme.
function subscribe(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => {
    observer.disconnect();
  };
}

function getSnapshot() {
  return document.documentElement.dataset.theme === 'light';
}

function getServerSnapshot() {
  return false;
}

export default function ThemeToggle() {
  const isLight = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = () => {
    const theme = isLight ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage unavailable (e.g. private mode) — theme still applies for the session.
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label="Toggle light and dark mode"
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className={styles.toggle}
      onClick={toggle}
    >
      {isLight ? <Moon size={18} aria-hidden /> : <Sun size={18} aria-hidden />}
    </button>
  );
}
