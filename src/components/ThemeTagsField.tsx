import { useState } from "react";
import { promptThemes, allPromptTags } from "@/lib/promptTaxonomy";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export function ThemeTagsField({ theme, tags, onThemeChange, onTagsChange }: { theme: string; tags: string[]; onThemeChange: (value: string) => void; onTagsChange: (value: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const toggle = (tag: string) => onTagsChange(tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag]);
  const add = () => { const tag = draft.trim(); if (tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase())) onTagsChange([...tags, tag]); setDraft(""); };
  const choices = [...new Set([...(promptThemes.find((item) => item.name === theme)?.tags ?? []), ...allPromptTags])];
  return <section className="space-y-3">
    <div className="space-y-2"><Label htmlFor="prompt-theme">Theme</Label><select id="prompt-theme" value={theme} onChange={(event) => onThemeChange(event.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="">Choose a theme</option>{promptThemes.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></div>
    <div className="space-y-2"><Label htmlFor="prompt-tag">Tags</Label><div className="flex gap-2"><Input id="prompt-tag" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder="Add a tag and press Enter" /><button type="button" onClick={add} className="rounded-md border px-3 text-sm">Add</button></div>
      <div className="flex flex-wrap gap-2">{choices.map((tag) => <button key={tag} type="button" onClick={() => toggle(tag)} aria-pressed={tags.includes(tag)} className={`rounded-full border px-2.5 py-1 text-xs ${tags.includes(tag) ? "border-primary bg-primary/10" : "text-muted-foreground"}`}>{tag}</button>)}</div>
      <div className="flex flex-wrap gap-1">{tags.map((tag) => <Badge key={tag} variant="secondary" className="gap-1">{tag}<button type="button" aria-label={`Remove ${tag}`} onClick={() => toggle(tag)}>×</button></Badge>)}</div>
    </div>
  </section>;
}
