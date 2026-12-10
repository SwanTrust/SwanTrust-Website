export function isValidPhoneNumber(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return (
    digits.length >= 10 &&
    digits.length <= 13 &&
    !/^0+$/.test(digits) &&
    !/^910+$/.test(digits)
  );
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

export function isNonEmptyText(value: string, minLength = 1): boolean {
  return value.trim().length >= minLength;
}

export function isValidEmailOrEmpty(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return true;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}
