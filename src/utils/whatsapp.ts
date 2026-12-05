import { business } from '../config/business';

export interface EnquiryDetails {
  fullName: string;
  mobile: string;
  courseOrService: string;
  transmission?: string;
  preferredTime?: string;
  pickupLocation?: string;
  message?: string;
}

/** Collapses runs of spaces and blank lines that would make the WhatsApp message messy. */
function tidy(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Builds the enquiry text exactly as the visitor will see it in WhatsApp before sending. */
export function buildEnquiryMessage(details: EnquiryDetails): string {
  const lines = [
    `Hello ${business.name},`,
    '',
    'I would like to enquire about your services.',
    '',
    `Name: ${tidy(details.fullName)}`,
    `Mobile Number: ${tidy(details.mobile)}`,
    `Course/Service: ${tidy(details.courseOrService)}`,
  ];
  if (details.transmission) lines.push(`Transmission: ${details.transmission}`);
  if (details.preferredTime) lines.push(`Preferred Time: ${details.preferredTime}`);
  if (details.pickupLocation && tidy(details.pickupLocation)) lines.push(`Pickup Location: ${tidy(details.pickupLocation)}`);
  if (details.message && tidy(details.message)) lines.push(`Message: ${tidy(details.message)}`);
  lines.push('', 'Please provide more information about availability and fees.', '', 'Thank you.');
  return lines.join('\n');
}

/** wa.me link with an optional pre-filled message. WhatsApp never sends it without the visitor tapping send. */
export function whatsappUrl(phoneId: string, message?: string): string {
  const base = `https://wa.me/${phoneId}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function primaryWhatsappUrl(message?: string): string {
  return whatsappUrl(business.whatsapp.primary.id, message);
}

export const quickMessages = {
  general: `Hello ${business.name}, I would like to know more about your driving courses.`,
  fees: `Hello ${business.name}, could you please share the fees for your driving courses?`,
};

/** Opens WhatsApp in a new tab. Returns false if the browser blocked the new window. */
export function openWhatsapp(url: string): boolean {
  const opened = window.open(url, '_blank');
  if (opened) {
    try {
      opened.opener = null;
    } catch {
      /* cross-origin: nothing to do */
    }
    return true;
  }
  return false;
}
