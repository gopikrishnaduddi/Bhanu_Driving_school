import { loadEnv, type Plugin } from 'vite';
import { business } from '../src/config/business.ts';
import { seo } from '../src/config/seo.ts';
import { courses } from '../src/data/courses.ts';
import { rtoServices } from '../src/data/services.ts';

/**
 * SEO plugin
 * ----------
 * Generates everything search engines and social apps read, from the business and
 * SEO config, so there is one place to edit:
 *  - <title>, description, canonical, Open Graph, Twitter and JSON-LD tags in index.html
 *  - a <noscript> block with the essential business details
 *  - robots.txt and sitemap.xml (sitemap only once the site URL is known)
 *  - a preload hint for the heading font
 */

type Env = Record<string, string | undefined>;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolveSiteUrl(env: Env): string {
  const vercelDomain = env.VERCEL_PROJECT_PRODUCTION_URL;
  const raw = env.VITE_SITE_URL || env.SITE_URL || seo.siteUrl || (vercelDomain ? `https://${vercelDomain}` : '');
  return raw.trim().replace(/\/+$/, '');
}

export function buildJsonLd(siteUrl: string): Record<string, unknown> {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['DrivingSchool', 'LocalBusiness'],
    name: business.name,
    slogan: business.tagline,
    description: seo.description,
    foundingDate: String(business.established),
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.streetAddress,
      addressLocality: business.address.locality,
      addressRegion: business.address.region,
      addressCountry: business.address.countryCode,
    },
    telephone: business.primaryCall.tel,
    contactPoint: business.phones
      .filter((phone) => phone.tel)
      .map((phone) => ({
        '@type': 'ContactPoint',
        telephone: phone.tel,
        contactType: 'customer service',
        availableLanguage: [...business.languages],
      })),
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [...business.hours.openDays],
        opens: business.hours.opens,
        closes: business.hours.closes,
      },
    ],
    hasMap: business.maps.directionsUrl,
    areaServed: { '@type': 'City', name: business.address.locality },
    knowsLanguage: ['te', 'en', 'ta'],
    makesOffer: [...courses, ...rtoServices].map((item) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: item.name,
        description: 'summary' in item ? item.summary : item.description,
      },
    })),
  };
  if (siteUrl) {
    data['@id'] = `${siteUrl}/#driving-school`;
    data.url = `${siteUrl}/`;
    data.image = `${siteUrl}${seo.ogImage}`;
  }
  return data;
}

export function buildHeadTags(siteUrl: string): string {
  const absolute = (path: string) => (siteUrl ? `${siteUrl}${path}` : path);
  const json = JSON.stringify(buildJsonLd(siteUrl)).replace(/</g, '\\u003c');
  const tags = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="keywords" content="${escapeHtml(seo.keywords.join(', '))}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    siteUrl ? `<link rel="canonical" href="${escapeHtml(siteUrl)}/" />` : '',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeHtml(business.name)}" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    `<meta property="og:locale" content="${seo.locale}" />`,
    siteUrl ? `<meta property="og:url" content="${escapeHtml(siteUrl)}/" />` : '',
    `<meta property="og:image" content="${escapeHtml(absolute(seo.ogImage))}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(absolute(seo.ogImage))}" />`,
    `<meta name="geo.region" content="IN-AP" />`,
    `<meta name="geo.placename" content="${escapeHtml(business.address.locality)}" />`,
    `<script type="application/ld+json">${json}</script>`,
  ];
  return tags.filter(Boolean).join('\n    ');
}

export function buildNoscript(): string {
  const phones = business.phones
    .map((phone) =>
      phone.tel
        ? `<a href="tel:${phone.tel}">${escapeHtml(phone.display)}</a>`
        : `<span>${escapeHtml(phone.display)}</span>`,
    )
    .join(' &nbsp;|&nbsp; ');
  return `<noscript>
      <style>#intro{display:none!important}</style>
      <div class="noscript">
        <h1>${escapeHtml(business.name)}</h1>
        <p>${escapeHtml(business.tagline)}</p>
        <p>${business.address.lines.map(escapeHtml).join(' ')}</p>
        <p>Phone: ${phones}</p>
        <p>Open ${escapeHtml(business.hours.days)}, ${escapeHtml(business.hours.label)}</p>
        <p><a href="https://wa.me/${business.whatsapp.primary.id}">Chat on WhatsApp</a> &nbsp;|&nbsp; <a href="${escapeHtml(business.maps.directionsUrl)}">Get directions</a></p>
        <p>Turn on JavaScript to see the full website.</p>
      </div>
    </noscript>`;
}

export function buildRobots(siteUrl: string): string {
  const lines = ['User-agent: *', 'Allow: /'];
  if (siteUrl) lines.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
  return `${lines.join('\n')}\n`;
}

export function buildSitemap(siteUrl: string, date = new Date()): string {
  const lastmod = date.toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeHtml(siteUrl)}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

export function seoPlugin(): Plugin {
  let siteUrl = '';

  return {
    name: 'sri-bhanu:seo',
    configResolved(config) {
      const env: Env = { ...loadEnv(config.mode, config.root, ''), ...process.env };
      siteUrl = resolveSiteUrl(env);
      if (config.command === 'build') {
        config.logger.info(
          siteUrl
            ? `\n[seo] Site URL: ${siteUrl} (canonical, Open Graph and sitemap.xml generated)`
            : '\n[seo] No site URL set yet: canonical link and sitemap.xml are skipped. Set VITE_SITE_URL or seo.siteUrl.',
        );
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        let fontPreloads = '';
        if (ctx.bundle) {
          const fonts = Object.keys(ctx.bundle).filter((file) =>
            /(manrope|inter)-latin-wght-normal-[\w-]+\.woff2$/.test(file),
          );
          fontPreloads = fonts
            .map((file) => `<link rel="preload" href="/${file}" as="font" type="font/woff2" crossorigin />`)
            .join('\n    ');
        }
        return html
          .replace('<!--app:head-->', `${buildHeadTags(siteUrl)}${fontPreloads ? `\n    ${fontPreloads}` : ''}`)
          .replace('<!--app:noscript-->', buildNoscript());
      },
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/robots.txt') {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(buildRobots(siteUrl));
          return;
        }
        if (req.url === '/sitemap.xml' && siteUrl) {
          res.setHeader('Content-Type', 'application/xml; charset=utf-8');
          res.end(buildSitemap(siteUrl));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobots(siteUrl) });
      if (siteUrl) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap(siteUrl) });
    },
  };
}
