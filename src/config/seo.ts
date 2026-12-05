/**
 * SEO configuration.
 *
 * SITE URL: the address the site is published at. Leave empty until it is known.
 * It can be set in three ways (first one found wins):
 *   1. `VITE_SITE_URL` environment variable (Vercel → Project → Settings → Environment Variables)
 *   2. `siteUrl` below
 *   3. Automatically on Vercel, from its production domain (VERCEL_PROJECT_PRODUCTION_URL)
 * The canonical link, Open Graph URLs, robots.txt and sitemap.xml are generated from it at build time.
 */
export const seo = {
  siteUrl: '',
  title: 'Sri Bhanu Motor Driving School | Car Driving Classes in Chittoor',
  description:
    'Learn to drive confidently at Sri Bhanu Motor Driving School, Chittoor. Established in 2010, offering 30-day manual and automatic driving courses, doorstep pickup and RTO assistance.',
  keywords: [
    'driving school in Chittoor',
    'car driving school in Chittoor',
    'motor driving school in Chittoor',
    'driving classes in Greamspet',
    'driving school on Vellore Road',
    'manual car driving classes in Chittoor',
    'automatic car driving classes in Chittoor',
    'driving licence assistance in Chittoor',
    'driving school near me',
  ],
  ogImage: '/og-image.jpg',
  ogImageAlt: 'Sri Bhanu Motor Driving School, Chittoor: From First Gear to Fearless Driving.',
  locale: 'en_IN',
  themeColor: '#080808',
} as const;
