import { Compass, Heart, Home, Info, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  fillWhenActive?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Home', icon: Home, fillWhenActive: true },
  { href: '/favorites', label: 'Favorites', icon: Heart, fillWhenActive: true },
  { href: '/trending', label: 'Trending', icon: Compass },
  { href: '/about', label: 'About', icon: Info },
];

export function isNavItemActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
