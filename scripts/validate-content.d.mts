export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateSiteContentData(data: unknown, rootDir?: string): ValidationResult;
export function validateSiteContentFile(
  rootDir?: string,
  contentRelPath?: string,
): ValidationResult;
