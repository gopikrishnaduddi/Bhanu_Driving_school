/**
 * BUSINESS INFORMATION — single source of truth.
 *
 * Edit this file to change contact numbers, hours or the address. Every section,
 * the enquiry form, the WhatsApp links, the footer, the SEO tags and the
 * structured data read from here. Keep it plain data (no browser APIs): the build
 * scripts import it too.
 */

export interface ContactNumber {
  /** Exactly as the owner supplied it. Never changed by the code. */
  supplied: string;
  /** How it is shown on the page. */
  display: string;
  /** `tel:` target in international format, or null when the number cannot be dialled reliably. */
  tel: string | null;
  /** WhatsApp id for wa.me links (country code + number, digits only), or null. */
  whatsapp: string | null;
}

export const business = {
  name: 'Sri Bhanu Motor Driving School',
  shortName: 'Sri Bhanu',
  /** Used by the text logo until a real logo is placed in public/assets/branding. */
  wordmark: { primary: 'Sri Bhanu', secondary: 'Motor Driving School' },
  tagline: 'From First Gear to Fearless Driving.',
  established: 2010,

  owner: {
    name: 'MD Vivek',
    role: 'Owner, Sri Bhanu Motor Driving School',
  },

  address: {
    lines: ['#3-803, Vellore Road,', 'Near Durgamma Temple,', 'Greamspet, Chittoor,', 'Andhra Pradesh, India.'],
    streetAddress: '#3-803, Vellore Road, Near Durgamma Temple, Greamspet',
    locality: 'Chittoor',
    region: 'Andhra Pradesh',
    countryCode: 'IN',
    country: 'India',
  },

  /**
   * Contact numbers in the order the owner listed them.
   * The first number has 11 digits as supplied and is confirmed by the owner, so it is
   * displayed unchanged but not linked; calls and WhatsApp use the two 10-digit mobiles.
   * If the owner later confirms a corrected 10-digit version, update `display` and set
   * `tel`/`whatsapp` like the others.
   */
  phones: [
    { supplied: '91777740549', display: '91777740549', tel: null, whatsapp: null },
    { supplied: '8522810549', display: '+91 85228 10549', tel: '+918522810549', whatsapp: '918522810549' },
    { supplied: '9000656197', display: '+91 90006 56197', tel: '+919000656197', whatsapp: '919000656197' },
  ] satisfies ContactNumber[],

  /** Number used by "Call Now" buttons. */
  primaryCall: { display: '+91 85228 10549', tel: '+918522810549' },
  alternativeCall: { display: '+91 90006 56197', tel: '+919000656197' },

  whatsapp: {
    /** Enquiry form messages always go to the primary number. */
    primary: { id: '918522810549', display: '+91 85228 10549' },
    alternative: { id: '919000656197', display: '+91 90006 56197' },
  },

  hours: {
    days: 'Monday – Sunday',
    daysShort: 'Mon – Sun',
    label: '6:00 AM – 8:00 PM',
    /** 24-hour HH:MM, used for validation and structured data. */
    opens: '06:00',
    closes: '20:00',
    openDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  },

  maps: {
    /** Owner-provided Google Maps link (used for "Get Directions"). */
    directionsUrl: 'https://maps.app.goo.gl/5MXPWAR7dMWzruo8A',
    /** Address-based search used for the embedded map (no API key needed). */
    embedQuery: 'Sri Bhanu Motor Driving School, Vellore Road, Greamspet, Chittoor, Andhra Pradesh',
  },

  stats: {
    studentsTrained: 1000,
    programmeDays: 30,
    dailyHours: 1,
    totalHours: 30,
  },

  instructors: { count: 1, note: 'One male instructor' },

  languages: ['Telugu', 'English', 'Tamil'],

  /** Social profiles have not been provided yet. Add full URLs here when available. */
  social: {
    instagram: '',
    facebook: '',
    youtube: '',
  },
} as const;

export type Business = typeof business;

/** Years since the school was established (computed, never hard-coded). */
export function yearsSinceEstablished(now: Date = new Date()): number {
  return now.getFullYear() - business.established;
}
