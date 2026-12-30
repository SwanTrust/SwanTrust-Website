import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { applySwanUpiV10Defaults, siteContentSchema } from '../src/content/siteSchemaDef.mjs';

function collectImageStrings(value, out = []) {
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectImageStrings(item, out);
    }
    return out;
  }
  if (value && typeof value === 'object') {
    for (const val of Object.values(value)) {
      collectImageStrings(val, out);
    }
  }
  return out;
}

export function validateSiteContentData(data, rootDir = process.cwd()) {
  const errors = [];
  const migratedData = applySwanUpiV10Defaults(data);
  const parsed = siteContentSchema.safeParse(migratedData);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const loc = issue.path.length > 0 ? issue.path.join('.') : 'root';
      errors.push(`Schema error at ${loc}: ${issue.message}`);
    }
    return { valid: false, errors };
  }

  const publicDir = path.join(rootDir, 'public');
  const allStrings = collectImageStrings(parsed.data);

  for (const raw of allStrings) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('idb:')) {
      errors.push(
        `Unpublished local image reference "${trimmed}" is not allowed in content/site.json.`,
      );
      continue;
    }

    if (trimmed.startsWith('upl:')) {
      const filePart = trimmed.slice(4).replace(/^\/+/, '');
      if (!filePart || filePart.includes('..')) {
        errors.push(`Invalid upl: image reference "${trimmed}".`);
        continue;
      }
      const fullPath = path.join(publicDir, 'uploads', 'full', filePart);
      const thumbPath = path.join(publicDir, 'uploads', 'thumb', filePart);
      if (!fs.existsSync(fullPath)) {
        errors.push(
          `Missing uploaded full image for "${trimmed}": expected ${path.relative(rootDir, fullPath)}`,
        );
      }
      if (!fs.existsSync(thumbPath)) {
        errors.push(
          `Missing uploaded thumbnail image for "${trimmed}": expected ${path.relative(rootDir, thumbPath)}`,
        );
      }
      continue;
    }

    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
      const rel = trimmed.replace(/^\/+/, '');
      if (rel.includes('..')) {
        errors.push(`Invalid upload path "${trimmed}".`);
        continue;
      }
      const target = path.join(publicDir, rel);
      if (!fs.existsSync(target)) {
        errors.push(
          `Missing upload file "${trimmed}": expected ${path.relative(rootDir, target)}`,
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateSiteContentFile(
  rootDir = process.cwd(),
  contentRelPath = path.join('content', 'site.json'),
) {
  const fullPath = path.isAbsolute(contentRelPath)
    ? contentRelPath
    : path.join(rootDir, contentRelPath);
  if (!fs.existsSync(fullPath)) {
    return {
      valid: false,
      errors: [`Missing content file: ${path.relative(rootDir, fullPath)}`],
    };
  }

  let parsedJson;
  try {
    const text = fs.readFileSync(fullPath, 'utf8');
    parsedJson = JSON.parse(text);
  } catch (err) {
    return {
      valid: false,
      errors: [`Invalid JSON in ${path.relative(rootDir, fullPath)}: ${err.message}`],
    };
  }

  return validateSiteContentData(parsedJson, rootDir);
}

const isCli =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCli) {
  const result = validateSiteContentFile(process.cwd());
  if (!result.valid) {
    console.error('Content validation failed:');
    for (const err of result.errors) {
      console.error(`- ${err}`);
    }
    process.exit(1);
  }
  console.log('Content validation passed: content/site.json and upload references are valid.');
}
