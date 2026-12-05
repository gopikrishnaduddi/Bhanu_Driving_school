import { business } from '../config/business';

export const LIMITS = {
  nameMin: 2,
  nameMax: 60,
  mobileMax: 20,
  pickupMax: 120,
  messageMax: 500,
  lessonMinutes: 60,
} as const;

/**
 * Accepts Indian mobile numbers with an optional +91 / 91 / 0091 / 0 prefix and common
 * separators (spaces, dashes, brackets, dots). Returns the 10-digit number, or null.
 */
export function normalizeIndianMobile(input: string): string | null {
  const compact = input.trim().replace(/[\s\-().]/g, '');
  const match = /^(?:\+91|0091|91|0)?([6-9]\d{9})$/.exec(compact);
  return match ? match[1] : null;
}

export function formatIndianMobile(tenDigits: string): string {
  return `+91 ${tenDigits.slice(0, 5)} ${tenDigits.slice(5)}`;
}

function toMinutes(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** True when a lesson starting at `start` (HH:MM) finishes within business hours. */
export function isWithinBusinessHours(
  start: string,
  opens: string = business.hours.opens,
  closes: string = business.hours.closes,
  lessonMinutes: number = LIMITS.lessonMinutes,
): boolean {
  const begin = toMinutes(start);
  const open = toMinutes(opens);
  const close = toMinutes(closes);
  if (begin === null || open === null || close === null) return false;
  return begin >= open && begin + lessonMinutes <= close;
}

export interface EnquiryFormValues {
  fullName: string;
  mobile: string;
  courseId: string;
  transmission: string;
  preferredTime: string;
  pickupLocation: string;
  message: string;
}

export type EnquiryErrors = Partial<Record<keyof EnquiryFormValues, string>>;

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u;

export function validateName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return 'Enter your full name.';
  if (name.length < LIMITS.nameMin) return `Your name needs at least ${LIMITS.nameMin} letters.`;
  if (name.length > LIMITS.nameMax) return `Keep your name under ${LIMITS.nameMax} characters.`;
  if (!NAME_PATTERN.test(name)) return 'Use letters, spaces, dots, apostrophes or hyphens only.';
  return undefined;
}

export function validateMobile(value: string): string | undefined {
  if (!value.trim()) return 'Enter your mobile number.';
  if (value.length > LIMITS.mobileMax || !normalizeIndianMobile(value)) {
    return 'Enter a 10-digit Indian mobile number, for example 98765 43210 or +91 98765 43210.';
  }
  return undefined;
}

export function validateEnquiry(values: EnquiryFormValues, options: { knownCourseIds: string[] }): EnquiryErrors {
  const errors: EnquiryErrors = {};
  const nameError = validateName(values.fullName);
  if (nameError) errors.fullName = nameError;
  const mobileError = validateMobile(values.mobile);
  if (mobileError) errors.mobile = mobileError;
  if (!values.courseId || !options.knownCourseIds.includes(values.courseId)) {
    errors.courseId = 'Choose the course or service you are interested in.';
  }
  if (values.preferredTime && !isWithinBusinessHours(values.preferredTime)) {
    errors.preferredTime = `Choose a time between ${business.hours.label}.`;
  }
  if (values.pickupLocation.length > LIMITS.pickupMax) {
    errors.pickupLocation = `Keep the pickup location under ${LIMITS.pickupMax} characters.`;
  }
  if (values.message.length > LIMITS.messageMax) {
    errors.message = `Keep your message under ${LIMITS.messageMax} characters.`;
  }
  return errors;
}
