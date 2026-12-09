import type { AddressInfo } from '@/content/schema';

export const ENQUIRY_LIMITS = {
  nameMin: 2,
  nameMax: 60,
  queryMin: 10,
  queryMax: 600,
} as const;

export interface EnquiryInput {
  name: string;
  mobile: string;
  query: string;
}

export interface EnquiryValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    mobile?: string;
    query?: string;
  };
  normalized: {
    name: string;
    mobile10: string;
    query: string;
  };
}

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Normalises an Indian mobile number (accepting spaces, hyphens, parentheses,
 * optional leading 0, +91, or 91) to a 10-digit string starting with 6-9.
 * Returns null when invalid.
 */
export function normalizeIndianMobile(rawPhone: string): string | null {
  const trimmed = rawPhone.trim();
  if (trimmed.length === 0) {
    return null;
  }

  // Reject characters outside digits, spaces, hyphens, parentheses, and an optional leading +.
  if (!/^\+?[\d\s()-]+$/.test(trimmed)) {
    return null;
  }

  const digits = trimmed.replace(/\D/g, '');
  let candidate = digits;

  if (digits.length === 12 && digits.startsWith('91')) {
    candidate = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    candidate = digits.slice(1);
  }

  if (!INDIAN_MOBILE_REGEX.test(candidate)) {
    return null;
  }

  return candidate;
}

/**
 * Normalises a trust WhatsApp recipient number to digits with country code and no "+" sign.
 */
export function normalizeWhatsAppRecipient(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function hasValidWhatsAppRecipient(rawPhone: string): boolean {
  const digits = normalizeWhatsAppRecipient(rawPhone);
  return digits.length >= 10 && digits.length <= 15;
}

export function buildEnquiryMessage(input: {
  name: string;
  mobile10: string;
  query: string;
}): string {
  const cleanName = input.name.trim();
  const cleanQuery = input.query.replace(/\r\n/g, '\n').trim();
  return [
    'Hello SWAN Trust,',
    `Name: ${cleanName}`,
    `Mobile: ${input.mobile10}`,
    `Query: ${cleanQuery}`,
  ].join('\n');
}

export function buildWhatsAppUrl(rawRecipient: string, message?: string): string {
  const recipient = normalizeWhatsAppRecipient(rawRecipient);
  const baseUrl = `https://wa.me/${recipient}`;
  if (!message || message.trim().length === 0) {
    return baseUrl;
  }
  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

export function validateEnquiryForm(input: EnquiryInput): EnquiryValidationResult {
  const errors: EnquiryValidationResult['errors'] = {};
  const cleanName = input.name.trim();
  const cleanQuery = input.query.replace(/\r\n/g, '\n').trim();
  const mobile10 = normalizeIndianMobile(input.mobile);

  if (cleanName.length < ENQUIRY_LIMITS.nameMin || cleanName.length > ENQUIRY_LIMITS.nameMax) {
    errors.name = `Please enter your name (${String(ENQUIRY_LIMITS.nameMin)} to ${String(ENQUIRY_LIMITS.nameMax)} characters).`;
  }

  if (!mobile10) {
    errors.mobile = 'Please enter a valid 10-digit Indian mobile number starting with 6 to 9.';
  }

  if (cleanQuery.length < ENQUIRY_LIMITS.queryMin || cleanQuery.length > ENQUIRY_LIMITS.queryMax) {
    errors.query = `Please enter your query (${String(ENQUIRY_LIMITS.queryMin)} to ${String(ENQUIRY_LIMITS.queryMax)} characters).`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      name: cleanName,
      mobile10: mobile10 ?? '',
      query: cleanQuery,
    },
  };
}

export function buildTelUrl(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `tel:+91${digits}`;
  }
  return `tel:+${digits}`;
}

export function formatPhoneDisplay(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    const local = digits.slice(2);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return rawPhone;
}

export function buildGoogleMapsUrl(address: AddressInfo): string {
  const query = [address.line1, address.city, address.postalCode, address.state, address.country]
    .filter((part) => part.trim().length > 0)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
