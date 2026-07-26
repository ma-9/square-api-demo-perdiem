import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MenuItem } from '@perdiem/shared';
import { useAddToCart } from '../hooks/useAddToCart';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { useVariation } from '../hooks/useVariation';
import type { FavoriteControls } from '../types/ui';
import { ratingFor } from '../utils/rating';
import { AddToCartButton } from './AddToCartButton';
import { FavoriteButton } from './FavoriteButton';
import { QuantityStepper } from './QuantityStepper';
import { StarRating } from './StarRating';
import { VariationSelect } from './VariationSelect';
import { CloseIcon } from './icons';

interface ProductDetailsModalProps extends FavoriteControls {
  item: MenuItem;
  onClose: () => void;
}

const FIELD_LABEL = 'text-[0.72rem] font-extrabold uppercase tracking-[0.05em] text-muted';

/**
 * Product-details dialog rendered through a portal so it escapes the layout's
 * stacking/overflow contexts. Focus, Escape and scroll-lock come from
 * `useModalDismiss`.
 */
export function ProductDetailsModal({ item, isFavorite, onToggleFavorite, onClose }: ProductDetailsModalProps) {
  const rating = ratingFor(item.id);
  const { variationId, setVariationId, selected, priceLabel, hasChoices } = useVariation(item);
  const { add, added } = useAddToCart(item, selected);
  const [quantity, setQuantity] = useState(1);

  const titleId = useId();
  const closeRef = useModalDismiss(onClose);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] grid animate-overlayIn place-items-center bg-[rgb(9_11_16/55%)] p-4 backdrop-blur-[6px]"
      onMouseDown={onClose}
    >
      <div
        className="relative grid max-h-[92vh] w-[min(900px,100%)] animate-modalIn grid-cols-1 overflow-auto rounded-hero bg-surface shadow-lg wide:grid-cols-[1.05fr_1fr]"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-3 top-3 z-[2] grid h-10 w-10 place-items-center rounded-full border-0 bg-[color-mix(in_srgb,var(--surface)_90%,transparent)] text-ink-soft shadow-sm backdrop-blur-sm transition-transform duration-150 hover:-translate-y-px hover:text-brand"
        >
          <CloseIcon />
        </button>

        <div className="group relative grid min-h-[240px] place-items-center overflow-hidden bg-[linear-gradient(135deg,var(--surface-2),var(--brand-soft))]">
          {item.image_url ? (
            <img
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.07]"
              src={item.image_url}
              alt={item.name}
            />
          ) : (
            <span className="text-[4rem] opacity-50" aria-hidden="true">
              🍽️
            </span>
          )}
        </div>

        <div className="flex flex-col gap-3 p-6">
          <span className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-brand">{item.category}</span>
          <h2 id={titleId} className="m-0 text-[1.7rem] font-[850] leading-[1.15] tracking-[-0.02em]">
            {item.name}
          </h2>

          <StarRating value={rating.value} count={rating.count} size={16} />

          {item.description && <p className="m-0 leading-relaxed text-ink-soft">{item.description}</p>}

          <div className="text-[1.9rem] font-[850] text-ink">{priceLabel}</div>

          <div className="flex flex-wrap gap-4">
            {hasChoices && (
              <label className="flex flex-col gap-1.5">
                <span className={FIELD_LABEL}>Size</span>
                <VariationSelect
                  fullWidth
                  itemName={item.name}
                  variations={item.variations}
                  value={variationId}
                  onChange={setVariationId}
                />
              </label>
            )}

            <div className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL}>Quantity</span>
              <QuantityStepper value={quantity} onChange={setQuantity} />
            </div>
          </div>

          <div className="mt-2 flex gap-3">
            <div className="flex-1">
              <AddToCartButton added={added} onClick={() => add(quantity)} block />
            </div>
            <FavoriteButton
              itemName={item.name}
              isFavorite={isFavorite}
              onToggle={() => onToggleFavorite(item.id)}
              tone="outline"
              size="lg"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
