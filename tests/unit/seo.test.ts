import { describe, expect, it } from 'vitest';
import { buildHeadTags, buildJsonLd, buildNoscript, buildRobots, buildSitemap, escapeHtml, resolveSiteUrl } from '../../vite/seo';

describe('resolveSiteUrl', () => {
  it('is empty until a URL is known', () => {
    expect(resolveSiteUrl({})).toBe('');
  });
  it('prefers VITE_SITE_URL and strips trailing slashes', () => {
    expect(resolveSiteUrl({ VITE_SITE_URL: 'https://sribhanu.in/', VERCEL_PROJECT_PRODUCTION_URL: 'x.vercel.app' })).toBe('https://sribhanu.in');
  });
  it("falls back to Vercel's production domain", () => {
    expect(resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'sri-bhanu.vercel.app' })).toBe('https://sri-bhanu.vercel.app');
  });
});

describe('structured data', () => {
  const data = buildJsonLd('https://example.com');
  const text = JSON.stringify(data);

  it('describes the business with confirmed details only', () => {
    expect(data['@type']).toEqual(['DrivingSchool', 'LocalBusiness']);
    expect(data.name).toBe('Sri Bhanu Motor Driving School');
    expect(data.foundingDate).toBe('2010');
    expect(data.telephone).toBe('+918522810549');
    expect(text).toContain('#3-803, Vellore Road, Near Durgamma Temple, Greamspet');
    expect(text).toContain('"opens":"06:00"');
    expect(text).toContain('"closes":"20:00"');
  });

  it('invents nothing: no ratings, reviews, coordinates, postal code or prices', () => {
    for (const key of ['aggregateRating', 'review', 'geo', 'latitude', 'postalCode', 'priceRange', 'price']) {
      expect(text).not.toContain(`"${key}"`);
    }
  });

  it('only lists dialable numbers', () => {
    expect(text).not.toContain('91777740549');
  });

  it('omits URLs when the site URL is unknown', () => {
    const anonymous = buildJsonLd('');
    expect(anonymous.url).toBeUndefined();
    expect(anonymous.image).toBeUndefined();
  });
});

describe('head tags, robots and sitemap', () => {
  it('adds canonical and Open Graph URLs only with a site URL', () => {
    expect(buildHeadTags('')).not.toContain('rel="canonical"');
    const tags = buildHeadTags('https://example.com');
    expect(tags).toContain('<link rel="canonical" href="https://example.com/" />');
    expect(tags).toContain('content="https://example.com/og-image.jpg"');
    expect(tags).toContain('<title>Sri Bhanu Motor Driving School | Car Driving Classes in Chittoor</title>');
    expect(tags).toContain('application/ld+json');
  });

  it('escapes HTML', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  });

  it('writes robots.txt with a sitemap line only when possible', () => {
    expect(buildRobots('')).toBe('User-agent: *\nAllow: /\n');
    expect(buildRobots('https://example.com')).toContain('Sitemap: https://example.com/sitemap.xml');
  });

  it('writes a valid single-page sitemap', () => {
    const xml = buildSitemap('https://example.com', new Date('2026-12-05T00:00:00Z'));
    expect(xml).toContain('<loc>https://example.com/</loc>');
    expect(xml).toContain('<lastmod>2026-12-05</lastmod>');
  });

  it('keeps essential details available without JavaScript', () => {
    const html = buildNoscript();
    expect(html).toContain('tel:+918522810549');
    expect(html).toContain('https://wa.me/918522810549');
    expect(html).toContain('91777740549');
  });
});
