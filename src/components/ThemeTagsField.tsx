import { useState } from "react";
import { promptThemes, allPromptTags } from "@/lib/promptTaxonomy";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const triggerStyle = "border-paper-200 bg-paper-surface font-brand text-paper-800 focus:ring-indigo-500";
const menuStyle = "max-h-80 border-paper-200 bg-paper-surface font-brand text-paper-800 shadow-lg";
const itemStyle = "rounded-sm font-brand data-[highlighted]:bg-indigo-100 data-[highlighted]:text-indigo-900 focus:bg-indigo-100 focus:text-indigo-900";

export function ThemeTagsField({ theme, tags, onThemeChange, onTagsChange }: { theme: string; tags: string[]; onThemeChange: (value: string) => void; onTagsChange: (value: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const toggle = (tag: string) => onTagsChange(tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag]);
  const add = () => { const tag = draft.trim(); if (tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase())) onTagsChange([...tags, tag]); setDraft(""); };
  const choices = [...new Set([...(promptThemes.find((item) => item.name === theme)?.tags ?? []), ...allPromptTags])];
  return <section className="space-y-4 font-brand">
    <div className="space-y-2"><div className="flex items-baseline justify-between"><Label htmlFor="prompt-theme" className="font-brand text-paper-800">Category</Label><span className="text-xs text-paper-400">(Required)</span></div><Select value={theme} onValueChange={onThemeChange} required><SelectTrigger id="prompt-theme" aria-label="Category (required)" className={triggerStyle}><SelectValue placeholder="Choose a category" /></SelectTrigger><SelectContent className={menuStyle}>{promptThemes.map((item) => <SelectItem key={item.name} value={item.name} className={itemStyle}><span className="mr-2 inline-flex w-5 justify-center text-indigo-600">{item.icon}</span>{item.name}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2"><div className="flex items-baseline justify-between"><Label htmlFor="prompt-tag" className="font-brand text-paper-800">Tags</Label><span className="text-xs text-paper-400">(Optional)</span></div><div className="flex gap-2"><Input id="prompt-tag" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder="Add a tag and press Enter" className="font-brand placeholder:font-brand" /><button type="button" onClick={add} className="rounded-md border border-paper-200 bg-paper-surface px-3 font-brand text-sm text-paper-700 transition hover:bg-paper-100">Add</button></div>
      <div className="flex flex-wrap gap-2">{choices.map((tag) => <button key={tag} type="button" onClick={() => toggle(tag)} aria-pressed={tags.includes(tag)} className={`rounded-full border px-2.5 py-1 text-xs ${tags.includes(tag) ? "border-primary bg-primary/10" : "text-muted-foreground"}`}>{tag}</button>)}</div>
      <div className="flex flex-wrap gap-1">{tags.map((tag) => <Badge key={tag} variant="secondary" className="gap-1">{tag}<button type="button" aria-label={`Remove ${tag}`} onClick={() => toggle(tag)}>×</button></Badge>)}</div>
    </div>
  </section>;
}
