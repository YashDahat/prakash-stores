import type { JSX } from 'react';
import { useEffect } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ImagePicker } from '@/components/admin/ImagePicker';
import { MultiImagePicker } from '@/components/admin/MultiImagePicker';
import { SizeStockTable } from '@/components/admin/products/SizeStockTable';
import type { ProductCategory, ProductDto } from '@/types/product';
import type { Brand } from '@/types/brand';

const productFormSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().min(1, 'Description is required'),
  price: z.coerce.number().min(0.01, 'Price must be positive'),
  // Accept any non-empty image reference. Uploaded/library images are served as RELATIVE URLs
  // (e.g. "/api/v1/media/…" or "/product-images/…"), so requiring an absolute URL here would reject
  // the very images the ImagePicker produces.
  imageUrl: z.string().min(1, 'Image is required'),
  // Additional gallery images (multi-angle). Optional.
  images: z.array(z.string()),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  // Per-size stock; only used when the selected category defines sizes.
  sizeStock: z.record(z.number().int().min(0)),
  brandId: z.coerce.number().min(1, 'Brand is required'),
  categoryId: z.coerce.number().min(1, 'Category is required'),
});

interface ProductFormProps {
  initialData: ProductDto | null;
  brands: Brand[];
  categories: ProductCategory[];
  onSubmit: (data: Omit<ProductDto, 'id' | 'brandName' | 'categoryName'>) => void;
  onCancel: () => void;
}

export function ProductForm({
  initialData,
  brands,
  categories,
  onSubmit,
  onCancel,
}: ProductFormProps): React.JSX.Element {
  const form = useForm<z.infer<typeof productFormSchema>>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      price: initialData?.price ?? 0,
      imageUrl: initialData?.imageUrl ?? '',
      images: initialData?.images ?? [],
      stock: initialData?.stock ?? 0,
      sizeStock: initialData?.sizeStock ?? {},
      brandId: initialData?.brandId ?? undefined,
      categoryId: initialData?.categoryId ?? undefined,
    },
  });

  // Sizes come from the selected category. When it has sizes, the product is "sized": show a per-size
  // stock table instead of the single stock field, and derive total stock from the per-size values.
  const categoryId = form.watch('categoryId');
  const selectedCategory = categories.find((c) => c.id === Number(categoryId));
  const categorySizes = selectedCategory?.sizes ?? [];
  const sized = categorySizes.length > 0;

  // Keep the sizeStock map's keys in sync with the selected category's sizes (seed new sizes to 0,
  // preserve overlapping values, drop sizes that no longer apply).
  useEffect(() => {
    if (categorySizes.length === 0) return;
    const current = form.getValues('sizeStock') ?? {};
    const next: Record<string, number> = {};
    for (const s of categorySizes) next[s] = Number(current[s]) || 0;
    form.setValue('sizeStock', next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, categorySizes.join('|')]);

  const handleSubmit = (values: z.infer<typeof productFormSchema>): void => {
    const sizeStock = sized
      ? Object.fromEntries(categorySizes.map((s) => [s, Number(values.sizeStock?.[s]) || 0]))
      : {};
    const stock = sized
      ? Object.values(sizeStock).reduce((a, b) => a + b, 0)
      : values.stock;
    onSubmit({
      name: values.name,
      description: values.description,
      price: values.price,
      imageUrl: values.imageUrl,
      images: values.images,
      stock,
      sizeStock,
      brandId: values.brandId,
      categoryId: values.categoryId,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Product' : 'Add New Product'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product Name</FormLabel>
              <FormControl>
                <Input placeholder="Product name" {...field} data-testid="product-name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="Product description" {...field} data-testid="product-description" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="price"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Price</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" placeholder="0.00" {...field} data-testid="product-price" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Main Image</FormLabel>
              <FormControl>
                <ImagePicker value={field.value} onChange={field.onChange} testId="product-image-url" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="images"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Images (multi-angle, optional)</FormLabel>
              <FormControl>
                <MultiImagePicker value={field.value} onChange={field.onChange} testId="product-images" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {sized ? (
          <FormField
            control={form.control}
            name="sizeStock"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stock by size</FormLabel>
                <FormControl>
                  <SizeStockTable
                    sizes={categorySizes}
                    value={field.value ?? {}}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <FormField
            control={form.control}
            name="stock"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stock</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} data-testid="product-stock" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="brandId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Brand</FormLabel>
              <Select onValueChange={(value) => field.onChange(Number(value))} value={field.value?.toString()}>
                <FormControl>
                  <SelectTrigger data-testid="product-brand-select">
                    <SelectValue placeholder="Select a brand" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {brands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id.toString()}>
                      {brand.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={(value) => field.onChange(Number(value))} value={field.value?.toString()}>
                <FormControl>
                  <SelectTrigger data-testid="product-category-select">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={onCancel} data-testid="product-form-cancel">
                Cancel
              </Button>
              <Button type="submit" data-testid="product-form-submit">
                {initialData ? 'Save Changes' : 'Create Product'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}