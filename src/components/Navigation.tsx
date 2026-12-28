import React from 'react';
import {
  Bell,
  Building2,
  Clapperboard,
  Compass,
  Home,
  MessageCircle,
  Plus,
  Search,
  User,
} from 'lucide-react';
import type { OverlayScreen, PrimaryNavTab } from '../types/hub';

const PRIMARY_ITEMS: {
  id: PrimaryNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'hubs', label: 'Hubs', icon: Building2 },
  { id: 'reels', label: 'Reels', icon: Clapperboard },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'profile', label: 'Profile', icon: User },
];

interface DesktopSidebarProps {
  activeTab: PrimaryNavTab;
  activeOverlay: OverlayScreen;
  unreadNotifications: number;
  unreadMessages: number;
  onSelectTab: (tab: PrimaryNavTab) => void;
  onOpenOverlay: (overlay: OverlayScreen) => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  activeOverlay,
  unreadNotifications,
  unreadMessages,
  onSelectTab,
  onOpenOverlay,
}) => {
  return (
    <aside
      aria-label="Primary desktop navigation"
      className="hidden lg:flex flex-col fixed left-4 top-4 bottom-4 w-[236px] z-30 ice-dock rounded-[22px] px-4 py-6 justify-between overflow-hidden"
    >
      <div>
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-[var(--font-display)] text-[36px] leading-none font-bold tracking-[-0.045em] text-[#F2F0F5] px-3 py-1 mb-9 block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50 rounded-xl whitespace-nowrap"
        >
          hub<span className="hub-exp-dot">.</span>
        </button>

        <nav aria-label="Main destinations" className="space-y-1.5">
          {PRIMARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id && activeOverlay === null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative w-full flex items-center gap-3.5 px-3.5 py-2.5 text-[14.5px] transition-[background-color,color] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50 ${
                  isActive
                    ? 'ice-active-pill text-white font-semibold'
                    : 'rounded-[3px_12px_3px_12px] text-[#B8B4C2] hover:bg-white/[0.05] hover:text-white font-medium border border-transparent'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--hub-accent)] shadow-[0_0_10px_rgba(var(--hub-accent-rgb),0.8)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-105 ${
                    isActive ? 'text-[var(--hub-accent)]' : 'text-[#8c96a8] group-hover:text-[#F2F4F8]'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1.5 pt-4 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={() => onOpenOverlay('discover')}
          aria-label="Discover HUB V4"
          className={`relative w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'discover'
              ? 'ice-active-pill text-white font-semibold'
              : 'rounded-[12px_3px_12px_3px] text-[#B8B4C2] hover:bg-white/[0.05] hover:text-white border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <Compass className={`h-[17px] w-[17px] ${activeOverlay === 'discover' ? 'text-[var(--hub-accent)]' : 'text-[#8E8A98]'}`} />
            Discover
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--hub-accent)]/85">
            V4
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenOverlay('notifications')}
          aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
          className={`relative w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'notifications'
              ? 'ice-active-pill text-white font-semibold'
              : 'rounded-[12px_3px_12px_3px] text-[#B8B4C2] hover:bg-white/[0.05] hover:text-white border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <Bell className={`h-[17px] w-[17px] ${activeOverlay === 'notifications' ? 'text-[var(--hub-accent)]' : 'text-[#8E8A98]'}`} />
            Notifications
          </span>
          {unreadNotifications > 0 && (
            <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--hub-accent)]">
              {unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpenOverlay('messages')}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ''}`}
          className={`relative w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'messages'
              ? 'ice-active-pill text-white font-semibold'
              : 'rounded-[12px_3px_12px_3px] text-[#B8B4C2] hover:bg-white/[0.05] hover:text-white border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <MessageCircle className={`h-[17px] w-[17px] ${activeOverlay === 'messages' ? 'text-[var(--hub-accent)]' : 'text-[#8E8A98]'}`} />
            Messages
          </span>
          {unreadMessages > 0 && (
            <span className="font-mono tabular-nums text-[11px] font-bold text-[var(--hub-accent)]">
              {unreadMessages}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};

interface MobileBottomNavProps {
  activeTab: PrimaryNavTab;
  activeOverlay: OverlayScreen;
  onSelectTab: (tab: PrimaryNavTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  activeOverlay,
  onSelectTab,
}) => {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label="Primary mobile navigation"
        className="pointer-events-auto ice-dock rounded-[20px_8px_20px_8px] max-w-md mx-auto px-1.5 py-1.5 overflow-hidden"
      >
        <div className="grid grid-cols-5 items-center gap-0.5">
          {PRIMARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id && activeOverlay === null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50 ${
                  isActive
                    ? 'ice-active-pill text-white font-semibold'
                    : 'rounded-[10px_4px_10px_4px] text-[#9A96A3] font-medium hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] transition-colors ${
                    isActive ? 'text-[var(--hub-accent)]' : ''
                  }`}
                />
                <span className="text-[10px] leading-none whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

interface TopHeaderProps {
  title?: string;
  unreadNotifications: number;
  unreadMessages: number;
  onLogoClick: () => void;
  onOpenNotifications: () => void;
  onOpenMessages: () => void;
  onOpenDiscover?: () => void;
  onOpenCreate?: () => void;
}

export const MobileTopHeader: React.FC<TopHeaderProps> = ({
  title,
  unreadNotifications,
  unreadMessages,
  onLogoClick,
  onOpenNotifications,
  onOpenMessages,
  onOpenDiscover,
  onOpenCreate,
}) => {
  return (
    <header className="lg:hidden sticky top-2 z-30 mx-3 mt-2 h-[50px] px-3 ice-dock rounded-[14px_6px_14px_6px] flex items-center justify-between overflow-hidden">
      <button
        type="button"
        onClick={onLogoClick}
        className="font-[var(--font-display)] text-[22px] font-bold tracking-[-0.045em] text-[#F2F0F5] pl-1.5 whitespace-nowrap shrink-0"
      >
        {title ? (
          <span>{title}</span>
        ) : (
          <>
            hub<span className="hub-exp-dot">.</span>
          </>
        )}
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        {onOpenCreate && (
          <button
            type="button"
            onClick={onOpenCreate}
            aria-label="Create content"
            className="h-9 w-9 hub-fab flex items-center justify-center"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
          </button>
        )}
        {onOpenDiscover && (
          <button
            type="button"
            onClick={onOpenDiscover}
            aria-label="Open Discover HUB V4"
            className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[var(--hub-accent)]"
          >
            <Compass className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
          className="relative h-9 w-9 ice-orb-btn flex items-center justify-center text-[#E8EEF6]"
        >
          <Bell className="h-4 w-4" />
          {unreadNotifications > 0 && (
            <span
              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full ring-[1.5px] ring-[#080b12]"
              style={{ backgroundColor: 'var(--hub-accent-3)' }}
            />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenMessages}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ''}`}
          className="relative h-9 w-9 ice-orb-btn flex items-center justify-center text-[#E8EEF6]"
        >
          <MessageCircle className="h-4 w-4" />
          {unreadMessages > 0 && (
            <span
              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full ring-[1.5px] ring-[#080b12]"
              style={{ backgroundColor: 'var(--hub-accent-3)' }}
            />
          )}
        </button>
      </div>
    </header>
  );
};
