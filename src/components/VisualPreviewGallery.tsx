import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PromptVisualPreview } from '@/types';
import { PromptPreviewAsset } from '@/components/PromptPreviewAsset';

export function VisualPreviewGallery({ previews, title }: { previews: PromptVisualPreview[]; title: string }) {
  const ordered = [...previews].sort((a, b) => a.order - b.order);
  const [selected, setSelected] = useState(0);
  if (!ordered.length) return null;
  const active = ordered[Math.min(selected, ordered.length - 1)];
  const move = (offset: number) => setSelected((index) => (index + offset + ordered.length) % ordered.length);

  return <section aria-label="Visual Preview" className="w-full">
    <div className="relative aspect-video overflow-hidden rounded-md border border-paper-200 bg-paper-100">
      <PromptPreviewAsset key={active.id} media={active} eager controls={active.mediaType === 'video'} className="h-full w-full" />
      {ordered.length > 1 && <>
        <button type="button" aria-label="Previous preview" onClick={() => move(-1)} className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-paper-50/90 text-paper-800 shadow-sm transition hover:bg-white"><ChevronLeft className="h-4 w-4"/></button>
        <button type="button" aria-label="Next preview" onClick={() => move(1)} className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-paper-50/90 text-paper-800 shadow-sm transition hover:bg-white"><ChevronRight className="h-4 w-4"/></button>
        <span className="absolute bottom-3 right-3 rounded bg-paper-900/65 px-2 py-1 font-mono text-[9px] text-white">{selected + 1} / {ordered.length}</span>
      </>}
    </div>
    {ordered.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{ordered.map((media, index) => <button key={media.id} type="button" aria-label={`${media.isPrimary ? 'Primary preview, ' : ''}Preview ${index + 1}: ${media.fileName}`} aria-current={index === selected} onClick={() => setSelected(index)} className={`relative h-14 w-20 shrink-0 overflow-hidden rounded border transition ${index === selected ? 'border-indigo-500 ring-1 ring-indigo-500/30' : 'border-paper-200 opacity-75 hover:opacity-100'}`}><PromptPreviewAsset media={media} thumbnail className="h-full w-full"/><span className="sr-only">{media.isPrimary ? `Primary preview of ${title}` : media.fileName}</span></button>)}</div>}
  </section>;
}
