import type { JSX } from 'react';
import React, { useState } from 'react';
import { ProductDto } from '@/types/product';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCart } from '@/cart/CartContext';
import { toast } from 'sonner';

interface ProductInfoProps {
  product: ProductDto;
}

export default function ProductInfo({ product }: ProductInfoProps): React.JSX.Element {
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const { addItem } = useCart();
  const outOfStock = product.stock <= 0;

  // Sized product = its category defines sizes (the sizeStock map keys). Availability for the current
  // selection is the chosen size's stock (or the aggregate stock for unsized products).
  const sizes = Object.keys(product.sizeStock ?? {});
  const sized = sizes.length > 0;
  const available = sized
    ? (selectedSize ? (product.sizeStock?.[selectedSize] ?? 0) : 0)
    : product.stock;

  const handleAddToCart = () => {
    if (outOfStock) {
      toast.error('This product is out of stock.');
      return;
    }
    if (sized && !selectedSize) {
      toast.error('Please select a size.');
      return;
    }
    if (quantity < 1) {
      toast.error('Quantity must be at least 1.');
      return;
    }
    if (quantity > available) {
      toast.error(sized ? `Only ${available} left in size ${selectedSize}.` : `Only ${available} in stock.`);
      return;
    }
    addItem({
      id: product.id,
      name: product.name,
      unitPrice: product.price,
      imageUrl: product.imageUrl,
      variantKey: selectedSize,
      metadata: selectedSize ? { size: selectedSize } : undefined,
    }, quantity);
    toast.success(`${quantity} x ${product.name}${sized ? ` (${selectedSize})` : ''} added to cart!`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold text-[#212121]" data-testid="product-name">{product.name}</h1>
      <p className="text-2xl font-semibold text-[#E87A00]" data-testid="product-price">
        ₹{product.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </p>
      <p className="text-gray-700 leading-relaxed" data-testid="product-description">{product.description}</p>

      {outOfStock ? (
        <p className="text-lg font-semibold text-red-600" data-testid="product-out-of-stock">Out of Stock</p>
      ) : (
        <div className="space-y-4">
          {sized && (
            <div className="space-y-2" data-testid="product-size-selector">
              <Label className="text-lg">Size:</Label>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => {
                  const sizeOut = (product.sizeStock?.[size] ?? 0) <= 0;
                  const selected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={sizeOut}
                      onClick={() => { setSelectedSize(size); setQuantity(1); }}
                      data-testid={`product-size-${size}`}
                      className={[
                        'min-w-[3rem] rounded-md border px-3 py-2 text-sm font-medium transition-colors',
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
              {selectedSize && (
                <p className="text-sm text-gray-500" data-testid="product-size-availability">
                  {available} in stock for size {selectedSize}
                </p>
              )}
            </div>
          )}
          <div className="flex items-center space-x-4">
            <Label htmlFor="quantity" className="text-lg">Quantity:</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max={sized ? (available || 1) : product.stock}
              value={quantity}
              disabled={sized && !selectedSize}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="w-24 text-center"
              data-testid="product-quantity-input"
            />
          </div>
        </div>
      )}

      <Button
        onClick={handleAddToCart}
        disabled={outOfStock}
        className="bg-[#E87A00] hover:bg-[#D46C00] text-white font-semibold rounded-full px-8 py-3 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#E87A00]"
        data-testid="add-to-cart-cta"
      >
        {outOfStock ? 'Out of Stock' : 'Add to Cart'}
      </Button>
    </div>
  );
}