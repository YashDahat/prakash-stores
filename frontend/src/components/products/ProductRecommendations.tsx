import type { JSX } from 'react';
import { useProducts } from '@/hooks/productHooks';
import type { ProductDto } from '@/types/product';
import { ProductGrid } from '@/components/products/ProductGrid';

interface ProductRecommendationsProps {
  product: ProductDto;
  /** Max number of recommendations to show. */
  limit?: number;
}

/**
 * "You may also like" — products related to the current one by CATEGORY or BRAND. Uses the already-loaded
 * catalogue (useProducts is cached by react-query, same source the listing page uses), so no extra fetch
 * or backend endpoint is needed. Same-category matches are prioritised over brand-only matches, and
 * in-stock products are shown first.
 */
export default function ProductRecommendations({ product, limit = 8 }: ProductRecommendationsProps): React.JSX.Element | null {
  const { data: products } = useProducts();
  const all = products ?? [];

  const sameCategory = all.filter((p) => p.id !== product.id && p.categoryId === product.categoryId);
  const sameBrandOnly = all.filter(
    (p) => p.id !== product.id && p.brandId === product.brandId && p.categoryId !== product.categoryId,
  );

  // Category matches first, then brand-only; within that ordering, in-stock products first.
  const ranked = [...sameCategory, ...sameBrandOnly];
  const related = [...ranked.filter((p) => p.stock > 0), ...ranked.filter((p) => p.stock <= 0)].slice(0, limit);

  if (related.length === 0) return null;

  return (
    <div data-testid="product-recommendations">
      <h2 className="text-2xl md:text-3xl font-bold text-[#212121] mb-6">You may also like</h2>
      <ProductGrid products={related} />
    </div>
  );
}
