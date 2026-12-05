import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  formatIndianMobile,
  isWithinBusinessHours,
  normalizeIndianMobile,
  validateEnquiry,
  validateName,
  type EnquiryFormValues,
} from '../../src/utils/validation';
import { enquiryOptions, trainingTimeSlots } from '../../src/data/enquiry';

describe('normalizeIndianMobile', () => {
  it.each([
    ['9876543210', '9876543210'],
    ['98765 43210', '9876543210'],
    ['+91 98765 43210', '9876543210'],
    ['+91-98765-43210', '9876543210'],
    ['919876543210', '9876543210'],
    ['0091 9876543210', '9876543210'],
    ['09876543210', '9876543210'],
    ['(+91) 98765.43210', '9876543210'],
    ['6123456789', '6123456789'],
    ['9198765432', '9198765432'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeIndianMobile(input)).toBe(expected);
  });

  it.each(['12345', '5876543210', '98765432101', '+1 9876543210', 'abcdefghij', '', '+91', '91777740549'])(
    'rejects %s',
    (input) => {
      expect(normalizeIndianMobile(input)).toBeNull();
    },
  );

  it('formats for display', () => {
    expect(formatIndianMobile('9876543210')).toBe('+91 98765 43210');
  });
});

describe('validateName', () => {
  it('requires a name', () => {
    expect(validateName('   ')).toBeTruthy();
  });
  it('enforces length limits', () => {
    expect(validateName('A')).toBeTruthy();
    expect(validateName('A'.repeat(LIMITS.nameMax + 1))).toBeTruthy();
  });
  it('accepts names in Indian scripts and with initials', () => {
    expect(validateName('శ్రీనివాస్')).toBeUndefined();
    expect(validateName('முருகன்')).toBeUndefined();
    expect(validateName('M. D. Vivek')).toBeUndefined();
    expect(validateName("D'Souza-Rao")).toBeUndefined();
  });
  it('rejects digits and symbols', () => {
    expect(validateName('Ravi123')).toBeTruthy();
    expect(validateName('<script>')).toBeTruthy();
  });
});

describe('isWithinBusinessHours (6:00 AM – 8:00 PM, one-hour lessons)', () => {
  it.each(['06:00', '12:30', '19:00'])('accepts %s', (time) => expect(isWithinBusinessHours(time)).toBe(true));
  it.each(['05:59', '19:30', '20:00', '23:00', '6:00', 'later'])('rejects %s', (time) =>
    expect(isWithinBusinessHours(time)).toBe(false),
  );
  it('offers only slots inside business hours', () => {
    expect(trainingTimeSlots).toHaveLength(14);
    expect(trainingTimeSlots[0]).toEqual({ value: '06:00', label: '6:00 AM – 7:00 AM' });
    expect(trainingTimeSlots.at(-1)).toEqual({ value: '19:00', label: '7:00 PM – 8:00 PM' });
    trainingTimeSlots.forEach((slot) => expect(isWithinBusinessHours(slot.value)).toBe(true));
  });
});

describe('validateEnquiry', () => {
  const knownCourseIds = enquiryOptions.map((option) => option.id);
  const valid: EnquiryFormValues = {
    fullName: 'Lakshmi Devi',
    mobile: '98765 43210',
    courseId: 'manual',
    transmission: '',
    preferredTime: '07:00',
    pickupLocation: 'Greamspet',
    message: '',
  };

  it('passes a complete enquiry', () => {
    expect(validateEnquiry(valid, { knownCourseIds })).toEqual({});
  });

  it('flags the three required fields', () => {
    const errors = validateEnquiry({ ...valid, fullName: '', mobile: '', courseId: '' }, { knownCourseIds });
    expect(Object.keys(errors).sort()).toEqual(['courseId', 'fullName', 'mobile']);
  });

  it('rejects unknown courses, out-of-hours times and over-long text', () => {
    const errors = validateEnquiry(
      {
        ...valid,
        courseId: 'helicopter',
        preferredTime: '21:00',
        pickupLocation: 'x'.repeat(LIMITS.pickupMax + 1),
        message: 'x'.repeat(LIMITS.messageMax + 1),
      },
      { knownCourseIds },
    );
    expect(errors.courseId).toBeTruthy();
    expect(errors.preferredTime).toBeTruthy();
    expect(errors.pickupLocation).toBeTruthy();
    expect(errors.message).toBeTruthy();
  });
});
