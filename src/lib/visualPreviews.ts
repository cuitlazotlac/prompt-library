import { deleteObject, getBlob, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from '@/lib/firebase';
import type { PromptVisualPreview } from '@/types';

export const MAX_VISUAL_PREVIEWS = 5;
export const MAX_VISUAL_PREVIEW_SIZE = 20 * 1024 * 1024;
export const VISUAL_PREVIEW_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];

export function validateVisualPreview(file: File, currentCount: number): string | null {
  if (currentCount >= MAX_VISUAL_PREVIEWS) return `You can add up to ${MAX_VISUAL_PREVIEWS} previews per prompt.`;
  if (!VISUAL_PREVIEW_MIME_TYPES.includes(file.type)) return 'Use a JPG, PNG, WebP, MP4, or WebM file.';
  if (file.size > MAX_VISUAL_PREVIEW_SIZE) return 'Each preview must be 20 MB or smaller.';
  return null;
}

export function createPreviewMetadata(file: File, uid: string, promptId: string, order: number, id = crypto.randomUUID()): PromptVisualPreview {
  const storagePath = `prompt-previews/${uid}/${promptId}/${id}`;
  return {
    id,
    promptId,
    storagePath,
    thumbnailStoragePath: `${storagePath}-thumbnail`,
    mediaType: file.type.startsWith('video/') ? 'video' : 'image',
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
    order,
    isPrimary: order === 0,
    createdAt: new Date().toISOString(),
  };
}

async function generateVisualThumbnail(file: File): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  if (file.type.startsWith('image/')) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 640 / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext('2d');
      if (!context) { bitmap.close(); return null; }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      return await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
    } catch { return null; }
  }
  const video = document.createElement('video');
  const objectUrl = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = objectUrl;
  return new Promise((resolve) => {
    let finished = false;
    const cleanup = (poster: Blob | null) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(poster);
    };
    const timeout = window.setTimeout(() => cleanup(null), 8000);
    video.addEventListener('loadeddata', () => {
      if (!video.videoWidth || !video.videoHeight) return cleanup(null);
      const scale = Math.min(1, 640 / video.videoWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const context = canvas.getContext('2d');
      if (!context) return cleanup(null);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(cleanup, 'image/jpeg', 0.78);
    }, { once: true });
    video.addEventListener('error', () => cleanup(null), { once: true });
  });
}

export async function uploadPromptPreview(file: File, uid: string, promptId: string, order: number, onProgress?: (progress: number) => void): Promise<PromptVisualPreview> {
  if (!storage || !auth?.currentUser) throw new Error('Firebase Storage is not configured or you are signed out.');
  if (auth.currentUser.uid !== uid) throw new Error('You can only upload previews to your own prompt.');
  const media = createPreviewMetadata(file, uid, promptId, order);
  const task = uploadBytesResumable(ref(storage, media.storagePath), file, {
    contentType: file.type,
    customMetadata: { promptId, ownerId: uid, fileRole: 'preview' },
  });
  await new Promise<void>((resolve, reject) => {
    task.on('state_changed', (snapshot) => {
      onProgress?.(snapshot.totalBytes ? snapshot.bytesTransferred / snapshot.totalBytes * 85 : 0);
    }, reject, () => resolve());
  });
  if (media.thumbnailStoragePath) {
    const thumbnail = await generateVisualThumbnail(file).catch(() => null);
    if (thumbnail) {
      const thumbnailTask = uploadBytesResumable(ref(storage, media.thumbnailStoragePath), thumbnail, {
        contentType: thumbnail.type || 'image/webp',
        customMetadata: { promptId, ownerId: uid, fileRole: 'thumbnail' },
      });
      await new Promise<void>((resolve, reject) => {
        thumbnailTask.on('state_changed', (snapshot) => {
          onProgress?.(85 + (snapshot.totalBytes ? snapshot.bytesTransferred / snapshot.totalBytes * 15 : 0));
        }, reject, () => resolve());
      }).catch(async (error) => {
        await deleteObject(ref(storage!, media.thumbnailStoragePath!)).catch(() => undefined);
        console.warn('Preview uploaded without a thumbnail:', error);
        delete media.thumbnailStoragePath;
        onProgress?.(100);
      });
    } else {
      delete media.thumbnailStoragePath;
      onProgress?.(100);
    }
  } else {
    onProgress?.(100);
  }
  return media;
}

export async function getPrivatePreviewObjectUrl(storagePath: string): Promise<string> {
  if (!storage) throw new Error('Firebase Storage is not configured.');
  const blob = await getBlob(ref(storage, storagePath));
  return URL.createObjectURL(blob);
}

export async function deletePromptPreview(storagePath: string): Promise<void> {
  if (!storage || !auth?.currentUser) throw new Error('Firebase Storage is not configured or you are signed out.');
  if (!storagePath.startsWith('prompt-previews/')) throw new Error('Invalid visual preview path.');
  await deleteObject(ref(storage, storagePath));
}

export async function deletePromptPreviewFiles(previews: PromptVisualPreview[] = []): Promise<void> {
  if (!Array.isArray(previews)) return;
  await Promise.all(previews.flatMap((preview) => [preview.storagePath, preview.thumbnailStoragePath].filter((path): path is string => !!path).map(deletePromptPreview)));
}
