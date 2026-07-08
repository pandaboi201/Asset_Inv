import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

export function AppLayout() {
  const location = useLocation();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('assetiq.collapsed') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => {
    setCollapsed((c) => {
      localStorage.setItem('assetiq.collapsed', !c ? '1' : '0');
      return !c;
    });
  };

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Mobile backdrop */}
      {mobileOpen && <div onClick={() => setMobileOpen(false)} className="fixed inset-0 bg-black/50 z-40 md:hidden" />}

      <div
        className={cn(
          'shrink-0 transition-[width,transform] duration-300 ease-out',
          collapsed ? 'w-[78px]' : 'w-[264px]',
          'max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-[264px]',
          mobileOpen ? 'max-md:translate-x-0 max-md:shadow-pop' : 'max-md:-translate-x-full',
        )}
      >
        <Sidebar collapsed={!isMobile && collapsed} onNavigate={() => setMobileOpen(false)} />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onToggleSidebar={toggleSidebar} onToggleMobile={() => setMobileOpen((o) => !o)} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
