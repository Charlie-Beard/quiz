import { writable } from 'svelte/store';

const KEY = 'livepoll_theme';

function createThemeStore() {
  const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
  const initial = stored || 'light';
  const { subscribe, set } = writable(initial);

  return {
    subscribe,
    set(val) {
      if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, val);
      document.documentElement.dataset.theme = val;
      set(val);
    },
    init() {
      const val = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'light';
      document.documentElement.dataset.theme = val;
      set(val);
    },
    toggle() {
      const current = typeof localStorage !== 'undefined' ? (localStorage.getItem(KEY) || 'light') : 'light';
      this.set(current === 'light' ? 'dark' : 'light');
    }
  };
}

export const theme = createThemeStore();
