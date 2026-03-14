import Link from 'next/link';
import { Home, Heart, Compass, Settings, X } from 'lucide-react';

export default function Sidebar({ isMobileOpen, onClose }: { isMobileOpen?: boolean, onClose?: () => void }) {
  const links = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Favorites', href: '/favorites', icon: Heart },
    { name: 'Trending', href: '/', icon: Compass },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className={`
      w-64 flex flex-col bg-surface border-r border-border h-full shrink-0
      transition-transform duration-300 ease-in-out z-40
      fixed md:relative left-0 top-0 bottom-0
      ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `}>
      <div className="p-6 flex items-center justify-between">
        <Link href="/" onClick={onClose} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-lg">L</span>
          </div>
          <span className="text-xl font-bold tracking-wide">LiteTube</span>
        </Link>
        
        {/* Mobile close button */}
        <button onClick={onClose} className="md:hidden p-2 -mr-2 text-foreground/60 hover:text-foreground">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-2">
        {links.map((link) => (
           <Link
             key={link.name}
             href={link.href}
             onClick={onClose}
             className="flex items-center gap-4 px-4 py-3 text-foreground/80 hover:text-foreground hover:bg-surface-hover rounded-xl transition-all font-medium"
           >
             <link.icon className="w-5 h-5" />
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
