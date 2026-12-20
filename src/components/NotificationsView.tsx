import React from 'react';
import { ArrowLeft, CheckCheck } from 'lucide-react';
import type { NotificationItem } from '../types/hub';
import { formatRelativeTime } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onBack: () => void;
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onBack,
  onMarkAllRead,
  onSelectNotification,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5 pb-8 hub-view-enter">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="h-10 w-10 rounded-full ice-orb-btn flex items-center justify-center text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-[var(--font-display)] text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-tight">
              Notifications
            </h1>
            <p className="text-xs text-[var(--hub-muted)] tabular-nums">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="glass-control rounded-full px-4 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="h-4 w-4 text-[var(--hub-accent)]" />
            Mark all read
          </button>
        )}
      </div>

      <section className="glass-panel rounded-[26px] divide-y divide-white/[0.08] overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--hub-muted)]">
            No notifications yet. Activity from followers, posts, Hubs, and messages will appear here.
          </div>
        ) : (
          notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNotification(item)}
              className={`w-full px-4 sm:px-5 py-3.5 flex items-start gap-3.5 text-left transition hover:bg-white/[0.06] ${
                item.read ? '' : 'bg-[var(--hub-accent)]/[0.07]'
              }`}
            >
              <Avatar
                initials={item.actorInitials}
                tone={item.actorTone}
                alt={item.actorName}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-300 leading-snug">
                  <strong className="font-semibold text-white">{item.actorName}</strong>{' '}
                  {item.text}
                </p>
                <p className="mt-1 text-xs text-[var(--hub-muted)] tabular-nums">
                  {formatRelativeTime(item.createdAtMs)}
                  {!item.read ? ' · Unread' : ''}
                </p>
              </div>
            </button>
          ))
        )}
      </section>
    </div>
  );
};
