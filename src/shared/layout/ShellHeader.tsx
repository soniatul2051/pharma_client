import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { getBreadcrumbLabel, getNavigationLink } from '@/app/navigation';
import { NotificationDropdown } from './NotificationDropdown';
import { AccountDropdown } from './AccountDropdown';
import { OfflineSyncBadge } from './OfflineSyncBadge';

interface Props {
  onMobileMenuOpen: () => void;
}

function resolveTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard';
  return getNavigationLink(pathname).name;
}

export const ShellHeader: React.FC<Props> = ({ onMobileMenuOpen }) => {
  const location = useLocation();
  const title = resolveTitle(location.pathname);
  const crumb = getBreadcrumbLabel(location.pathname);

  return (
    <header
      className="flex-shrink-0 select-none flex items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:gap-4 lg:px-[22px]"
      style={{ height: 60, background: 'var(--surface)', borderBottom: '1px solid var(--border-soft)' }}
    >
      <button
        onClick={onMobileMenuOpen}
        className="md:hidden flex-shrink-0"
        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--secondary)' }}
        aria-label="Menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex flex-col justify-center min-w-0 flex-1">
        <h1 className="truncate" style={{ fontSize: 16, fontWeight: 700, color: 'var(--sidebar-brand)', lineHeight: 1.2 }}>
          {title}
        </h1>
        <p className="truncate hidden sm:block" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--faint)', marginTop: 1 }}>
          {crumb}
        </p>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 ml-auto flex-shrink-0">
        <div className="hidden sm:flex items-center rounded-lg border px-2.5 py-1.5 max-w-[200px]" style={{ background: 'var(--subtle)', borderColor: 'var(--border-soft)' }}>
          <Search className="h-3.5 w-3.5 mr-2 shrink-0" style={{ color: 'var(--faint)' }} />
          <input
            type="text"
            placeholder="Search..."
            className="bg-transparent border-none outline-none w-full"
            style={{ fontSize: 12, color: 'var(--body)' }}
          />
        </div>

        <OfflineSyncBadge />
        <NotificationDropdown />
        <AccountDropdown />
      </div>
    </header>
  );
};

export default ShellHeader;
