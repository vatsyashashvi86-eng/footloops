import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useUI } from '../context/UIContext';
import ProductCard from '../components/ProductCard';
import { Empty, CardSkeleton } from '../components/ui';
import { HeartIcon } from '../components/Icons';

export default function Saved() {
  const { saved } = useUI();
  const [items, setItems] = useState(null);

  useEffect(() => {
    if (!saved.length) {
      setItems([]);
      return;
    }
    Promise.all(saved.map((id) => api(`/products/${id}`).then((d) => d.product).catch(() => null))).then((list) =>
      setItems(list.filter(Boolean))
    );
  }, [saved]);

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Wishlist</h1>
      <p className="mt-1 text-muted">{saved.length} saved {saved.length === 1 ? 'item' : 'items'}</p>
      <div className="mt-8">
        {items === null ? (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}</div>
        ) : items.length === 0 ? (
          <Empty icon={<HeartIcon size={26} />} title="Your wishlist is empty" text="Tap the heart on any shoe to save it for later." action="Browse shoes" />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        )}
      </div>
    </div>
  );
}
