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
      className="hidden lg:flex flex-col fixed left-4 top-4 bottom-4 w-[236px] z-30 hub-glass-chrome rounded-[20px] px-4 py-6 justify-between overflow-hidden"
    >
      <div>
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-[var(--font-display)] text-[34px] leading-none font-bold tracking-[-0.04em] text-[#F3F6FC] px-3 py-1 mb-9 block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/60 rounded-lg whitespace-nowrap"
        >
          hub<span className="text-[var(--hub-accent-3)]">.</span>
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
                className={`group relative w-full min-h-[44px] flex items-center gap-3.5 px-3.5 py-2.5 text-[14px] transition-[background-color,color,border-color] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/60 ${
                  isActive
                    ? 'ice-active-pill text-[#F3F6FC] font-semibold'
                    : 'rounded-[4px_12px_4px_12px] text-[#8E9BB0] hover:bg-white/[0.04] hover:text-[#F3F6FC] font-medium border border-transparent'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2.5 bottom-2.5 w-[2.5px] bg-[var(--hub-accent)] shadow-[0_0_12px_rgba(0,240,255,0.85)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-105 ${
                    isActive
                      ? 'text-[var(--hub-accent)]'
                      : id === 'hubs'
                        ? 'text-[#8E9BB0] group-hover:text-[var(--hub-accent-2)]'
                        : 'text-[#8E9BB0] group-hover:text-[#F3F6FC]'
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
          className={`relative w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'discover'
              ? 'ice-active-pill text-[#F3F6FC] font-semibold'
              : 'rounded-[12px_4px_12px_4px] text-[#8E9BB0] hover:bg-white/[0.04] hover:text-[#F3F6FC] border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <Compass
              className={`h-[17px] w-[17px] ${
                activeOverlay === 'discover' ? 'text-[var(--hub-accent)]' : 'text-[#8E9BB0]'
              }`}
            />
            Discover
          </span>
          <span className="hub-micro-label text-[var(--hub-accent-2)]">V4</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenOverlay('notifications')}
          aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
          className={`relative w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'notifications'
              ? 'ice-active-pill text-[#F3F6FC] font-semibold'
              : 'rounded-[12px_4px_12px_4px] text-[#8E9BB0] hover:bg-white/[0.04] hover:text-[#F3F6FC] border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <Bell
              className={`h-[17px] w-[17px] ${
                activeOverlay === 'notifications' ? 'text-[var(--hub-accent)]' : 'text-[#8E9BB0]'
              }`}
            />
            Notifications
          </span>
          {unreadNotifications > 0 && (
            <span className="inline-flex items-center gap-1.5 hub-micro-label text-[#C8FF00]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8FF00]" aria-hidden="true" />
              {unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpenOverlay('messages')}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ''}`}
          className={`relative w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'messages'
              ? 'ice-active-pill text-[#F3F6FC] font-semibold'
              : 'rounded-[12px_4px_12px_4px] text-[#8E9BB0] hover:bg-white/[0.04] hover:text-[#F3F6FC] border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <MessageCircle
              className={`h-[17px] w-[17px] ${
                activeOverlay === 'messages' ? 'text-[var(--hub-accent)]' : 'text-[#8E9BB0]'
              }`}
            />
            Messages
          </span>
          {unreadMessages > 0 && (
            <span className="inline-flex items-center gap-1.5 hub-micro-label text-[#C8FF00]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8FF00]" aria-hidden="true" />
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
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label="Primary mobile navigation"
        className="pointer-events-auto hub-glass-chrome rounded-[18px] max-w-md mx-auto px-1.5 py-1.5 overflow-hidden"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {PRIMARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id && activeOverlay === null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[46px] flex flex-col items-center justify-center gap-1 transition-[color,background-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/60 ${
                  isActive
                    ? 'bg-[rgba(0,240,255,0.09)] text-[#F3F6FC] font-semibold'
                    : 'text-[#8E9BB0] font-medium hover:text-[#F3F6FC]'
                }`}
                style={{
                  clipPath: isActive
                    ? 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)'
                    : undefined,
                }}
              >
                <Icon
                  className={`h-[18px] w-[18px] transition-colors ${
                    isActive ? 'text-[var(--hub-accent)]' : ''
                  }`}
                />
                <span className="text-[10px] tracking-[0.04em] uppercase leading-none whitespace-nowrap">
                  {label}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-3 right-3 h-[2px] bg-[var(--hub-accent)] shadow-[0_0_10px_rgba(0,240,255,0.9)]"
                  />
                )}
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
    <header className="lg:hidden sticky top-2 z-30 mx-3 mt-2 h-[54px] px-2.5 hub-glass-chrome rounded-[14px] flex items-center justify-between overflow-hidden">
      <button
        type="button"
        onClick={onLogoClick}
        className="font-[var(--font-display)] text-[22px] font-bold tracking-[-0.04em] text-[#F3F6FC] pl-2 min-h-[44px] flex items-center whitespace-nowrap shrink-0"
      >
        {title ? (
          <span>{title}</span>
        ) : (
          <>
            hub<span className="text-[var(--hub-accent-3)]">.</span>
          </>
        )}
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        {onOpenCreate && (
          <button
            type="button"
            onClick={onOpenCreate}
            aria-label="Create content"
            className="h-10 w-10 hub-fab flex items-center justify-center"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
          </button>
        )}
        {onOpenDiscover && (
          <button
            type="button"
            onClick={onOpenDiscover}
            aria-label="Open Discover HUB V4"
            className="h-10 w-10 hub-tile-btn hub-tile-violet hub-tile-angled flex items-center justify-center text-[var(--hub-accent-2)]"
          >
            <Compass className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
          className="relative h-10 w-10 hub-tile-btn hub-tile-cyan hub-tile-angled flex items-center justify-center text-[#F3F6FC]"
        >
          <Bell className="h-4 w-4" />
          {unreadNotifications > 0 && (
            <span
              className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#C8FF00] ring-[1.5px] ring-[#060913]"
              aria-hidden="true"
            />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenMessages}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ''}`}
          className="relative h-10 w-10 hub-tile-btn hub-tile-cyan hub-tile-angled flex items-center justify-center text-[#F3F6FC]"
        >
          <MessageCircle className="h-4 w-4" />
          {unreadMessages > 0 && (
            <span
              className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#C8FF00] ring-[1.5px] ring-[#060913]"
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </header>
  );
};
