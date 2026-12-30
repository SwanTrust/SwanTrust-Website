export type UpiDeviceType = 'android' | 'ios' | 'desktop';

export interface UpiNavigatorLike {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
}

export interface IosUpiAppOption {
  id: 'gpay' | 'phonepe' | 'paytm' | 'bhim';
  label: string;
  url: string;
}

export const UPI_ID_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

export function detectUpiDevice(nav?: UpiNavigatorLike | null): UpiDeviceType {
  const target: UpiNavigatorLike | undefined =
    nav === undefined ? (typeof navigator !== 'undefined' ? navigator : undefined) : (nav ?? undefined);

  if (!target) {
    return 'desktop';
  }

  const ua = target.userAgent ?? '';
  if (/android/i.test(ua)) {
    return 'android';
  }

  if (/iphone|ipad|ipod/i.test(ua)) {
    return 'ios';
  }

  const touchPoints = typeof target.maxTouchPoints === 'number' ? target.maxTouchPoints : 0;
  if (/macintosh/i.test(ua) && touchPoints > 1) {
    return 'ios';
  }

  return 'desktop';
}

export function isValidUpiId(upiId: string): boolean {
  return UPI_ID_REGEX.test(upiId.trim());
}

export function isValidUpiPaymentLink(link: string): boolean {
  return link.trim().startsWith('upi://pay?');
}

export function buildUpiPaymentLinkFromId(upiId: string, payeeName: string): string {
  const encodedPa = encodeURIComponent(upiId.trim());
  const encodedPn = encodeURIComponent(payeeName.trim());
  return `upi://pay?pa=${encodedPa}&pn=${encodedPn}&cu=INR`;
}

export function extractUpiQueryString(upiPaymentLink: string): string {
  const trimmed = upiPaymentLink.trim();
  const qIndex = trimmed.indexOf('?');
  if (qIndex === -1) {
    return '';
  }
  return trimmed.slice(qIndex);
}

export function buildIosUpiAppLinks(upiPaymentLink: string): IosUpiAppOption[] {
  const query = extractUpiQueryString(upiPaymentLink);
  return [
    { id: 'gpay', label: 'Google Pay', url: `gpay://upi/pay${query}` },
    { id: 'phonepe', label: 'PhonePe', url: `phonepe://pay${query}` },
    { id: 'paytm', label: 'Paytm', url: `paytmmp://pay${query}` },
    { id: 'bhim', label: 'BHIM', url: `bhim://upi/pay${query}` },
  ];
}
