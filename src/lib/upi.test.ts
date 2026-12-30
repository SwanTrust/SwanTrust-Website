import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import {
  buildIosUpiAppLinks,
  buildUpiPaymentLinkFromId,
  detectUpiDevice,
  isValidUpiId,
  isValidUpiPaymentLink,
} from './upi';

describe('UPI helpers', () => {
  it('detects android, ios (including iPadOS desktop UA), and desktop devices', () => {
    expect(
      detectUpiDevice({
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile',
      }),
    ).toBe('android');

    expect(
      detectUpiDevice({
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile',
      }),
    ).toBe('ios');

    expect(
      detectUpiDevice({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        maxTouchPoints: 5,
      }),
    ).toBe('ios');

    expect(
      detectUpiDevice({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0',
        maxTouchPoints: 0,
      }),
    ).toBe('desktop');
  });

  it('builds iOS app links keeping the exact query string intact', () => {
    const baseLink = DEFAULT_SITE_CONTENT.swanUpi.upiPaymentLink;
    const expectedQuery = baseLink.slice(baseLink.indexOf('?'));
    const links = buildIosUpiAppLinks(baseLink);

    expect(links).toEqual([
      { id: 'gpay', label: 'Google Pay', url: `gpay://upi/pay${expectedQuery}` },
      { id: 'phonepe', label: 'PhonePe', url: `phonepe://pay${expectedQuery}` },
      { id: 'paytm', label: 'Paytm', url: `paytmmp://pay${expectedQuery}` },
      { id: 'bhim', label: 'BHIM', url: `bhim://upi/pay${expectedQuery}` },
    ]);
  });

  it('validates UPI IDs and upi://pay? payment links', () => {
    expect(isValidUpiId('swan1@indianbk')).toBe(true);
    expect(isValidUpiId('trust.health-2026_aid@sbi')).toBe(true);
    expect(isValidUpiId('invalid-upi')).toBe(false);
    expect(isValidUpiId('a@b1')).toBe(false);

    expect(isValidUpiPaymentLink('upi://pay?pa=swan1@indianbk&cu=INR')).toBe(true);
    expect(isValidUpiPaymentLink('https://example.com')).toBe(false);
  });

  it('rebuilds URL-encoded upi://pay link from UPI ID and payee name', () => {
    expect(buildUpiPaymentLinkFromId('swan1@indianbk', 'SWAN Trust India')).toBe(
      'upi://pay?pa=swan1%40indianbk&pn=SWAN%20Trust%20India&cu=INR',
    );
  });
});
