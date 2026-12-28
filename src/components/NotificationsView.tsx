import React, { useState } from 'react';
import { ArrowLeft, CheckCheck, Trash2 } from 'lucide-react';
import type { NotificationItem } from '../types/hub';
import { formatRelativeTime } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onBack: () => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onBack,
  onMarkAllRead,
  onDeleteNotification,
  onSelectNotification,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const unreadCount = notifications.filter((n) => !n.read).length;
  const shown = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="space-y-5 pb-8 hub-view-enter">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="h-10 w-10 ice-orb-btn flex items-center justify-center text-[#F2F0F5]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-[var(--font-display)] text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#F2F0F5] leading-tight">
              Notifications
            </h1>
            <p className="font-mono text-[11px] text-[var(--hub-muted)] tabular-nums">
              {unreadCount > 0 ? `${unreadCount} unread` : 'all caught up'}
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="glass-control px-4 py-2 text-xs font-semibold text-[#F2F0F5] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="h-4 w-4 text-[var(--hub-accent)]" />
            Mark all read
          </button>
        )}
      </div>

      {/* All / Unread segmented filter */}
      <div className="flex items-center gap-1 p-1 hub-seg-track w-fit">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
            filter === 'all'
              ? 'hub-primary-btn'
              : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3.5 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
            filter === 'unread'
              ? 'hub-primary-btn'
              : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      <section className="glass-panel rounded-[20px] divide-y divide-white/[0.08] overflow-hidden">
        {shown.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--hub-muted)]">
            {filter === 'unread'
              ? 'No unread notifications — you are all caught up.'
              : 'No notifications yet. Activity from followers, posts, Hubs, and messages will appear here.'}
          </div>
        ) : (
          shown.map((item) => (
            <div
              key={item.id}
              className={`relative w-full px-4 sm:px-5 py-3.5 flex items-start gap-3 transition hover:bg-white/[0.05] ${
                item.read ? '' : 'bg-[var(--hub-accent)]/[0.06]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectNotification(item)}
                className="flex-1 min-w-0 flex items-start gap-3.5 text-left"
              >
                <Avatar
                  initials={item.actorInitials}
                  tone={item.actorTone}
                  alt={item.actorName}
                  size="sm"
                  ring={item.read ? 'none' : 'ice'}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#c8d0de] leading-snug">
                    <strong className="font-semibold text-[#F2F4F8]">{item.actorName}</strong>{' '}
                    {item.text}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[var(--hub-muted)] tabular-nums">
                    {formatRelativeTime(item.createdAtMs)}
                    {!item.read && (
                      <span className="text-[var(--hub-accent)]"> · Unread</span>
                    )}
                  </p>
                </div>
                {!item.read && (
                  <span
                    aria-hidden="true"
                    className="mt-2 h-2 w-2 shrink-0 rotate-45 bg-[var(--hub-accent-3)] shadow-[0_0_8px_rgba(var(--hub-accent-3-rgb),0.7)]"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => onDeleteNotification(item.id)}
                aria-label={`Delete notification from ${item.actorName}`}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--hub-muted)] hover:text-rose-300 hover:bg-rose-500/10 transition shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
