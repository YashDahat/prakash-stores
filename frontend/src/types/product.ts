// GENERATED from the backend API contract — do not edit by hand.
// Source of truth: backend controllers/DTOs (see docs/API_INVENTORY.json).

export interface ProductDto {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  /** Additional gallery images (multi-angle), ordered. Primary image stays in imageUrl. */
  images?: string[];
  /** Aggregate/total stock. For sized products = sum of sizeStock (maintained server-side). */
  stock: number;
  /** Per-size stock (size label -> units). Empty/undefined ⇒ unsized product. */
  sizeStock?: Record<string, number>;
  brandId: number;
  brandName: string;
  categoryId: number;
  categoryName: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  /** Standard sizes for this category, ordered. Empty/undefined ⇒ unsized category. */
  sizes?: string[];
}

