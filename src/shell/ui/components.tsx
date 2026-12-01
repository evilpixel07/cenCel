import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { motionSpec } from '@/design/motion';
import { SearchIcon } from '@/shell/icons';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  confirm?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  confirm = false,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`ui-btn ui-btn-${variant} ${className}`}
      data-confirm={confirm ? 'true' : undefined}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button type="button" className={`ui-btn-icon-circle ${className}`} {...props}>
      {children}
    </button>
  );
}

export function PillButton({
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button type="button" className={`ui-btn-pill-on-image ${className}`} {...props}>
      {children}
    </button>
  );
}

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  children: ReactNode;
}

export function Chip({ selected = false, className = '', children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={`ui-chip ${className}`}
      data-selected={selected ? 'true' : 'false'}
      aria-pressed={selected}
      {...props}
    >
      {children}
    </button>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextInput({ className = '', ...props }, ref) {
    return <input ref={ref} className={`ui-text-input ${className}`} {...props} />;
  },
);

export function SearchBar({
  value,
  onChange,
  onClear,
  placeholder = 'Search puzzles, algorithms, ideas...',
  className = '',
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
}) {
  return (
    <div className={`ui-search-wrap ${className}`}>
      <span className="ui-search-icon" aria-hidden="true">
        <SearchIcon size={18} />
      </span>
      <input
        type="search"
        className="ui-search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        {...props}
      />
      {value.length > 0 && (
        <button
          type="button"
          className="ui-search-clear"
          aria-label="Clear search"
          onClick={() => {
            onChange('');
            onClear?.();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

interface CardProps {
  interactive?: boolean;
  soft?: boolean;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}

export function Card({ interactive = false, soft = false, onClick, className = '', children }: CardProps) {
  return (
    <div
      className={`${soft ? 'ui-card-soft' : 'ui-card'} ${interactive ? 'ui-card-interactive' : ''} ${className}`}
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive && onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {children}
    </div>
  );
}

export function PinOverlayPill({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={`ui-pin-overlay-pill ${className}`} style={style}>
      {children}
    </span>
  );
}

export function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="ui-stat">
      <span className="t-caption-md ui-stat-label">{label}</span>
      <span className="t-heading-lg t-tabular">{value}</span>
    </div>
  );
}

export function ScoreBar({
  who,
  ratio,
}: {
  who: 'you' | 'algo';
  ratio: number;
}) {
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div className="ui-scorebar-track">
      <motion.div
        className="ui-scorebar-fill"
        data-who={who}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped }}
        transition={{ duration: 0.9, ease: motionSpec.statCount.ease }}
      />
    </div>
  );
}

export function Timer({
  remainingMs,
  totalMs,
}: {
  remainingMs: number;
  totalMs: number;
}) {
  const ratio = totalMs > 0 ? remainingMs / totalMs : 1;
  const state = ratio < 0.1 ? 'danger' : ratio < 0.25 ? 'warn' : 'ok';
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  return (
    <motion.span
      className="ui-timer"
      data-state={state}
      animate={state === 'danger' ? motionSpec.hudTimerWarn.animate : undefined}
      transition={state === 'danger' ? motionSpec.hudTimerWarn.transition : undefined}
    >
      {mm}:{ss}
    </motion.span>
  );
}

export function Keycap({ children }: { children: ReactNode }) {
  return <kbd className="ui-keycap">{children}</kbd>;
}

export function Terminal({
  prompt = 'Solver trace',
  lines,
  instant = false,
}: {
  prompt?: string;
  lines: string[];
  instant?: boolean;
}) {
  const fullText = lines.join('\n');
  const [charCount, setCharCount] = useState(instant ? fullText.length : 0);

  useEffect(() => {
    if (instant) {
      setCharCount(fullText.length);
      return;
    }
    setCharCount(0);
    const id = window.setInterval(() => {
      setCharCount((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, 22);
    return () => window.clearInterval(id);
  }, [fullText, instant]);

  const visible = fullText.slice(0, charCount);
  const done = charCount >= fullText.length;

  return (
    <div className="ui-terminal" role="region" aria-label="Algorithm Trace">
      <div className="t-caption-md ui-terminal-prompt" style={{ marginBottom: 'var(--sp-xs)' }}>
        {prompt}
      </div>
      <div className="t-body-sm t-tabular" style={{ whiteSpace: 'pre-wrap' }}>
        {visible}
        {!done && <span className="ui-terminal-caret" aria-hidden="true" />}
      </div>
    </div>
  );
}

export function GameCard({
  icon,
  name,
  story,
  algorithmTag,
  onClick,
}: {
  icon: ReactNode;
  name: string;
  story: string;
  algorithmTag: string;
  onClick?: () => void;
}) {
  return (
    <Card interactive={Boolean(onClick)} onClick={onClick} soft>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-sm)' }}>
          <div className="ui-pin-avatar" style={{ width: 44, height: 44 }}>
            {icon}
          </div>
          <PinOverlayPill>{algorithmTag}</PinOverlayPill>
        </div>
        <h3 className="t-heading-lg">{name}</h3>
        <p className="t-body-sm" style={{ color: 'var(--body)', margin: 0 }}>
          {story}
        </p>
      </div>
    </Card>
  );
}

export interface TableColumn<T> {
  key: string;
  label: string;
  sorted?: boolean;
  render: (row: T) => ReactNode;
}

export function Table<T>({
  columns,
  rows,
  rowKey,
}: {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
}) {
  return (
    <table className="ui-table">
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              data-sorted={col.sorted ? 'true' : undefined}
            >
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => (
          <tr key={rowKey(row, idx)}>
            {columns.map((col) => (
              <td key={col.key}>{col.render(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  body,
  actionLabel,
  onAction,
}: {
  title?: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="ui-empty-state">
      <h3 className="t-heading-lg">{title}</h3>
      <p className="t-body-md" style={{ color: 'var(--mute)', margin: 0 }}>
        {body}
      </p>
      {actionLabel && onAction && (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
