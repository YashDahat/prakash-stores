// /shop/p/:id — resolves an order line's product id to its /shop/:slug page.
import { Navigate, useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { productService } from '@/services/productService';

export default function ProductRedirectPage() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery({ queryKey: ['product-by-id', id], queryFn: () => productService.get(Number(id)), enabled: !!id });
  if (q.data) return <Navigate to={`/shop/${q.data.slug}#reviews`} replace />;
  if (q.isError) return <div className="page page--narrow"><p>That item is no longer on the shelf. <Link to="/shop" className="underline">Back to the shop</Link></p></div>;
  return <p className="page page--narrow text-muted-foreground">Opening the item…</p>;
}
