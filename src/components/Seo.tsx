import { Helmet } from 'react-helmet-async';
import { BASE_URL, SITE_NAME, getSeoRoute } from '@/lib/seoRoutes';

interface SeoProps {
  title: string;
  description: string;
  path: string;
  jsonLd?: Record<string, unknown>;
  noindex?: boolean;
}

/** Per-route head tags: title, description, canonical, og/twitter, optional JSON-LD. */
export function Seo({ title, description, path, jsonLd, noindex }: SeoProps) {
  const url = `${BASE_URL}${path}`;
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex ? <meta name="robots" content="noindex" /> : <meta name="robots" content="index, follow" />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </Helmet>
  );
}

/**
 * Registry-driven variant: pulls title/description/noindex from
 * src/lib/seoRoutes.ts so every route stays consistent and auditable.
 */
export function RouteSeo({ path, jsonLd }: { path: string; jsonLd?: Record<string, unknown> }) {
  const meta = getSeoRoute(path);
  if (!meta) return null;
  return (
    <Seo
      title={meta.title}
      description={meta.description}
      path={meta.path}
      noindex={meta.noindex}
      jsonLd={jsonLd}
    />
  );
}
