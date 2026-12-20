import React from 'react';
import {
  Bell,
  Building2,
  Clapperboard,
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
  onOpenCreate: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  activeOverlay,
  unreadNotifications,
  unreadMessages,
  onSelectTab,
  onOpenOverlay,
  onOpenCreate,
}) => {
  return (
    <aside
      aria-label="Primary desktop navigation"
      className="hidden lg:flex flex-col fixed left-4 top-4 bottom-4 w-[240px] z-30 ice-dock rounded-[28px] px-4 py-6 justify-between overflow-hidden"
    >
      <div>
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-[var(--font-display)] text-[34px] leading-none font-bold tracking-[-0.04em] text-white px-3 py-1 mb-8 block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-2xl whitespace-nowrap"
        >
          hub<span className="hub-gradient-text">.</span>
        </button>

        <nav aria-label="Main destinations" className="space-y-1">
          {PRIMARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id && activeOverlay === null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-[15px] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                  isActive
                    ? 'ice-active-pill text-white font-semibold'
                    : 'text-slate-300/80 hover:bg-white/[0.06] hover:text-white font-medium border border-transparent'
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] shrink-0 transition-transform group-hover:scale-105 ${
                    isActive ? 'text-[var(--hub-accent)]' : 'text-slate-400 group-hover:text-white'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenCreate}
          className="mt-7 w-full flex items-center justify-center gap-2 rounded-2xl hub-primary-btn px-4 py-2.5 text-sm font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <Plus className="h-4 w-4" />
          Create
        </button>
      </div>

      <div className="space-y-1 pt-4 border-t border-white/10">
        <button
          type="button"
          onClick={() => onOpenOverlay('notifications')}
          aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'notifications'
              ? 'ice-active-pill text-white'
              : 'text-slate-300/85 hover:bg-white/[0.06] hover:text-white border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <Bell className={`h-[17px] w-[17px] ${activeOverlay === 'notifications' ? 'text-[var(--hub-accent)]' : 'text-slate-400'}`} />
            Notifications
          </span>
          {unreadNotifications > 0 && (
            <span className="font-mono tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.09] text-[var(--hub-accent)]">
              {unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpenOverlay('messages')}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ''}`}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition whitespace-nowrap ${
            activeOverlay === 'messages'
              ? 'ice-active-pill text-white'
              : 'text-slate-300/85 hover:bg-white/[0.06] hover:text-white border border-transparent'
          }`}
        >
          <span className="flex items-center gap-3">
            <MessageCircle className={`h-[17px] w-[17px] ${activeOverlay === 'messages' ? 'text-[var(--hub-accent-2)]' : 'text-slate-400'}`} />
            Messages
          </span>
          {unreadMessages > 0 && (
            <span className="font-mono tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.09] text-[var(--hub-accent-2)]">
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
        className="pointer-events-auto ice-dock rounded-full max-w-md mx-auto px-1.5 py-1 overflow-hidden"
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
                className={`relative min-h-[46px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                  isActive
                    ? 'ice-active-pill text-white font-semibold'
                    : 'text-slate-400 font-medium hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] transition-colors ${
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
  onOpenCreate?: () => void;
}

export const MobileTopHeader: React.FC<TopHeaderProps> = ({
  title,
  unreadNotifications,
  unreadMessages,
  onLogoClick,
  onOpenNotifications,
  onOpenMessages,
  onOpenCreate,
}) => {
  return (
    <header className="lg:hidden sticky top-2 z-30 mx-3 mt-2 h-[52px] px-3 ice-dock rounded-full flex items-center justify-between overflow-hidden">
      <button
        type="button"
        onClick={onLogoClick}
        className="font-[var(--font-display)] text-[22px] font-bold tracking-[-0.04em] text-white pl-2 whitespace-nowrap shrink-0"
      >
        {title ? (
          <span>{title}</span>
        ) : (
          <>
            hub<span className="hub-gradient-text">.</span>
          </>
        )}
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        {onOpenCreate && (
          <button
            type="button"
            onClick={onOpenCreate}
            aria-label="Create content"
            className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-white"
          >
            <Plus className="h-4 w-4 text-[var(--hub-accent)]" />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
          className="relative h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-white"
        >
          <Bell className="h-4 w-4" />
          {unreadNotifications > 0 && (
            <span
              className="absolute top-0 right-0 h-2 w-2 rounded-full ring-[1.5px] ring-[#070a12]"
              style={{ backgroundColor: 'var(--hub-accent)' }}
            />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenMessages}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ''}`}
          className="relative h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-white"
        >
          <MessageCircle className="h-4 w-4" />
          {unreadMessages > 0 && (
            <span
              className="absolute top-0 right-0 h-2 w-2 rounded-full ring-[1.5px] ring-[#070a12]"
              style={{ backgroundColor: 'var(--hub-accent-2)' }}
            />
          )}
        </button>
      </div>
    </header>
  );
};
