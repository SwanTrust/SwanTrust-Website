import { describe, expect, it } from 'vitest';
import {
  buildEnquiryMessage,
  buildGoogleMapsUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  formatPhoneDisplay,
  normalizeIndianMobile,
  normalizeWhatsAppRecipient,
  validateEnquiryForm,
} from './whatsapp';

describe('normalizeIndianMobile', () => {
  it('accepts valid 10-digit Indian mobile numbers starting with 6 to 9', () => {
    expect(normalizeIndianMobile('6123456789')).toBe('6123456789');
    expect(normalizeIndianMobile('7995979999')).toBe('7995979999');
    expect(normalizeIndianMobile('8309841129')).toBe('8309841129');
    expect(normalizeIndianMobile('9876543210')).toBe('9876543210');
  });

  it('normalises spaces, hyphens, parentheses, leading 0, +91, and 91 prefixes', () => {
    expect(normalizeIndianMobile('83098 41129')).toBe('8309841129');
    expect(normalizeIndianMobile('830-984-1129')).toBe('8309841129');
    expect(normalizeIndianMobile('08309841129')).toBe('8309841129');
    expect(normalizeIndianMobile('91 83098 41129')).toBe('8309841129');
    expect(normalizeIndianMobile('+91 83098-41129')).toBe('8309841129');
    expect(normalizeIndianMobile('+91 (83098) 41129')).toBe('8309841129');
  });

  it('rejects invalid numbers, non-Indian prefixes, wrong lengths, and letters', () => {
    expect(normalizeIndianMobile('')).toBeNull();
    expect(normalizeIndianMobile('   ')).toBeNull();
    expect(normalizeIndianMobile('5123456789')).toBeNull();
    expect(normalizeIndianMobile('1234567890')).toBeNull();
    expect(normalizeIndianMobile('830984112')).toBeNull();
    expect(normalizeIndianMobile('83098411299')).toBeNull();
    expect(normalizeIndianMobile('915123456789')).toBeNull();
    expect(normalizeIndianMobile('+44 7911123456')).toBeNull();
    expect(normalizeIndianMobile('83098abc29')).toBeNull();
  });
});

describe('normalizeWhatsAppRecipient', () => {
  it('stores Indian numbers with 91 country code and no plus sign', () => {
    expect(normalizeWhatsAppRecipient('8309841129')).toBe('918309841129');
    expect(normalizeWhatsAppRecipient('918309841129')).toBe('918309841129');
    expect(normalizeWhatsAppRecipient('+91 83098-41129')).toBe('918309841129');
    expect(normalizeWhatsAppRecipient('08309841129')).toBe('918309841129');
  });
});

describe('buildEnquiryMessage and buildWhatsAppUrl', () => {
  it('formats the enquiry message in the exact 4-line template', () => {
    const msg = buildEnquiryMessage({
      name: '  Ravi Kumar  ',
      mobile10: '9876543210',
      query: '  We would like to host a medical camp.\r\nDates: July 2026 & August.  ',
    });

    expect(msg).toBe(
      'Hello SWAN Trust,\nName: Ravi Kumar\nMobile: 9876543210\nQuery: We would like to host a medical camp.\nDates: July 2026 & August.',
    );
  });

  it('encodes line breaks and special characters safely in the WhatsApp URL', () => {
    const msg = buildEnquiryMessage({
      name: 'Anita & Rao',
      mobile10: '8309841129',
      query: 'Can we volunteer? Time: 9:00 AM + 4:00 PM\nLocation: Patamata?',
    });
    const url = buildWhatsAppUrl('918309841129', msg);

    expect(url.startsWith('https://wa.me/918309841129?text=')).toBe(true);
    expect(url).toContain('%0A');
    expect(url).toContain('%26');
    expect(url).toContain('%3F');
    expect(url).toContain('%2B');
    const decoded = decodeURIComponent(url.split('?text=')[1] ?? '');
    expect(decoded).toBe(msg);
  });

  it('returns base wa.me link when message is omitted or whitespace', () => {
    expect(buildWhatsAppUrl('918309841129')).toBe('https://wa.me/918309841129');
    expect(buildWhatsAppUrl('918309841129', '   ')).toBe('https://wa.me/918309841129');
  });
});

describe('validateEnquiryForm', () => {
  it('accepts valid boundaries and normalises fields', () => {
    const result = validateEnquiryForm({
      name: 'Ab',
      mobile: '+91 98765-43210',
      query: '1234567890',
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.normalized).toEqual({
      name: 'Ab',
      mobile10: '9876543210',
      query: '1234567890',
    });
  });

  it('rejects out-of-range lengths and invalid mobiles', () => {
    const tooShort = validateEnquiryForm({
      name: 'A',
      mobile: '12345',
      query: 'Short',
    });
    expect(tooShort.valid).toBe(false);
    expect(tooShort.errors.name).toBeDefined();
    expect(tooShort.errors.mobile).toBeDefined();
    expect(tooShort.errors.query).toBeDefined();

    const tooLong = validateEnquiryForm({
      name: 'A'.repeat(61),
      mobile: '9876543210',
      query: 'Q'.repeat(601),
    });
    expect(tooLong.valid).toBe(false);
    expect(tooLong.errors.name).toBeDefined();
    expect(tooLong.errors.query).toBeDefined();
    expect(tooLong.errors.mobile).toBeUndefined();
  });
});

describe('buildTelUrl, formatPhoneDisplay, and buildGoogleMapsUrl', () => {
  it('formats tel links, phone numbers, and Google Maps search URLs', () => {
    expect(buildTelUrl('7995979999')).toBe('tel:+917995979999');
    expect(formatPhoneDisplay('7995979999')).toBe('79959 79999');
    expect(formatPhoneDisplay('918309841129')).toBe('+91 83098 41129');
    expect(
      buildGoogleMapsUrl({
        line1: 'Patamata Lanka',
        city: 'Vijayawada',
        postalCode: '520010',
        state: 'Andhra Pradesh',
        country: 'India',
      }),
    ).toBe(
      'https://www.google.com/maps/search/?api=1&query=Patamata%20Lanka%2C%20Vijayawada%2C%20520010%2C%20Andhra%20Pradesh%2C%20India',
    );
  });
});
