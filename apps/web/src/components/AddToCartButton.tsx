import { Button } from './Button';
import { CartIcon } from './icons';

interface AddToCartButtonProps {
  added: boolean;
  onClick: () => void;
  block?: boolean;
  className?: string;
}

export function AddToCartButton({ added, onClick, block = false, className = '' }: AddToCartButtonProps) {
  return (
    <Button
      variant="cart"
      block={block}
      onClick={onClick}
      className={`${added ? '!bg-success animate-cartGlow' : ''} ${className}`.trim()}
    >
      <CartIcon />
      <span>{added ? 'Added' : 'Add to cart'}</span>
    </Button>
  );
}
