import { Building2, Flower2, LineChart, Receipt, Shield, ShoppingBasket, Users, Wallet, type LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = { Building2, Flower2, LineChart, Receipt, Shield, ShoppingBasket, Users, Wallet };

export function ModuleIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Wallet;
  return <Icon className={className} aria-hidden />;
}
