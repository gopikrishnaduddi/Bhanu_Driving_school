import { describe, expect, it } from 'vitest';
import { buildEnquiryMessage, primaryWhatsappUrl, whatsappUrl } from '../../src/utils/whatsapp';

const base = {
  fullName: 'Lakshmi Devi',
  mobile: '+91 98765 43210',
  courseOrService: 'Manual Car Training',
};

describe('buildEnquiryMessage', () => {
  it('builds the message in the agreed order', () => {
    const message = buildEnquiryMessage({
      ...base,
      transmission: 'Manual',
      preferredTime: '7:00 AM – 8:00 AM',
      pickupLocation: 'Greamspet',
      message: 'Weekend mornings preferred',
    });
    expect(message.split('\n')).toEqual([
      'Hello Sri Bhanu Motor Driving School,',
      '',
      'I would like to enquire about your services.',
      '',
      'Name: Lakshmi Devi',
      'Mobile Number: +91 98765 43210',
      'Course/Service: Manual Car Training',
      'Transmission: Manual',
      'Preferred Time: 7:00 AM – 8:00 AM',
      'Pickup Location: Greamspet',
      'Message: Weekend mornings preferred',
      '',
      'Please provide more information about availability and fees.',
      '',
      'Thank you.',
    ]);
  });

  it('leaves out optional lines that were not filled in', () => {
    const message = buildEnquiryMessage({ ...base, pickupLocation: '   ', message: '' });
    expect(message).not.toContain('Transmission:');
    expect(message).not.toContain('Preferred Time:');
    expect(message).not.toContain('Pickup Location:');
    expect(message).not.toContain('Message:');
  });

  it('tidies extra spaces and blank lines', () => {
    const message = buildEnquiryMessage({ ...base, fullName: '  Ravi    Kumar ', message: 'Line one\n\n\n\nLine two' });
    expect(message).toContain('Name: Ravi Kumar');
    expect(message).toContain('Message: Line one\n\nLine two');
  });
});

describe('whatsappUrl', () => {
  it('opens the primary WhatsApp number', () => {
    expect(primaryWhatsappUrl()).toBe('https://wa.me/918522810549');
  });

  it('URL-encodes the whole message so nothing breaks the link', () => {
    const tricky = 'Fees & timings? #batch 2 = 50% off\nనమస్కారం 🚗';
    const url = whatsappUrl('918522810549', tricky);
    expect(url.startsWith('https://wa.me/918522810549?text=')).toBe(true);
    const encoded = url.split('?text=')[1];
    expect(encoded).not.toMatch(/[ &#?\n=]/);
    expect(decodeURIComponent(encoded)).toBe(tricky);
    expect(new URL(url).searchParams.get('text')).toBe(tricky);
  });

  it('round-trips a full enquiry', () => {
    const message = buildEnquiryMessage({ ...base, pickupLocation: 'Near #3-803 & temple' });
    const url = primaryWhatsappUrl(message);
    expect(new URL(url).searchParams.get('text')).toBe(message);
  });
});
