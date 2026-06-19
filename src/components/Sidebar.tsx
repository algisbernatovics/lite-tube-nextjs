import Link from 'next/link';
import { Home, Heart, Compass, X } from 'lucide-react';
import Brand from '@/components/Brand';

export default function Sidebar({
  isMobileOpen,
  onClose,
}: {
  isMobileOpen?: boolean;
  onClose?: () => void;
}) {
  const links = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Favorites', href: '/favorites', icon: Heart },
    { name: 'Trending', href: '/?q=Trending+Music', icon: Compass },
  ];

  return (
    <aside
      id="mobile-sidebar"
      role={isMobileOpen ? 'dialog' : undefined}
      aria-modal={isMobileOpen ? true : undefined}
      aria-label="Main navigation"
      className={`
      w-64 flex flex-col bg-surface border-r border-border h-full shrink-0
      transition-transform duration-300 ease-in-out z-40
      fixed md:relative left-0 top-0 bottom-0
      ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `}
    >
      <div className="flex h-16 border-b border-border px-4">
        <div className="relative flex flex-1 items-center justify-center">
          <Brand compact onClick={onClose} />
          <button
            onClick={onClose}
            aria-label="Close navigation menu"
            className="md:hidden p-2 -mr-2 text-foreground/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 px-4 py-3 space-y-2">
        {links.map((link) => (
          <Link
            key={link.name}
            href={link.href}
            onClick={onClose}
            className="flex items-center gap-4 px-4 py-3 text-foreground/80 hover:text-foreground hover:bg-surface-hover rounded-xl transition-all font-medium"
          >
            <link.icon className="w-5 h-5" aria-hidden />
            {link.name}
          </Link>
        ))}
      </nav>

      <div className="p-6 text-xs text-foreground/40">
        Ad-free, tracking-free streaming.
      </div>
    </aside>
  );
}
