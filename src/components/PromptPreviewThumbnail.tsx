import type { PromptVisualPreview } from '@/types';
import { PromptPreviewAsset } from '@/components/PromptPreviewAsset';

export function PromptPreviewThumbnail({ previews, className }: { previews?: PromptVisualPreview[]; className: string }) {
  if (!Array.isArray(previews) || !previews.length) return null;
  const ordered = [...previews].sort((a, b) => a.order - b.order);
  const primary = ordered.find((item) => item.isPrimary) ?? ordered[0];
  return <div className={`relative overflow-hidden rounded-md border border-paper-200 bg-paper-100 ${className}`}>
    <PromptPreviewAsset media={primary} thumbnail className="h-full w-full" />
    {ordered.length > 1 && <span className="absolute bottom-1.5 right-1.5 rounded bg-paper-900/70 px-1.5 py-0.5 font-mono text-[9px] text-white">+{ordered.length - 1}</span>}
  </div>;
}
