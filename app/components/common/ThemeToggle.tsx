import useTheme from '../../hooks/useTheme';

interface ThemeToggleProps {
  isSolid?: boolean;
  className?: string;
}

export default function ThemeToggle({ isSolid = true, className = '' }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={toggleTheme}
      className={`theme-toggle ${isSolid ? 'theme-toggle-solid' : 'theme-toggle-ghost'} ${className}`}
    >
      <i className={`bi ${isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} aria-hidden="true"></i>
    </button>
  );
}
