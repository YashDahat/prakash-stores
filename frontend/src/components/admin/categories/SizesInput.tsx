import { useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface SizesInputProps {
  value: string[];
  onChange: (next: string[]) => void;
}

/**
 * Ordered size-label editor for a category (e.g. S, M, L, XL). Type a label + Add (or Enter) to append;
 * click a chip's × to remove. Duplicates (case-insensitive) and blanks are ignored; array order = the
 * order sizes appear in the storefront selector.
 */
export function SizesInput({ value, onChange }: SizesInputProps): React.JSX.Element {
  const [draft, setDraft] = useState('');

  const add = (): void => {
    const label = draft.trim();
    if (!label) return;
    if (value.some((s) => s.toLowerCase() === label.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...value, label]);
    setDraft('');
  };

  const remove = (label: string): void => onChange(value.filter((s) => s !== label));

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };

  return (
    <div className="space-y-2" data-testid="sizes-input">
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="e.g. S, M, L, XL"
          data-testid="sizes-input-field"
        />
        <Button type="button" variant="secondary" onClick={add} data-testid="sizes-input-add">
          Add
        </Button>
      </div>
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-2" data-testid="sizes-input-chips">
          {value.map((size) => (
            <Badge key={size} variant="secondary" className="gap-1 pr-1">
              {size}
              <button
                type="button"
                aria-label={`Remove ${size}`}
                onClick={() => remove(size)}
                className="rounded-full p-0.5 hover:bg-background/40"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          No sizes — products in this category use a single stock value.
        </p>
      )}
    </div>
  );
}
