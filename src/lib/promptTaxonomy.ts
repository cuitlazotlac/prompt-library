export const promptThemes = [
  { name: "AI & Machine Learning", icon: "✳", tags: ["machine learning", "LLMs", "generative AI", "prompt engineering", "computer vision", "data science"] },
  { name: "Automation & Agents", icon: "↗", tags: ["automation", "AI agents", "workflows", "orchestration", "integrations"] },
  { name: "Research & Education", icon: "⌕", tags: ["research", "analysis", "education", "teaching", "science", "summarization"] },
  { name: "Product & Strategy", icon: "◈", tags: ["product", "strategy", "roadmaps", "project management", "productivity", "planning"] },
  { name: "Development & Code", icon: "⌘", tags: ["programming", "code review", "debugging", "documentation", "developer tools", "testing"] },
  { name: "Writing & Language", icon: "✎", tags: ["writing", "copywriting", "storytelling", "editing", "translation", "content"] },
  { name: "Design & UX", icon: "◌", tags: ["design", "UX", "accessibility", "branding", "prototyping", "visual design"] },
  { name: "Marketing & Growth", icon: "↗", tags: ["marketing", "growth", "SEO", "social media", "sales", "advertising"] },
  { name: "Communication & Support", icon: "☏", tags: ["communication", "customer support", "community", "email", "facilitation"] },
  { name: "Business & Operations", icon: "▦", tags: ["business", "entrepreneurship", "finance", "career", "operations", "leadership"] },
  { name: "Health & Wellbeing", icon: "♡", tags: ["health", "wellbeing", "fitness", "mental health", "nutrition"] },
  { name: "Law & Cybersecurity", icon: "⌑", tags: ["legal", "cybersecurity", "privacy", "compliance", "risk"] },
  { name: "Climate & Environment", icon: "♧", tags: ["climate", "sustainability", "environment", "energy"] },
  { name: "Arts & Entertainment", icon: "♫", tags: ["arts", "media", "entertainment", "music", "image generation", "video"] },
] as const;

export const allPromptTags = [...new Set(promptThemes.flatMap((theme) => theme.tags))];
