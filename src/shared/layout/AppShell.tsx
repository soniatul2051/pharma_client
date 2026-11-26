import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { usePermission } from '@/shared/lib/usePermission';
import { PRIMARY_MOBILE_LINKS, getNavigationLink } from '@/app/navigation';
import { ShellSidebar } from './ShellSidebar';
import { ShellHeader } from './ShellHeader';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const currentUser = useSessionStore((s) => s.currentUser);
  const { hasPermission } = usePermission();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = () => setCollapsed((c) => !c);

  const rawMobileQuickLink = currentUser ? PRIMARY_MOBILE_LINKS[currentUser.role] : undefined;
  const mobileQuickLink =
    rawMobileQuickLink && (!rawMobileQuickLink.resource || hasPermission(rawMobileQuickLink.resource, 'read'))
      ? rawMobileQuickLink
      : undefined;
  const dashboardLink = getNavigationLink('/');
  const supportLink = getNavigationLink('/support');

  return (
    // h-screen + overflow-hidden pins the shell to the viewport so the sidebar
    // nav and the page content scroll independently instead of the whole window
    <div className="h-dvh overflow-hidden flex" style={{ background: 'var(--page)', fontFamily: 'var(--font-ui)' }}>
      <ShellSidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <ShellHeader onMobileMenuOpen={() => setMobileOpen(true)} />

        <main className="flex-1 min-h-0 overflow-y-auto" style={{ background: 'var(--content-bg)' }}>
          {/* h-full gives pages a definite height to resolve against, so a page
              that wants to fill the viewport can do `h-full flex flex-col` and
              let its table scroll internally instead of growing the page. It
              costs nothing for pages that don't: content taller than the box
              still overflows into <main>'s own scroll. */}
          <div className="p-2 sm:p-2.5 pb-4 max-w-full w-full mx-auto h-full">{children}</div>
        </main>
      </div>

      {/* MOBILE NAV BOTTOM BAR */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 flex items-stretch justify-around px-2 z-40 shadow-lg"
        style={{
          height: 'calc(4rem + env(safe-area-inset-bottom))',
          paddingBottom: 'env(safe-area-inset-bottom)',
          background: 'var(--surface)',
          borderTop: '1px solid var(--border-soft)',
          touchAction: 'manipulation',
        }}
      >
        {[dashboardLink, mobileQuickLink, supportLink].filter(Boolean).map((link) => {
          if (!link) return null;
          const Icon = link.icon;
          const isActive = location.pathname === link.path;
          return (
            <Link
              key={link.path}
              to={link.path}
              className="flex flex-col items-center justify-center flex-1 min-w-0"
              style={{ color: isActive ? 'var(--indigo-600)' : 'var(--faint)', fontWeight: isActive ? 600 : 400 }}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[9px] mt-1 truncate max-w-full px-1">{link.name}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center flex-1 min-w-0"
          style={{ color: 'var(--faint)', background: 'transparent', border: 'none' }}
        >
          <Menu className="h-5 w-5" />
          <span className="text-[9px] mt-1">Menu</span>
        </button>
      </div>
    </div>
  );
};

export default AppShell;
