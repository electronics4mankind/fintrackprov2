import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RouteSeo } from '@/components/Seo';
import { Button } from '@/components/ui/button';
import {
  SEO_ROUTES,
  TITLE_MAX,
  DESCRIPTION_MAX,
  canonicalFor,
} from '@/lib/seoRoutes';

interface DocumentAudit {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  og: Record<string, string>;
  twitter: Record<string, string>;
  headings: { level: number; text: string }[];
  headingIssues: string[];
  unnamedButtons: number;
  jsonLd: { type: string; valid: boolean; error?: string }[];
}

function auditDocument(): DocumentAudit {
  const meta = (selector: string) =>
    document.querySelector<HTMLMetaElement>(selector)?.content ?? '';

  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  document.querySelectorAll<HTMLMetaElement>('meta[property^="og:"]').forEach((m) => {
    og[m.getAttribute('property') || ''] = m.content;
  });
  document.querySelectorAll<HTMLMetaElement>('meta[name^="twitter:"]').forEach((m) => {
    twitter[m.getAttribute('name') || ''] = m.content;
  });

  const headingEls = Array.from(
    document.querySelectorAll<HTMLElement>('main h1, main h2, main h3, main h4, main h5, main h6'),
  );
  const headings = headingEls.map((h) => ({
    level: Number(h.tagName.slice(1)),
    text: (h.textContent || '').trim().slice(0, 80),
  }));

  const headingIssues: string[] = [];
  const h1Count = headings.filter((h) => h.level === 1).length;
  if (h1Count === 0) headingIssues.push('No <h1> found on this route.');
  if (h1Count > 1) headingIssues.push(`${h1Count} <h1> elements found — should be exactly one.`);
  let previous = 0;
  headings.forEach((h) => {
    if (previous && h.level > previous + 1) {
      headingIssues.push(`Level skipped: h${previous} → h${h.level} ("${h.text}").`);
    }
    previous = h.level;
  });

  const unnamedButtons = Array.from(
    document.querySelectorAll<HTMLElement>('button, [role="button"]'),
  ).filter((b) => {
    const label =
      (b.getAttribute('aria-label') || '').trim() ||
      (b.getAttribute('title') || '').trim() ||
      (b.textContent || '').trim();
    return label.length === 0;
  }).length;

  const jsonLd = Array.from(
    document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]'),
  ).map((s) => {
    try {
      const parsed = JSON.parse(s.textContent || '');
      const type = String(parsed['@type'] ?? 'unknown');
      if (!parsed['@context']) return { type, valid: false, error: 'Missing @context' };
      if (!parsed['@type']) return { type, valid: false, error: 'Missing @type' };
      return { type, valid: true };
    } catch (e) {
      return { type: 'unparseable', valid: false, error: (e as Error).message };
    }
  });

  return {
    title: document.title,
    description: meta('meta[name="description"]'),
    canonical: document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? '',
    robots: meta('meta[name="robots"]'),
    og,
    twitter,
    headings,
    headingIssues,
    unnamedButtons,
    jsonLd,
  };
}

function Status({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      {ok ? (
        <CheckCircle2 className="w-4 h-4 text-income" />
      ) : (
        <AlertTriangle className="w-4 h-4 text-expense" />
      )}
      <span className={ok ? 'text-muted-foreground' : 'text-expense'}>{children}</span>
    </span>
  );
}

export default function SeoChecker() {
  const [audit, setAudit] = useState<DocumentAudit | null>(null);

  const run = () => setAudit(auditDocument());
  useEffect(() => {
    const t = setTimeout(run, 150);
    return () => clearTimeout(t);
  }, []);

  return (
    <AppLayout>
      <RouteSeo path="/seo-check" />
      <div className="px-4 pt-6 pb-24 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-bold">SEO Checker</h1>
            <p className="text-sm text-muted-foreground">
              Route metadata, heading hierarchy, button names and structured data.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={run} aria-label="Re-run SEO audit">
            <RefreshCw className="w-4 h-4 mr-1.5" />
            Re-scan
          </Button>
        </div>

        {/* Live document audit */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="font-display font-semibold">This page (live head + DOM)</h2>
          {audit ? (
            <div className="space-y-2 text-sm">
              <p className="break-words"><span className="text-muted-foreground">Title:</span> {audit.title || '—'}</p>
              <p className="break-words"><span className="text-muted-foreground">Description:</span> {audit.description || '—'}</p>
              <p className="break-all"><span className="text-muted-foreground">Canonical:</span> {audit.canonical || '—'}</p>
              <p><span className="text-muted-foreground">Robots:</span> {audit.robots || '—'}</p>
              <Status ok={Boolean(audit.og['og:title'] && audit.og['og:url'] && audit.og['og:description'])}>
                OpenGraph tags {Object.keys(audit.og).length} found
              </Status>
              <br />
              <Status ok={Boolean(audit.twitter['twitter:card'] && audit.twitter['twitter:title'])}>
                Twitter card tags {Object.keys(audit.twitter).length} found
              </Status>
              <div className="pt-2">
                <Status ok={audit.headingIssues.length === 0}>
                  Heading hierarchy ({audit.headings.length} headings)
                </Status>
                <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                  {audit.headings.map((h, i) => (
                    <li key={i} style={{ paddingLeft: (h.level - 1) * 10 }}>
                      h{h.level}: {h.text || '(empty)'}
                    </li>
                  ))}
                </ul>
                {audit.headingIssues.map((issue) => (
                  <p key={issue} className="text-xs text-expense mt-1">{issue}</p>
                ))}
              </div>
              <Status ok={audit.unnamedButtons === 0}>
                {audit.unnamedButtons === 0
                  ? 'All buttons have accessible names'
                  : `${audit.unnamedButtons} button(s) missing an accessible name`}
              </Status>
              <div className="pt-2">
                <Status ok={audit.jsonLd.length > 0 && audit.jsonLd.every((j) => j.valid)}>
                  Structured data ({audit.jsonLd.length} block(s))
                </Status>
                <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                  {audit.jsonLd.map((j, i) => (
                    <li key={i}>
                      {j.type} — {j.valid ? 'valid' : `invalid: ${j.error}`}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Scanning…</p>
          )}
        </section>

        {/* Registry audit */}
        <section className="space-y-3">
          <h2 className="font-display font-semibold">All routes</h2>
          {SEO_ROUTES.map((r) => {
            const titleOk = r.title.length <= TITLE_MAX && r.title.length > 10;
            const descOk = r.description.length <= DESCRIPTION_MAX && r.description.length > 50;
            return (
              <div key={r.path} className="glass-card p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-sm">{r.path}</p>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {r.noindex ? 'noindex' : 'indexable'}
                    {r.schema ? ` • ${r.schema}` : ''}
                  </span>
                </div>
                <p className="text-xs break-words">{r.title}</p>
                <p className="text-xs text-muted-foreground break-words">{r.description}</p>
                <p className="text-[10px] text-muted-foreground break-all">{canonicalFor(r.path)}</p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Status ok={titleOk}>Title {r.title.length}/{TITLE_MAX}</Status>
                  <Status ok={descOk}>Description {r.description.length}/{DESCRIPTION_MAX}</Status>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </AppLayout>
  );
}
