import fs from 'node:fs';
import path from 'node:path';

const TARGET_DIRS = ['src', 'docs'];
const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.css',
  '.scss',
  '.html',
  '.md',
  '.txt',
  '.json',
  '.svg',
]);

// Matches Extended_Pictographic characters (emojis) and variation selectors / keycap combining marks.
// Avoids matching standard punctuation, Latin text, or mathematical symbols.
const EMOJI_REGEX = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{20E3}]/gu;

function collectFiles(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return [];
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext)) {
        files.push(fullPath);
      }
    }
  }
  return files;
}

let violations = 0;

for (const dir of TARGET_DIRS) {
  const absDir = path.resolve(process.cwd(), dir);
  const files = collectFiles(absDir);

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);

    lines.forEach((line, index) => {
      const matches = line.match(EMOJI_REGEX);
      if (matches) {
        violations += matches.length;
        const relPath = path.relative(process.cwd(), file);
        console.error(`${relPath}:${index + 1} - Found disallowed emoji: ${matches.join(', ')}`);
      }
    });
  }
}

if (violations > 0) {
  console.error(`\nEmoji check failed with ${violations} violation(s).`);
  process.exit(1);
}

console.log('Emoji check passed: no emojis found in src/ or docs/.');
