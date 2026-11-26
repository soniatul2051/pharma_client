import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { getBreadcrumbLabel, getNavigationLink } from '@/app/navigation';
import { NotificationDropdown } from './NotificationDropdown';
import { AccountDropdown } from './AccountDropdown';
import { OfflineSyncBadge } from './OfflineSyncBadge';
import { BranchSwitcher } from './BranchSwitcher';
import { GlobalSearch } from '@/shared/components/GlobalSearch';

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
      className="shrink-0 select-none flex items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:gap-4 lg:px-5.5 h-14 sm:h-[60px] min-w-0"
      style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border-soft)' }}
    >
      <button
        type="button"
        onClick={onMobileMenuOpen}
        className="md:hidden shrink-0 flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-[var(--subtle)]"
        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--secondary)' }}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex flex-col justify-center min-w-[72px] flex-1">
        <h1 className="truncate text-[15px] sm:text-base font-bold leading-tight" style={{ color: 'var(--sidebar-brand)' }}>
          {title}
        </h1>
        <p className="truncate hidden sm:block" style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--faint)', marginTop: 1 }}>
          {crumb}
        </p>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0 min-w-0">
        {/* Replaces a decorative input that had no handler behind it. */}
        <GlobalSearch />

        <BranchSwitcher />
        <OfflineSyncBadge />
        <NotificationDropdown />
        <AccountDropdown />
      </div>
    </header>
  );
};

export default ShellHeader;
