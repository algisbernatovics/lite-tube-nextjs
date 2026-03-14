import Link from 'next/link';
import { Home, Heart, Compass, Settings } from 'lucide-react';

export default function Sidebar() {
  const links = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Favorites', href: '/favorites', icon: Heart },
    { name: 'Trending', href: '/', icon: Compass },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 hidden md:flex flex-col bg-surface border-r border-border h-full shrink-0">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-lg">L</span>
          </div>
          <span className="text-xl font-bold tracking-wide">LiteTube</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-2">
        {links.map((link) => (
           <Link
             key={link.name}
             href={link.href}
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
