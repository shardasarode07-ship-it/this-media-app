import React, { useEffect, useState } from 'react';
import { Bookmark, FolderPlus, Pencil, Play, Trash2, X } from 'lucide-react';
import type { PostItem, ReelItem, SavedCollection } from '../types/hub';
import { sanitizeText } from '../utils/hubLogic';
import { ResilientImage } from './GlassUI';

interface SavedCollectionsModalProps {
  collections: SavedCollection[];
  savedPostIds: string[];
  savedReelIds: string[];
  posts: PostItem[];
  reels: ReelItem[];
  onClose: () => void;
  onCreateCollection: (name: string) => void;
  onRenameCollection: (collectionId: string, name: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onSelectPost: (post: PostItem) => void;
  onSelectReel: (reel: ReelItem) => void;
  onUnsavePost: (postId: string) => void;
  onUnsaveReel: (reelId: string) => void;
}

export const SavedCollectionsModal: React.FC<SavedCollectionsModalProps> = ({
  collections,
  savedPostIds,
  savedReelIds,
  posts,
  reels,
  onClose,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onSelectPost,
  onSelectReel,
  onUnsavePost,
  onUnsaveReel,
}) => {
  const [selectedId, setSelectedId] = useState<string>('all');
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeCollection = collections.find((c) => c.id === selectedId) || null;

  const shownPosts = activeCollection
    ? posts.filter((p) => activeCollection.postIds.includes(p.id))
    : posts.filter((p) => savedPostIds.includes(p.id));
  const shownReels = activeCollection
    ? reels.filter((r) => activeCollection.reelIds.includes(r.id))
    : reels.filter((r) => savedReelIds.includes(r.id));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(newName, 36);
    if (!cleaned) return;
    onCreateCollection(cleaned);
    setNewName('');
  };

  const handleRename = (collectionId: string) => {
    const cleaned = sanitizeText(editDraft, 36);
    if (!cleaned) return;
    onRenameCollection(collectionId, cleaned);
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved posts and collections"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#03050d]/75 backdrop-blur-md p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-2xl rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 max-h-[88vh] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-[var(--hub-accent)]" />
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
              Saved &amp; collections
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved content"
            className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Create new collection */}
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            maxLength={36}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New collection name..."
            className="flex-1 glass-input rounded-[12px_4px_12px_12px] px-3.5 py-2 text-sm text-white placeholder:text-[#8E8A98]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="hub-primary-btn px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Create
          </button>
        </form>

        {/* Collection selector pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedId('all')}
            className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-[transform,filter] duration-100 ${
              selectedId === 'all'
                ? 'hub-primary-btn'
                : 'rounded-[8px_3px_8px_3px] bg-white/[0.05] border border-white/10 text-[#C5C1CE] hover:text-white'
            }`}
          >
            All saved ({savedPostIds.length + savedReelIds.length})
          </button>
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setSelectedId(col.id)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-[transform,filter] duration-100 ${
                selectedId === col.id
                  ? 'hub-primary-btn'
                  : 'rounded-[8px_3px_8px_3px] bg-white/[0.05] border border-white/10 text-[#C5C1CE] hover:text-white'
              }`}
            >
              {col.name} ({col.postIds.length + col.reelIds.length})
            </button>
          ))}
        </div>

        {/* Active collection rename/delete controls */}
        {activeCollection && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            {editingId === activeCollection.id ? (
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={36}
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  className="flex-1 glass-input rounded-lg px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => handleRename(activeCollection.id)}
                  className="text-xs font-semibold text-[var(--hub-accent)]"
                >
                  Save
                </button>
              </div>
            ) : (
              <p className="text-xs font-semibold text-white truncate">{activeCollection.name}</p>
            )}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingId(activeCollection.id);
                  setEditDraft(activeCollection.name);
                }}
                aria-label="Rename collection"
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/[0.08]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCollection(activeCollection.id);
                  setSelectedId('all');
                }}
                aria-label="Delete collection"
                className="h-7 w-7 rounded-lg flex items-center justify-center text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Saved items grid */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {shownPosts.length === 0 && shownReels.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--hub-muted)]">
              Nothing saved here yet. Tap the bookmark icon on any post or reel.
            </div>
          ) : (
            <>
              {shownPosts.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[var(--hub-muted)]">
                    Posts ({shownPosts.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {shownPosts.map((post) => (
                      <div key={post.id} className="group relative aspect-square rounded-xl overflow-hidden bg-[#111016] border border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectPost(post);
                          }}
                          className="h-full w-full block text-left"
                        >
                          {post.mediaType === 'image' && post.mediaUrl ? (
                            <ResilientImage
                              src={post.mediaUrl}
                              alt={post.caption}
                              aspectClass="aspect-square"
                              fallbackLabel={post.authorName}
                            />
                          ) : post.mediaType === 'video' && post.mediaUrl ? (
                            <video
                              src={post.mediaUrl}
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full p-2.5 flex items-center justify-center text-[11px] text-slate-200 text-center">
                              <span className="line-clamp-3">{post.caption}</span>
                            </div>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUnsavePost(post.id)}
                          aria-label={`Remove saved post by ${post.authorName}`}
                          className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {shownReels.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[var(--hub-muted)]">
                    Reels ({shownReels.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {shownReels.map((reel) => (
                      <div key={reel.id} className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-[#111016] border border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectReel(reel);
                          }}
                          className="h-full w-full block text-left"
                        >
                          {reel.isVideoFile && reel.mediaUrl ? (
                            <video
                              src={reel.mediaUrl}
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ResilientImage
                              src={reel.mediaUrl}
                              alt={reel.caption}
                              aspectClass="aspect-[9/16]"
                              fallbackLabel={reel.authorName}
                            />
                          )}
                          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 text-[10px] text-white font-mono">
                            <Play className="h-3 w-3 fill-current text-[var(--hub-accent)]" />
                            @{reel.authorUsername}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUnsaveReel(reel.id)}
                          aria-label={`Remove saved reel by ${reel.authorName}`}
                          className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
