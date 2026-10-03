import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface SizeStockTableProps {
  /** The category's configured sizes (order preserved). */
  sizes: string[];
  /** Current per-size stock map. */
  value: Record<string, number>;
  onChange: (next: Record<string, number>) => void;
}

/**
 * Per-size stock editor for a product: one numeric input per size the category defines. The product's
 * total stock is derived from these on submit, so no separate stock field is shown for sized categories.
 */
export function SizeStockTable({ sizes, value, onChange }: SizeStockTableProps): React.JSX.Element {
  const total = sizes.reduce((sum, s) => sum + (Number(value[s]) || 0), 0);

  const setSize = (size: string, raw: string): void => {
    const qty = Math.max(0, Math.floor(Number(raw) || 0));
    onChange({ ...value, [size]: qty });
  };

  return (
    <div className="rounded-md border" data-testid="size-stock-table">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Size</TableHead>
            <TableHead className="w-32">Stock</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sizes.map((size) => (
            <TableRow key={size}>
              <TableCell className="font-medium">{size}</TableCell>
              <TableCell>
                <Input
                  type="number"
                  min="0"
                  value={value[size] ?? 0}
                  onChange={(e) => setSize(size, e.target.value)}
                  data-testid={`size-stock-${size}`}
                />
              </TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell className="font-semibold">Total</TableCell>
            <TableCell className="font-semibold" data-testid="size-stock-total">{total}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
