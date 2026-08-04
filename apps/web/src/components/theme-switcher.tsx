import {
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline';
import { useAppTheme } from '../lib/theme.js';

const CYCLE = ['system', 'light', 'dark'] as const;

export function ThemeSwitcher({ className = '' }: { className?: string }) {
  const { theme, setTheme } = useAppTheme();

  function cycle() {
    const index = CYCLE.indexOf(theme as (typeof CYCLE)[number]);
    const next = CYCLE[(index + 1) % CYCLE.length] ?? 'system';
    setTheme(next);
  }

  const label =
    theme === 'system'
      ? 'System theme'
      : theme === 'dark'
        ? 'Dark theme'
        : 'Light theme';

  const Icon =
    theme === 'system'
      ? ComputerDesktopIcon
      : theme === 'dark'
        ? MoonIcon
        : SunIcon;

  return (
    <button
      type="button"
      onClick={cycle}
      title={`${label} (click to cycle)`}
      aria-label={`${label}. Click to cycle theme.`}
      className={[
        'inline-flex items-center justify-center rounded-md border border-separator p-1.5 text-[var(--mp-accent)] hover:bg-default',
        className,
      ].join(' ')}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
