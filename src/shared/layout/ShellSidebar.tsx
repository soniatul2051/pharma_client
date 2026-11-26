import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronRight, PanelLeftClose, PanelLeftOpen, Pill, X } from 'lucide-react';
import { useSessionStore, checkFeatureEnabled } from '@/features/auth/store/sessionStore';
import { getGroupedVisibleLinks, type NavigationLink } from '@/app/navigation';
import { prefetchRoute } from '@/app/routes';
import { Tooltip } from '../ui/Tooltip';
import { ALL_OPTIONAL_MODULES } from '@/shared/types';
import { usePermission } from '@/shared/lib/usePermission';

const SIDEBAR_W_EXPANDED = 216;
const SIDEBAR_W_COLLAPSED = 64;

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const routeActive = (pathname: string, path: string) =>
  path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(path + '/');

export const ShellSidebar: React.FC<Props> = ({ collapsed, onToggle, mobileOpen, onMobileClose }) => {
  return (
    <>
      <aside
        className="hidden md:flex flex-col select-none shrink-0 h-screen overflow-hidden transition-all duration-200 ease-in-out"
        style={{ width: collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W_EXPANDED, background: 'var(--sidebar-bg)', borderRight: '1px solid var(--border-soft)' }}
      >
        <SidebarInner collapsed={collapsed} onToggle={onToggle} />
      </aside>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div onClick={onMobileClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />
          <aside
            className="relative h-full flex flex-col shadow-2xl"
            style={{ width: SIDEBAR_W_EXPANDED, background: 'var(--sidebar-bg)', borderRight: '1px solid var(--border-soft)' }}
          >
            <SidebarInner collapsed={false} onToggle={onMobileClose} isMobile />
          </aside>
        </div>
      )}
    </>
  );
};

function SidebarInner({ collapsed, onToggle, isMobile = false }: { collapsed: boolean; onToggle: () => void; isMobile?: boolean }) {
  const location = useLocation();
  const currentUser = useSessionStore((s) => s.currentUser);
  const business = useSessionStore((s) => s.business);
  const featureConfig = useSessionStore((s) => s.featureConfig);
  const { hasPermission } = usePermission();
  const groups = getGroupedVisibleLinks(
    currentUser?.role ?? ('' as never),
    business?.enabledModules ?? ALL_OPTIONAL_MODULES,
    hasPermission,
    (key) => checkFeatureEnabled(key, featureConfig, business),
  );
  const logoIsToggle = collapsed && !isMobile;
  const [logoHovered, setLogoHovered] = useState(false);

  return (
    <div className="flex flex-col h-full" style={{ padding: '14px 10px' }}>
      {/* Brand row */}
      <div className="flex items-center justify-center shrink-0" style={{ gap: 8, minHeight: 30, marginBottom: 10 }}>
        <button
          type="button"
          onClick={logoIsToggle ? onToggle : undefined}
          onMouseEnter={() => logoIsToggle && setLogoHovered(true)}
          onMouseLeave={() => setLogoHovered(false)}
          tabIndex={logoIsToggle ? 0 : -1}
          className="shrink-0 flex items-center justify-center font-bold text-white"
          style={{
            width: 30, height: 30, borderRadius: 8, background: 'var(--indigo-600)',
            border: 'none', padding: 0, position: 'relative', cursor: logoIsToggle ? 'pointer' : 'default',
          }}
          aria-label={logoIsToggle ? 'Expand sidebar' : undefined}
        >
          <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: logoIsToggle && logoHovered ? 0 : 1, transition: 'opacity 180ms ease' }}>
            <Pill size={16} />
          </span>
          <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: logoIsToggle && logoHovered ? 1 : 0, transition: 'opacity 180ms ease' }}>
            <PanelLeftOpen size={16} />
          </span>
        </button>

        {!collapsed && (
          <span className="truncate" style={{ fontSize: 14, fontWeight: 700, color: 'var(--sidebar-brand)', flex: 1 }}>
            PHARMACORE
          </span>
        )}

        {!collapsed && (
          <button
            onClick={onToggle}
            className="shrink-0 flex items-center justify-center transition-colors hover:bg-(--subtle)"
            style={{ width: 26, height: 26, borderRadius: 6, border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--faint)' }}
            aria-label={isMobile ? 'Close menu' : 'Collapse sidebar'}
          >
            {isMobile ? <X size={16} /> : <PanelLeftClose size={18} />}
          </button>
        )}
      </div>

      {/* Business name */}
      {!collapsed && business && (
        <div className="shrink-0 truncate" style={{ marginBottom: 16, fontSize: 11, fontWeight: 600, color: 'var(--faint)', padding: '0 4px' }}>
          {business.businessName}
        </div>
      )}

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto hide-scrollbar">
        {groups.map((group) => (
          <div key={group.label} style={{ marginBottom: 10 }}>
            {!collapsed ? (
              <p
                style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 400, letterSpacing: '1.2px',
                  textTransform: 'uppercase', color: 'var(--nav-group-label)', padding: '0 8px', marginBottom: 4,
                }}
              >
                {group.label}
              </p>
            ) : (
              <div style={{ height: 1, background: 'var(--border-faint)', margin: '6px 8px' }} />
            )}

            {group.links.map((link) => (
              <NavEntry
                key={link.path}
                link={link}
                collapsed={collapsed}
                active={routeActive(location.pathname, link.path)}
                onNavigate={isMobile ? onToggle : undefined}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* User pill */}
      {currentUser && (
        <div className="shrink-0 flex items-center gap-2 mt-2 pt-3" style={{ borderTop: '1px solid var(--border-faint)', justifyContent: collapsed ? 'center' : 'flex-start' }}>
          <UserAvatar name={currentUser.name} />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate" style={{ fontSize: 12, fontWeight: 600, color: 'var(--body)', lineHeight: 1.3 }}>
                {currentUser.name}
              </p>
              <p className="truncate capitalize" style={{ fontSize: 10, color: 'var(--faint)' }}>
                {currentUser.role.replace(/_/g, ' ')}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NavEntry({
  link,
  collapsed,
  active,
  onNavigate,
}: {
  link: NavigationLink;
  collapsed: boolean;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = link.icon;

  return (
    <Tooltip label={link.name} side="right" disabled={!collapsed}>
      <NavLink
        to={link.path}
        end={link.path === '/'}
        onClick={onNavigate}
        // Every page is a separate chunk now, so a cold click would pay a
        // network round trip before anything renders. Pointing at the link is
        // a reliable signal of intent and buys enough time to fetch and parse
        // it, which is what keeps the split from feeling slower than the one
        // big bundle. onFocus covers keyboard navigation; repeat calls are
        // free once the module is cached.
        onMouseEnter={() => prefetchRoute(link.path)}
        onFocus={() => prefetchRoute(link.path)}
        className={`relative flex items-center rounded-[7px] py-1.5 px-2 mb-px w-full no-underline transition-colors ${
          collapsed ? 'justify-center gap-0' : 'justify-start gap-2.5'
        } ${active ? 'bg-(--indigo-active)' : 'bg-transparent hover:bg-(--subtle)'}`}
      >
        {active && (
          <span className="absolute left-0 top-1 bottom-1 w-0.75 rounded-sm" style={{ background: 'var(--indigo-600)' }} />
        )}
        <span className="shrink-0 flex" style={{ color: active ? 'var(--indigo-600)' : 'var(--muted-text)' }}>
          <Icon className="h-4.5 w-4.5" />
        </span>
        {!collapsed && (
          <span
            className="flex-1 truncate text-left"
            style={{ fontSize: 12.5, fontWeight: active ? 700 : 500, color: active ? 'var(--indigo-text)' : 'var(--label)' }}
          >
            {link.name}
          </span>
        )}
      </NavLink>
    </Tooltip>
  );
}

function UserAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div
      className="shrink-0 flex items-center justify-center rounded-full overflow-hidden"
      style={{ width: 28, height: 28, background: 'var(--indigo-tint2)', color: 'var(--indigo-600)', fontSize: 10, fontWeight: 700 }}
    >
      {initials || <ChevronRight size={12} />}
    </div>
  );
}

export default ShellSidebar;
