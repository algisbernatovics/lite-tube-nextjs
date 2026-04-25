"use client";

import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <Navbar onMenuClick={() => setIsMobileMenuOpen(true)} />
      
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-x-0 bottom-0 top-16 z-30 bg-black/60 backdrop-blur-sm transition-opacity md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar isMobileOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />

        <main className="flex-1 overflow-y-auto bg-background p-4 md:p-6 pb-24 relative">
          {children}
        </main>
      </div>
    </div>
  );
}
