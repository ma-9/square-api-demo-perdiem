import { Button } from './Button';
import { EyeIcon } from './icons';

interface ViewButtonProps {
  itemName: string;
  onClick: () => void;
  className?: string;
}

export function ViewButton({ itemName, onClick, className = '' }: ViewButtonProps) {
  return (
    <Button variant="outline" onClick={onClick} className={className}>
      <EyeIcon />
      <span>View</span>
      <span className="sr-only"> details for {itemName}</span>
    </Button>
  );
}
