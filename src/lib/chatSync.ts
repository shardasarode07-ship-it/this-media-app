import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import type { ChatSettings, MessageItem } from '../types/hub';
import { mergeChatSettings } from '../utils/chatThemes';

/**
 * Best-effort Firestore persistence helpers for authenticated users.
 * Never throws unhandled rejections in preview/local mode; logs warnings on sync failure.
 * Raw binary blobs / local object URLs are intentionally excluded from Firestore documents.
 */

export async function syncMessageCreate(
  conversationId: string,
  authUid: string,
  message: MessageItem,
  peerId?: string,
): Promise<boolean> {
  try {
    if (peerId && peerId !== authUid) {
      const convRef = doc(db, 'conversations', conversationId);
      const convSnap = await getDoc(convRef);
      if (!convSnap.exists()) {
        await setDoc(convRef, {
          id: conversationId,
          senderId: authUid,
          recipientId: peerId,
          status: 'request',
          lastMessage: (message.text || 'Sent an attachment').slice(0, 300),
          updatedAt: new Date().toISOString(),
        });
      }
    }
    await setDoc(doc(db, 'conversations', conversationId, 'messages', message.id), {
      id: message.id,
      senderId: authUid,
      text: message.text.slice(0, 1000),
      status: message.status ?? 'sent',
      ...(message.pinned ? { pinned: true } : {}),
      ...(message.saved ? { saved: true } : {}),
      ...(message.forwardedFrom ? { forwardedFrom: message.forwardedFrom.slice(0, 60) } : {}),
      ...(message.expiresAtMs ? { expiresAtMs: message.expiresAtMs } : {}),
      ...(message.replyToNoteText ? { replyToNoteText: message.replyToNoteText.slice(0, 60) } : {}),
      ...(message.replyToNoteMusic ? { replyToNoteMusic: message.replyToNoteMusic.slice(0, 120) } : {}),
      createdAtMs: message.createdAtMs,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Firestore message sync skipped:', err);
    return false;
  }
}

export async function syncMessageUpdate(
  conversationId: string,
  messageId: string,
  patch: Partial<Pick<MessageItem, 'text' | 'editedAtMs' | 'pinned' | 'saved' | 'status'>>,
): Promise<boolean> {
  try {
    await updateDoc(doc(db, 'conversations', conversationId, 'messages', messageId), patch);
    return true;
  } catch (err) {
    console.warn('Firestore message update skipped:', err);
    return false;
  }
}

export async function syncMessageDelete(
  conversationId: string,
  messageId: string,
): Promise<boolean> {
  try {
    await deleteDoc(doc(db, 'conversations', conversationId, 'messages', messageId));
    return true;
  } catch (err) {
    console.warn('Firestore message delete skipped:', err);
    return false;
  }
}

export async function syncChatSettings(
  conversationId: string,
  authUid: string,
  settings: ChatSettings,
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'conversations', conversationId, 'settings', authUid), {
      userId: authUid,
      themeId: settings.themeId,
      backgroundId: settings.backgroundId,
      ...(settings.outgoingColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(settings.outgoingColor) ? { outgoingColor: settings.outgoingColor } : {}),
      ...(settings.incomingColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(settings.incomingColor) ? { incomingColor: settings.incomingColor } : {}),
      ...(settings.accentColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(settings.accentColor) ? { accentColor: settings.accentColor } : {}),
      glassTransparency: settings.glassTransparency,
      bubbleTransparency: settings.bubbleTransparency,
      blurIntensity: settings.blurIntensity,
      borderIntensity: settings.borderIntensity,
      glowIntensity: settings.glowIntensity,
      ambientLighting: settings.ambientLighting,
      bubbleRoundness: settings.bubbleRoundness,
      fontSize: settings.fontSize,
      fontStyle: settings.fontStyle,
      density: settings.density,
      muted: settings.notifications.muted,
      notifyMessages: settings.notifications.messages,
      notifyCalls: settings.notifications.calls,
      notifyPreviews: settings.notifications.previews,
      notifySound: settings.notifications.sound,
      readReceipts: settings.privacy.readReceipts,
      onlineStatus: settings.privacy.onlineStatus,
      typingIndicator: settings.privacy.typingIndicator,
      restricted: settings.privacy.restricted,
      disappearing: settings.privacy.disappearing,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.warn('Firestore chat settings sync skipped:', err);
    return false;
  }
}

export async function loadChatSettings(
  conversationId: string,
  authUid: string,
): Promise<ChatSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'conversations', conversationId, 'settings', authUid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return mergeChatSettings({
      themeId: d.themeId,
      backgroundId: d.backgroundId,
      outgoingColor: typeof d.outgoingColor === 'string' ? d.outgoingColor : undefined,
      incomingColor: typeof d.incomingColor === 'string' ? d.incomingColor : undefined,
      accentColor: typeof d.accentColor === 'string' ? d.accentColor : undefined,
      glassTransparency: typeof d.glassTransparency === 'number' ? d.glassTransparency : undefined,
      bubbleTransparency: typeof d.bubbleTransparency === 'number' ? d.bubbleTransparency : undefined,
      blurIntensity: typeof d.blurIntensity === 'number' ? d.blurIntensity : undefined,
      borderIntensity: typeof d.borderIntensity === 'number' ? d.borderIntensity : undefined,
      glowIntensity: typeof d.glowIntensity === 'number' ? d.glowIntensity : undefined,
      ambientLighting: typeof d.ambientLighting === 'boolean' ? d.ambientLighting : undefined,
      bubbleRoundness: typeof d.bubbleRoundness === 'number' ? d.bubbleRoundness : undefined,
      fontSize: typeof d.fontSize === 'number' ? d.fontSize : undefined,
      fontStyle: d.fontStyle,
      density: d.density,
      notifications: {
        muted: Boolean(d.muted),
        messages: d.notifyMessages !== false,
        calls: d.notifyCalls !== false,
        previews: d.notifyPreviews !== false,
        sound: d.notifySound !== false,
      },
      privacy: {
        readReceipts: d.readReceipts !== false,
        onlineStatus: d.onlineStatus !== false,
        typingIndicator: d.typingIndicator !== false,
        restricted: Boolean(d.restricted),
        disappearing: d.disappearing ?? 'off',
      },
    });
  } catch (err) {
    console.warn('Firestore chat settings load skipped:', err);
    return null;
  }
}

export async function syncBlockRecord(
  authUid: string,
  blockedId: string,
  isBlocking: boolean,
): Promise<boolean> {
  const blockId = `${authUid}_${blockedId}`.replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    if (isBlocking) {
      await setDoc(doc(db, 'blocks', blockId), {
        blockerId: authUid,
        blockedId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'blocks', blockId));
    }
    return true;
  } catch (err) {
    console.warn('Firestore block sync skipped:', err);
    return false;
  }
}

export async function syncReportRecord(
  authUid: string,
  reportId: string,
  targetType: 'user' | 'post' | 'reel' | 'hub_post' | 'message' | 'repost',
  targetId: string,
  reason: string,
): Promise<boolean> {
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      reporterId: authUid,
      targetType,
      targetId: targetId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'general',
      reason: reason.slice(0, 500),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Firestore report sync skipped:', err);
    return false;
  }
}
