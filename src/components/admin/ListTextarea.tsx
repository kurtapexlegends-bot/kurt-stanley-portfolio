import {
  useEffect,
  useRef,
  useState,
  type TextareaHTMLAttributes,
} from 'react';

interface ListTextareaProps
  extends Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    'value' | 'onChange'
  > {
  id: string;
  items: string[];
  separator: 'newline' | 'comma';
  rows?: number;
  className?: string;
  onChange: (nextItems: string[]) => void;
}

function formatItems(items: string[], separator: 'newline' | 'comma'): string {
  return separator === 'newline' ? items.join('\n') : items.join(', ');
}

function parseItems(raw: string, separator: 'newline' | 'comma'): string[] {
  const delimiter = separator === 'newline' ? '\n' : ',';
  return raw
    .split(delimiter)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ListTextarea({
  id,
  items,
  separator,
  rows = 3,
  className = '',
  onChange,
  onBlur,
  ...rest
}: ListTextareaProps) {
  const [rawText, setRawText] = useState(() => formatItems(items, separator));
  const lastCommittedRef = useRef<string>(JSON.stringify(items));

  useEffect(() => {
    const incoming = JSON.stringify(items);
    if (incoming !== lastCommittedRef.current) {
      lastCommittedRef.current = incoming;
      setRawText(formatItems(items, separator));
    }
  }, [items, separator]);

  const handleChange = (nextRaw: string) => {
    setRawText(nextRaw);
    const parsed = parseItems(nextRaw, separator);
    lastCommittedRef.current = JSON.stringify(parsed);
    onChange(parsed);
  };

  return (
    <textarea
      {...rest}
      id={id}
      rows={rows}
      value={rawText}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={(e) => {
        setRawText(formatItems(items, separator));
        onBlur?.(e);
      }}
      className={className}
    />
  );
}
