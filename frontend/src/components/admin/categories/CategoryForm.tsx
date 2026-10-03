import type { JSX } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SizesInput } from '@/components/admin/categories/SizesInput';
import type { ProductCategory } from '@/types/product';

const categoryFormSchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  sizes: z.array(z.string().min(1)),
});

interface CategoryFormProps {
  initialData: ProductCategory | null;
  onSubmit: (data: { name: string; sizes: string[] }) => void;
  onCancel: () => void;
}

export function CategoryForm({
  initialData,
  onSubmit,
  onCancel,
}: CategoryFormProps): React.JSX.Element {
  const form = useForm<z.infer<typeof categoryFormSchema>>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      sizes: initialData?.sizes ?? [],
    },
  });

  const handleSubmit = (values: z.infer<typeof categoryFormSchema>): void => {
    onSubmit({ name: values.name, sizes: values.sizes });
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Category' : 'Add New Category'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Category name" {...field} data-testid="category-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sizes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sizes (optional)</FormLabel>
                  <FormControl>
                    <SizesInput value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onCancel} data-testid="category-form-cancel">
                Cancel
              </Button>
              <Button type="submit" data-testid="category-form-submit">
                {initialData ? 'Save Changes' : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
