import { Link } from '../lib/router';
import { ShoeImage, Stars, HeartButton } from './ui';
import { inr, titleCase } from '../lib/format';

export default function ProductCard({ product, highlightSize }) {
  const total = product.sizes.reduce((s, x) => s + x.stock, 0);
  const off = product.mrp && product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  const lowStock = total > 0 && total <= 12;
  const sizesLeft = product.sizes.filter((s) => s.stock > 0).length;

  return (
    <Link to={`/product/${product._id}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-mist">
        <ShoeImage src={product.image} alt={product.name} product={product} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {off > 0 && <span className="sticker bg-flame text-white">-{off}%</span>}
          {lowStock && <span className="sticker bg-white text-ink">Few left</span>}
        </div>
        <HeartButton id={product._id} className="absolute right-3 top-3" />
        {total === 0 && (
          <div className="absolute inset-0 grid place-items-center bg-white/60 backdrop-blur-[1px]">
            <span className="sticker bg-ink text-white">Sold out</span>
          </div>
        )}
        {/* Sizes in stock appear on hover */}
        {total > 0 && (
          <div className="absolute inset-x-3 bottom-3 hidden translate-y-2 rounded-xl bg-white/95 p-2 opacity-0 shadow-sm transition group-hover:translate-y-0 group-hover:opacity-100 sm:block">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Sizes in stock (UK)</p>
            <div className="flex gap-1">
              {product.sizes.map((s) => (
                <span key={s.size} className={`grid h-6 flex-1 place-items-center rounded-md text-[11px] font-semibold ${s.stock === 0 ? 'text-ink/25 line-through' : highlightSize === s.size ? 'bg-volt' : 'bg-mist'}`}>
                  {s.size}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 px-0.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{product.name}</h3>
            <p className="text-sm text-muted">{product.brand} · {titleCase(product.category)}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-semibold">{inr(product.price)}</p>
            {off > 0 && <p className="text-xs text-muted line-through">{inr(product.mrp)}</p>}
          </div>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          {product.numReviews > 0 && <Stars value={product.rating} count={product.numReviews} size="text-xs" />}
          {product.numReviews > 0 && <span>·</span>}
          <span>{total === 0 ? 'Out of stock' : `${sizesLeft} of 6 sizes available`}</span>
        </div>
      </div>
    </Link>
  );
}
