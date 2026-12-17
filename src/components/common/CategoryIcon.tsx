import {
  Armchair, Banknote, Brush, Car, Coffee, Droplet, Droplets, Gift, House, Megaphone, Package, Palette,
  Receipt, Scissors, ShoppingBag, Smile, Sparkles, Star, Tag, UserRound, Users, Wifi, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '@/types';
import { cn } from '@/lib/utils';

export const ICONS: Record<string, LucideIcon> = {
  scissors: Scissors, 'user-round': UserRound, palette: Palette, sparkles: Sparkles, droplets: Droplets,
  star: Star, smile: Smile, brush: Brush, package: Package, house: House, zap: Zap, droplet: Droplet,
  wifi: Wifi, armchair: Armchair, users: Users, megaphone: Megaphone, car: Car, wrench: Wrench, tag: Tag,
  'shopping-bag': ShoppingBag, coffee: Coffee, receipt: Receipt, gift: Gift, banknote: Banknote,
};

export function IconByName({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Tag;
  return <Icon className={className} aria-hidden />;
}

/** Rounded tile with the category's icon and color. */
export function CategoryIcon({
  category,
  size = 'md',
  className,
}: {
  category?: Pick<Category, 'icon' | 'color'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const color = category?.color ?? '#929B94';
  const dims = size === 'sm' ? 'size-9 rounded-xl' : size === 'lg' ? 'size-14 rounded-2xl' : 'size-11 rounded-xl';
  const icon = size === 'lg' ? 'size-7' : 'size-5';
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center', dims, className)}
      style={{ backgroundColor: `${color}26`, color }}
    >
      <IconByName name={category?.icon ?? 'tag'} className={icon} />
    </span>
  );
}
