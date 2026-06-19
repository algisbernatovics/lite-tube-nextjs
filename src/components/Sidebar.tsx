'use client';

import Link from 'next/link';
import { Home, Heart, Compass, X } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import Brand from '@/components/Brand';

export default function Sidebar({ isMobileOpen, onClose }: { isMobileOpen?: boolean, onClose?: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const links = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Favorites', href: '/favorites', icon: Heart },
    { name: 'Trending', href: '/?q=Trending+Music', icon: Compass },
  ];

  return (
    <aside className={`
      w-64 flex flex-col bg-surface/95 border-r border-border h-full shrink-0 shadow-panel backdrop-blur
      transition-transform duration-300 ease-in-out z-40
      fixed md:relative left-0 top-0 bottom-0
      ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `}>
      <div className="flex h-16 border-b border-border px-4">
        <div className="relative flex flex-1 items-center justify-center">
          <Brand compact onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            className="md:hidden p-2 -mr-2 rounded-full text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 px-4 py-3 space-y-2">
        {links.map((link) => {
          const isActive =
            link.href === '/favorites'
              ? pathname === '/favorites'
              : link.name === 'Trending'
                ? pathname === '/' && searchParams.get('q') === 'Trending Music'
                : pathname === '/' && !searchParams.get('q');

          return (
           <Link
             key={link.name}
             href={link.href}
             onClick={onClose}
             aria-current={isActive ? 'page' : undefined}
             className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-semibold ${
               isActive
                 ? 'bg-primary-soft text-primary shadow-[inset_0_0_0_1px_var(--border-soft)]'
                 : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
             }`}
           >
             <link.icon className="w-5 h-5" />
             {link.name}
           </Link>
          );
        })}
      </nav>
      
      <div className="p-6 text-xs leading-relaxed text-muted">
        Ad-free, tracking-free streaming.
      </div>
    </aside>
  );
}
