import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  CollegeHub,
  PostItem,
  RepostRecord,
  SavedCollection,
  VerificationMethod,
} from '../types/hub';
import {
  FIELD_LIMITS,
  canAccessHubContent,
  countPostReposts,
  hasUserReposted,
  sanitizeText,
  verifyInstitutionalEmail,
  verifyInviteCode,
} from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';
import { PostCard } from './PostCard';

interface HubsViewProps {
  meId: string;
  hubs: CollegeHub[];
  reposts: RepostRecord[];
  savedPostIds?: Set<string>;
  followingIds?: Set<string>;
  collections?: SavedCollection[];
  selectedHubId: string | null;
  onSelectHub: (hubId: string | null) => void;
  onVerifyHub: (hubId: string, method: VerificationMethod, status: 'verified' | 'pending') => void;
  onLeaveHub?: (hubId: string) => void;
  onCreateHubPost: (hubId: string, caption: string) => void;
  onToggleLike: (postId: string, hubId?: string) => void;
  onAddComment: (postId: string, text: string, hubId?: string, parentCommentId?: string) => void;
  onToggleCommentLike?: (postId: string, commentId: string, hubId?: string) => void;
  onEditComment?: (postId: string, commentId: string, text: string, hubId?: string) => void;
  onDeleteComment?: (postId: string, commentId: string, hubId?: string) => void;
  onToggleSave?: (postId: string) => void;
  onAddToCollection?: (collectionId: string, postId: string) => void;
  onToggleFollow?: (userId: string) => void;
  onHidePost?: (postId: string) => void;
  onDeletePost?: (postId: string, hubId?: string) => void;
  onOpenRepost: (post: PostItem) => void;
  onShare: (post: PostItem) => void;
  onOpenAuthor: (userId: string) => void;
  onReportPost: (post: PostItem) => void;
  onReportRepost?: (repostId: string) => void;
}

export const HubsView: React.FC<HubsViewProps> = ({
  meId,
  hubs,
  reposts,
  savedPostIds,
  followingIds,
  collections,
  selectedHubId,
  onSelectHub,
  onVerifyHub,
  onLeaveHub,
  onCreateHubPost,
  onToggleLike,
  onAddComment,
  onToggleCommentLike,
  onEditComment,
  onDeleteComment,
  onToggleSave,
  onAddToCollection,
  onToggleFollow,
  onHidePost,
  onDeletePost,
  onOpenRepost,
  onShare,
  onOpenAuthor,
  onReportPost,
  onReportRepost,
}) => {
  const [innerTab, setInnerTab] = useState<'feed' | 'announcements' | 'info' | 'members'>('feed');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [method, setMethod] = useState<VerificationMethod>('email');
  const [emailInput, setEmailInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [postDraft, setPostDraft] = useState('');

  const selectedHub = hubs.find((h) => h.id === selectedHubId) || null;

  if (!selectedHub) {
    return (
      <div className="space-y-6 pb-8 hub-view-enter">
        <div className="px-1">
          <p className="font-mono text-[11px] font-medium tracking-wide text-[var(--hub-muted)]">
            verified campus communities
          </p>
          <h1 className="mt-1 font-[var(--font-display)] text-[30px] sm:text-[36px] font-bold tracking-[-0.04em] text-[#F2F0F5]">
            College Hubs
          </h1>
          <p className="mt-1 text-sm text-[var(--hub-muted)] max-w-xl">
            Private communities for each campus. Only verified students can view posts or the member directory.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {hubs.map((hub, idx) => {
            const isVerified = canAccessHubContent(hub.myStatus);
            const isPending = hub.myStatus === 'pending';
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => {
                  onSelectHub(hub.id);
                  setInnerTab('feed');
                  setConfirmLeave(false);
                  setVerifyError('');
                }}
                className={`glass-panel rounded-[20px] overflow-hidden text-left group flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50 hover:-translate-y-0.5 ${
                  idx === 0 ? 'md:col-span-2 xl:col-span-1' : ''
                }`}
              >
                <div className="relative w-full overflow-hidden">
                  <ResilientImage
                    src={hub.bannerUrl}
                    alt={`${hub.name} campus`}
                    aspectClass="aspect-[16/9]"
                    fallbackLabel={hub.shortName}
                    className="group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080b12]/94 via-[#080b12]/30 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <h2 className="font-[var(--font-display)] text-lg font-semibold leading-snug tracking-tight">
                      {hub.name}
                    </h2>
                    <p className="text-xs text-[#D6D3DE]">
                      {hub.city} · {hub.verifiedCountLabel}
                    </p>
                  </div>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-sm text-[#C5C1CE] leading-relaxed">{hub.description}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.08] text-xs font-medium">
                    <span className={isVerified ? 'text-[var(--hub-accent)] flex items-center gap-1.5' : isPending ? 'text-amber-300 flex items-center gap-1.5' : 'text-[var(--hub-muted)] flex items-center gap-1.5'}>
                      {isVerified ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified member
                        </>
                      ) : isPending ? (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          Pending approval
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Verification required
                        </>
                      )}
                    </span>
                    <span className="font-semibold text-[#F2F0F5] group-hover:text-[var(--hub-accent)] transition-colors">
                      {isVerified ? 'Open Hub' : 'View Hub'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const isVerified = canAccessHubContent(selectedHub.myStatus);
  const isPending = selectedHub.myStatus === 'pending';

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError('');

    if (method === 'email') {
      if (!verifyInstitutionalEmail(emailInput, selectedHub.domain)) {
        setVerifyError(`Please enter a valid @${selectedHub.domain} institutional email address.`);
        return;
      }
      onVerifyHub(selectedHub.id, 'email', 'verified');
      setEmailInput('');
      return;
    }

    if (method === 'invite_code') {
      if (!verifyInviteCode(codeInput, selectedHub.inviteCode)) {
        setVerifyError('Invalid invite code. Check with your campus administrator or verify via email.');
        return;
      }
      onVerifyHub(selectedHub.id, 'invite_code', 'verified');
      setCodeInput('');
      return;
    }

    onVerifyHub(selectedHub.id, 'admin_approval', 'pending');
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(postDraft, FIELD_LIMITS.captionMax);
    if (!cleaned) return;
    onCreateHubPost(selectedHub.id, cleaned);
    setPostDraft('');
  };

  return (
    <div className="space-y-5 pb-8">
      <button
        type="button"
        onClick={() => onSelectHub(null)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white px-1"
      >
        <ArrowLeft className="h-4 w-4" />
        All College Hubs
      </button>

      {/* Hub Hero Banner */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className="relative">
          <ResilientImage
            src={selectedHub.bannerUrl}
            alt={selectedHub.name}
            aspectClass="aspect-[21/9]"
            fallbackLabel={selectedHub.shortName}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080b12]/92 via-[#080b12]/32 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <h1 className="font-[var(--font-display)] text-2xl font-bold leading-tight">
              {selectedHub.name}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-200">
              {selectedHub.city} · {selectedHub.verifiedCountLabel} · @{selectedHub.domain}
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {selectedHub.description}
          </p>
          <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            {isVerified ? (
              <>
                <ShieldCheck className="h-4 w-4 text-sky-300" />
                Verified access
              </>
            ) : isPending ? (
              <>
                <Clock className="h-4 w-4 text-amber-300" />
                Approval requested
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 text-slate-400" />
                Members only
              </>
            )}
          </span>
        </div>
      </div>

      {/* Privacy Gate for unverified users */}
      {!isVerified ? (
        <section className="glass-panel-strong rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 hub-primary-btn flex items-center justify-center shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                Verify membership to enter {selectedHub.shortName}
              </h2>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                Posts, discussions, and the student member directory are hidden from non-members. Choose a verification method below.
              </p>
            </div>
          </div>

          {isPending ? (
            <div className="rounded-2xl bg-amber-500/15 border border-amber-400/30 p-4 text-sm text-amber-100 space-y-2">
              <p className="font-semibold">Administrator approval pending</p>
              <p className="text-xs leading-relaxed text-amber-200/90">
                Your join request is queued for review. You can also verify instantly using an institutional email or approved invitation code.
              </p>
              <button
                type="button"
                onClick={() => setMethod('invite_code')}
                className="mt-1 text-xs font-semibold underline"
              >
                Use an invite code instead
              </button>
            </div>
          ) : null}

          <div
            role="tablist"
            aria-label="Verification method"
            className="grid grid-cols-3 gap-1 p-1 hub-seg-track"
          >
            <button
              type="button"
              role="tab"
              aria-selected={method === 'email'}
              onClick={() => {
                setMethod('email');
                setVerifyError('');
              }}
              className={`py-2 px-2 text-xs sm:text-sm font-medium transition whitespace-nowrap flex items-center justify-center gap-1.5 ${
                method === 'email' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <Mail className="h-3.5 w-3.5 hidden sm:inline" />
              Email
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={method === 'invite_code'}
              onClick={() => {
                setMethod('invite_code');
                setVerifyError('');
              }}
              className={`py-2 px-2 text-xs sm:text-sm font-medium transition whitespace-nowrap flex items-center justify-center gap-1.5 ${
                method === 'invite_code' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5 hidden sm:inline" />
              Invite code
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={method === 'admin_approval'}
              onClick={() => {
                setMethod('admin_approval');
                setVerifyError('');
              }}
              className={`py-2 px-2 text-xs sm:text-sm font-medium transition whitespace-nowrap flex items-center justify-center gap-1.5 ${
                method === 'admin_approval' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 hidden sm:inline" />
              Approval
            </button>
          </div>

          <form onSubmit={handleVerifySubmit} className="space-y-4">
            {method === 'email' && (
              <div>
                <label htmlFor="hub-verify-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Institutional email (@{selectedHub.domain})
                </label>
                <input
                  id="hub-verify-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={`student@${selectedHub.domain}`}
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-400"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Your institutional email is checked for domain membership and never shown publicly.
                </p>
              </div>
            )}

            {method === 'invite_code' && (
              <div>
                <label htmlFor="hub-verify-code" className="block text-xs font-medium text-slate-300 mb-1.5">
                  College invitation code
                </label>
                <input
                  id="hub-verify-code"
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Enter code"
                  className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-mono uppercase tracking-wider text-white placeholder:text-slate-400"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Enter the invitation code issued by your {selectedHub.shortName} Hub administrator.
                </p>
              </div>
            )}

            {method === 'admin_approval' && (
              <p className="text-sm text-slate-300 leading-relaxed">
                Submit a join request to the {selectedHub.shortName} Hub administrators. Private posts stay hidden until approved.
              </p>
            )}

            {verifyError && (
              <p role="alert" className="text-xs font-medium text-rose-200 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3.5 py-2.5">
                {verifyError}
              </p>
            )}

            <button
              type="submit"
              className="hub-primary-btn px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              {method === 'admin_approval' ? 'Request Hub approval' : 'Verify & join Hub'}
            </button>
          </form>
        </section>
      ) : (
        <div className="space-y-5">
          {/* Verified sub-tabs */}
          <div className="flex items-center gap-1 p-1 hub-seg-track overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setInnerTab('feed')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
                innerTab === 'feed' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              Feed
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('announcements')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                innerTab === 'announcements' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5" />
              Announcements
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('members')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                innerTab === 'members' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Members ({selectedHub.members.length})
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('info')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                innerTab === 'info' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Rules
            </button>
          </div>

          {innerTab === 'announcements' ? (
            <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Megaphone className="h-4 w-4 text-[var(--hub-accent)]" />
                Campus announcements
              </div>
              <div className="space-y-3 text-sm text-slate-300">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-1">
                  <p className="font-semibold text-white">Welcome to {selectedHub.name}</p>
                  <p className="text-xs leading-relaxed text-[var(--hub-muted)]">
                    Share study notes, project critiques, club schedules, and campus finds with verified @{selectedHub.domain} peers.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-1">
                  <p className="font-semibold text-white">Verified-only visibility</p>
                  <p className="text-xs leading-relaxed text-[var(--hub-muted)]">
                    All community posts and the member directory stay private inside this Hub. Use Report on any post that breaks campus rules.
                  </p>
                </div>
              </div>
            </section>
          ) : innerTab === 'info' ? (
            <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="h-4 w-4 text-[var(--hub-accent-2)]" />
                Community guidelines
              </div>
              <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <li>Keep discussions respectful and relevant to {selectedHub.shortName} students.</li>
                <li>Never share private addresses, exams, or unauthorized personal contact info.</li>
                <li>Credit original authors when sharing notes, photography, or design work.</li>
                <li>Report spam or harassment using the post menu so moderators can review it.</li>
              </ol>
              {onLeaveHub && (
                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-xs text-[var(--hub-muted)]">Leave this Hub and re-verify later to return.</p>
                  {confirmLeave ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmLeave(false)}
                        className="px-3 py-1.5 glass-control text-xs text-slate-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLeaveHub(selectedHub.id);
                          setConfirmLeave(false);
                          setInnerTab('feed');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-xs font-semibold text-rose-200"
                      >
                        Confirm leave
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmLeave(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-rose-500/15 text-xs font-medium text-rose-300 transition"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Leave Hub
                    </button>
                  )}
                </div>
              )}
            </section>
          ) : innerTab === 'feed' ? (
            <>
              <form onSubmit={handleCreatePost} className="glass-panel rounded-[20px] p-4 sm:p-5 space-y-3">
                <label htmlFor="hub-post-input" className="block text-xs font-medium text-[#B8B4C2]">
                  Post to {selectedHub.shortName} members only
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="hub-post-input"
                    type="text"
                    maxLength={FIELD_LIMITS.captionMax}
                    value={postDraft}
                    onChange={(e) => setPostDraft(e.target.value)}
                    placeholder="Share a campus update, study group, or question..."
                    className="flex-1 glass-input rounded-[14px_6px_14px_14px] px-4 py-2.5 text-sm text-[#F2F0F5] placeholder:text-[#7E7A8B]"
                  />
                  <button
                    type="submit"
                    disabled={!postDraft.trim()}
                    aria-label="Publish Hub post"
                    className="min-h-[42px] px-4 hub-primary-btn text-sm flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
                  >
                    <Send className="h-4 w-4" />
                    Post
                  </button>
                </div>
              </form>

              <div className="space-y-4">
                {selectedHub.posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUserId={meId}
                    isSaved={savedPostIds?.has(post.id)}
                    isFollowingAuthor={followingIds?.has(post.authorId)}
                    collections={collections}
                    repostsCount={countPostReposts(post.id, reposts)}
                    repostedByMe={hasUserReposted(meId, post.id, reposts)}
                    onToggleLike={onToggleLike}
                    onAddComment={onAddComment}
                    onToggleCommentLike={onToggleCommentLike}
                    onEditComment={onEditComment}
                    onDeleteComment={onDeleteComment}
                    onToggleSave={onToggleSave}
                    onAddToCollection={onAddToCollection}
                    onToggleFollow={onToggleFollow}
                    onHidePost={onHidePost}
                    onDeletePost={onDeletePost}
                    onOpenRepost={onOpenRepost}
                    onShare={onShare}
                    onOpenAuthor={onOpenAuthor}
                    onReportPost={onReportPost}
                    onReportRepost={onReportRepost}
                  />
                ))}
              </div>
            </>
          ) : (
            <section className="glass-panel rounded-3xl p-4 sm:p-6 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <h2 className="text-sm font-semibold text-white">Verified member directory</h2>
                <span className="text-xs text-slate-400">Private contact info hidden</span>
              </div>
              <ul className="divide-y divide-white/10">
                {selectedHub.members.map((member) => (
                  <li key={member.userId} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenAuthor(member.userId)}
                      className="flex items-center gap-3 text-left min-w-0"
                    >
                      <Avatar
                        initials={member.initials}
                        tone={member.tone}
                        alt={member.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {member.displayName}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          @{member.username} · {member.major} · {member.year}
                        </p>
                      </div>
                    </button>
                    <span className="text-xs font-medium text-sky-300 shrink-0">
                      Verified
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
