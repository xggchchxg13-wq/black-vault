import { normalizeCode } from '@bv/engine';

/** The room code field everywhere: one real input, drawn as five slots. */
export function CodeInput({
  id,
  value,
  onChange,
  size = 'md',
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  size?: 'sm' | 'md';
  autoFocus?: boolean;
}) {
  return (
    <div className={size === 'sm' ? 'code-input code-input-sm' : 'code-input'}>
      <label htmlFor={id} className="visually-hidden">
        كود الروم
      </label>
      <input
        id={id}
        dir="ltr"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        maxLength={5}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(normalizeCode(e.target.value))}
      />
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i === Math.min(value.length, 4) ? 'code-slot is-next' : 'code-slot'} aria-hidden="true">
          {value[i] ?? ''}
        </span>
      ))}
    </div>
  );
}
