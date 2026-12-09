import { Field, TextArea } from '@/components/ui';

export interface RichTextLiteProps {
  label: string;
  value: string;
  onChange: (next: string) => void;
  hint?: string;
  error?: string;
  rows?: number;
}

export function RichTextLite({ label, value, onChange, hint, error, rows = 5 }: RichTextLiteProps) {
  const paragraphs = value
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean).length;

  const combinedHint = `${hint ? `${hint} ` : ''}Separate paragraphs with a blank line (${String(paragraphs)} paragraph${paragraphs === 1 ? '' : 's'}).`;

  return (
    <Field label={label} hint={combinedHint} error={error}>
      <TextArea rows={rows} value={value} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}
