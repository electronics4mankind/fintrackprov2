import { describe, it, expect, afterEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { RouteSeo } from '@/components/Seo';
import { SEO_ROUTES, TITLE_MAX, DESCRIPTION_MAX, canonicalFor } from '@/lib/seoRoutes';

const MAIN_ROUTES = ['/', '/auth', '/dashboard', '/reports', '/investments', '/about', '/faq', '/contact', '/help'];

const meta = (selector: string) =>
  document.head.querySelector<HTMLMetaElement>(selector)?.getAttribute('content') ?? '';

afterEach(() => {
  cleanup();
  document.head.querySelectorAll('meta, link[rel="canonical"], title').forEach((n) => n.remove());
});

describe('route metadata registry', () => {
  it('has unique paths', () => {
    const paths = SEO_ROUTES.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('keeps titles and descriptions within search-friendly lengths', () => {
    for (const r of SEO_ROUTES) {
      expect(r.title.length, `${r.path} title`).toBeLessThanOrEqual(TITLE_MAX);
      expect(r.description.length, `${r.path} description`).toBeLessThanOrEqual(DESCRIPTION_MAX);
      expect(r.description.length, `${r.path} description too short`).toBeGreaterThan(40);
    }
  });
});

describe.each(MAIN_ROUTES)('head tags for %s', (path) => {
  it('renders canonical, OpenGraph and Twitter card tags', async () => {
    const route = SEO_ROUTES.find((r) => r.path === path)!;
    render(
      <HelmetProvider>
        <RouteSeo path={path} />
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(document.title).toBe(route.title);
    });

    const canonical = document.head
      .querySelector<HTMLLinkElement>('link[rel="canonical"]')
      ?.getAttribute('href');
    expect(canonical).toBe(canonicalFor(path));

    expect(meta('meta[name="description"]')).toBe(route.description);
    expect(meta('meta[property="og:title"]')).toBe(route.title);
    expect(meta('meta[property="og:description"]')).toBe(route.description);
    expect(meta('meta[property="og:url"]')).toBe(canonicalFor(path));
    expect(meta('meta[property="og:type"]')).toBe('website');
    expect(meta('meta[property="og:site_name"]')).toBe('FinTrack');
    expect(meta('meta[name="twitter:card"]')).toBe('summary_large_image');
    expect(meta('meta[name="twitter:title"]')).toBe(route.title);
    expect(meta('meta[name="twitter:description"]')).toBe(route.description);
    expect(meta('meta[name="robots"]')).toBe(route.noindex ? 'noindex' : 'index, follow');
  });
});
