import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const VARIANT_CLASSES = {
  gold:
    'bg-stone-100 hover:bg-amber-50 text-stone-700 hover:text-amber-800 border-stone-200 hover:border-amber-400/60 dark:bg-[#111322] dark:hover:bg-yellow-500/10 dark:text-yellow-400 dark:hover:text-yellow-300 dark:border-yellow-500/25',
  emerald:
    'bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-800 border-stone-200 hover:border-emerald-400/60 dark:bg-[#07190e] dark:hover:bg-emerald-500/15 dark:text-emerald-400 dark:hover:text-emerald-300 dark:border-emerald-500/25',
  sky:
    'bg-stone-100 hover:bg-sky-50 text-stone-700 hover:text-sky-800 border-stone-200 hover:border-sky-400/60 dark:bg-[#0c1626] dark:hover:bg-sky-500/15 dark:text-sky-400 dark:hover:text-sky-300 dark:border-sky-500/25',
};

export default function ThemeToggle({ variant = 'gold', showLabel = false, className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const styleClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.gold;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 ${styleClass} ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
