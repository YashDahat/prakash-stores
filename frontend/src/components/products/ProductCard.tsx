import type { JSX } from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductDto } from '@/types/product';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useCart } from '@/cart/CartContext';
import { ROUTES } from '@/routes';

interface ProductCardProps {
  product: ProductDto;
}

export default function ProductCard({ product }: ProductCardProps): React.JSX.Element {
  const { addItem } = useCart();
  const outOfStock = product.stock <= 0;

  // Sized product = its category defines sizes (the sizeStock map keys). Out-of-stock sizes are disabled.
  const sizes = Object.keys(product.sizeStock ?? {});
  const sized = sizes.length > 0;
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);

  const handleAddToCart = (): void => {
    if (outOfStock) return;
    if (sized) {
      if (!selectedSize) {
        toast.error('Please select a size.');
        return;
      }
      if ((product.sizeStock?.[selectedSize] ?? 0) <= 0) {
        toast.error('That size is out of stock.');
        return;
      }
    }
    addItem({
      id: product.id,
      name: product.name,
      unitPrice: product.price,
      imageUrl: product.imageUrl,
      variantKey: selectedSize,
      metadata: selectedSize ? { size: selectedSize } : undefined,
    });
    if (sized) toast.success(`Added ${product.name} (${selectedSize}) to cart.`);
  };

  return (
    <Card className="flex h-full w-full flex-col overflow-hidden transition-all duration-200 hover:shadow-lg">
      <Link to={ROUTES.PRODUCT_DETAIL.replace(':id', product.id.toString())}>
        <CardHeader className="p-0">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-48 object-cover"
            data-testid={`product-card-image-${product.id}`}
          />
        </CardHeader>
      </Link>
      <CardContent className="flex flex-grow flex-col p-4">
        <Link to={ROUTES.PRODUCT_DETAIL.replace(':id', product.id.toString())}>
          {/* Reserve two lines so single- and double-line names keep the price/CTA aligned across the row. */}
          <CardTitle className="min-h-[3.5rem] text-lg font-semibold text-[#212121] mb-2 line-clamp-2" data-testid={`product-card-name-${product.id}`}>
            {product.name}
          </CardTitle>
        </Link>
        <p className="text-xl font-bold text-[#E87A00]" data-testid={`product-card-price-${product.id}`}>
          ₹{product.price.toLocaleString('en-IN')}
        </p>
        {outOfStock && (
          <p className="mt-2 text-sm font-semibold text-red-600" data-testid={`product-card-oos-${product.id}`}>
            Out of Stock
          </p>
        )}
        {sized && !outOfStock && (
          <div className="mt-3" data-testid={`product-card-sizes-${product.id}`}>
            <div className="flex flex-wrap gap-1.5">
              {sizes.map((size) => {
                const sizeOut = (product.sizeStock?.[size] ?? 0) <= 0;
                const selected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={sizeOut}
                    onClick={() => setSelectedSize(size)}
                    data-testid={`product-card-size-${product.id}-${size}`}
                    className={[
                      'min-w-[2rem] rounded-md border px-2 py-1 text-xs font-medium transition-colors',
                      sizeOut
                        ? 'cursor-not-allowed border-gray-200 text-gray-300 line-through'
                        : selected
                          ? 'border-[#E87A00] bg-[#E87A00] text-white'
                          : 'border-gray-300 text-gray-700 hover:border-[#E87A00]',
                    ].join(' ')}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="mt-auto p-4 pt-0">
        <Button
          onClick={handleAddToCart}
          disabled={outOfStock}
          className="w-full bg-[#E87A00] hover:bg-[#D46C00] text-white font-semibold rounded-full transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#E87A00]"
          data-testid={`add-to-cart-cta-${product.id}`}
        >
          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
        </Button>
      </CardFooter>
    </Card>
  );
}
