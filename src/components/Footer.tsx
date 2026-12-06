import { MailIcon } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Link, useLocation } from 'react-router-dom';

export function Footer() {
  const { pathname } = useLocation();
  if (pathname === '/' || pathname === '/library') return null;

  return (
    <footer className="border-t bg-background sm:ml-[200px]">
      <div className="container flex min-h-16 flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2"><img src="/sarcina-favicon.svg" alt="Prompt Lab Logo" className="h-6 w-6"/><span className="text-sm font-medium">Prompt Lab</span></div>
          <div className="flex items-center gap-4">
            <a href="https://x.com/PromptLab00" target="_blank" rel="noopener noreferrer" aria-label="Prompt Lab on X" className="text-muted-foreground transition-colors hover:text-foreground"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor"/></svg></a>
            <a href="mailto:promptlabapp@gmail.com" aria-label="Email Prompt Lab" className="text-muted-foreground transition-colors hover:text-foreground"><MailIcon className="h-4 w-4"/></a>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3"><nav className="flex items-center gap-4 text-xs text-muted-foreground" aria-label="Company"><Link to="/about" className="transition-colors hover:text-foreground">About</Link><Link to="/terms-of-service" className="transition-colors hover:text-foreground">Terms of Service</Link><Link to="/terms-of-use" className="transition-colors hover:text-foreground">Terms of Use</Link></nav><ThemeToggle /></div>
      </div>
    </footer>
  );
}
