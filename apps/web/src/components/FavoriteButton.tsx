import { IconButton, type IconButtonSize, type IconButtonTone } from './IconButton';
import { HeartIcon } from './icons';

interface FavoriteButtonProps {
  itemName: string;
  isFavorite: boolean;
  onToggle: () => void;
  tone?: IconButtonTone;
  size?: IconButtonSize;
}

export function FavoriteButton({ itemName, isFavorite, onToggle, tone = 'floating', size = 'sm' }: FavoriteButtonProps) {
  return (
    <IconButton
      tone={tone}
      size={size}
      label={isFavorite ? `Remove ${itemName} from favourites` : `Add ${itemName} to favourites`}
      aria-pressed={isFavorite}
      onClick={onToggle}
      className={isFavorite ? '!text-heart border-heart [&>svg]:animate-heartPop' : ''}
    >
      <HeartIcon filled={isFavorite} />
    </IconButton>
  );
}
