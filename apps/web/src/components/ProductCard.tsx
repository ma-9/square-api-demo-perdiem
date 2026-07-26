import type { MenuItem } from '@perdiem/shared';
import { CARD_STAGGER_MAX, CARD_STAGGER_MS, EAGER_IMAGE_COUNT } from '../constants/animation';
import { DESCRIPTION_LIMIT } from '../constants/app';
import { useAddToCart } from '../hooks/useAddToCart';
import { useTruncatedText } from '../hooks/useTruncatedText';
import { useVariation } from '../hooks/useVariation';
import type { FavoriteControls, ViewItemHandler } from '../types/ui';
import { highlight } from '../utils/highlight';
import { ratingFor } from '../utils/rating';
import { AddToCartButton } from './AddToCartButton';
import { ProductActions } from './ProductActions';
import { ProductCardImage } from './ProductCardImage';
import { StarRating } from './StarRating';
import { ViewButton } from './ViewButton';

interface ProductCardProps extends FavoriteControls {
  item: MenuItem;
  index?: number;
  onView: ViewItemHandler;
  /** Active search term, used to highlight matches in the name/description. */
  query?: string;
}

export function ProductCard({ item, index = 0, isFavorite, onToggleFavorite, onView, query = '' }: ProductCardProps) {
  const rating = ratingFor(item.id);
  // Size selection lives in the details modal; the card adds the default
  // variation and shows its price.
  const { selected, priceLabel } = useVariation(item);
  const { add, added } = useAddToCart(item, selected);
  const description = useTruncatedText(item.description ?? '', DESCRIPTION_LIMIT);

  const enterDelay = `${Math.min(index, CARD_STAGGER_MAX) * CARD_STAGGER_MS}ms`;

  return (
    <article
      className="wow animate__fadeInUp group flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lg"
      data-wow-delay={enterDelay}
    >
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[linear-gradient(135deg,var(--surface-2),var(--brand-soft))]">
        <ProductCardImage src={item.image_url} eager={index < EAGER_IMAGE_COUNT} />
        <ProductActions item={item} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <StarRating value={rating.value} count={rating.count} />

        <h3 className="m-0 text-[1.15rem] font-[750] leading-[1.25] tracking-[-0.01em]">
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-left text-inherit [font:inherit] transition-colors hover:text-brand"
            onClick={() => onView(item)}
          >
            {highlight(item.name, query)}
          </button>
        </h3>

        {item.description && (
          <p className="m-0 text-[0.9rem] leading-normal text-ink-soft">
            {highlight(description.visible, query)}
            {description.isTruncatable && (
              <button
                type="button"
                className="ml-1 cursor-pointer border-0 bg-transparent p-0 text-[0.85rem] font-bold text-brand hover:underline"
                aria-expanded={description.expanded}
                onClick={description.toggle}
              >
                {description.expanded ? 'Read less' : 'Read more'}
                <span className="sr-only"> about {item.name}</span>
              </button>
            )}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <span
            className={
              selected?.price
                ? 'whitespace-nowrap text-[1.15rem] font-extrabold text-ink'
                : 'text-[0.8rem] font-bold uppercase tracking-[0.04em] text-muted'
            }
          >
            {priceLabel}
          </span>

          <div className="flex gap-2">
            <ViewButton itemName={item.name} onClick={() => onView(item)} className="flex-1" />
            <AddToCartButton added={added} onClick={() => add()} className="flex-1" />
          </div>
        </div>
      </div>
    </article>
  );
}
