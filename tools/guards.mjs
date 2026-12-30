import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { designBans } from '../apps/web/lint/design-bans.mjs';

// ESLint checks the code. This checks the files it doesn't read.
const ROOT = resolve(import.meta.dirname, '..');

const guards = [
  ...Object.values(designBans).map((ban) => ({
    ...ban,
    files: '*.css',
    // A token is where a color is written.
    allowed: /^\s*--color-/,
  })),
  {
    files: 'packages/shared/messages/*.json',
    pattern: /[\u2013\u2014]|\\u201[34]/,
    message: 'Use a period or a comma instead of a long dash.',
  },
];

function findProblems({ files, pattern, allowed, message }) {
  const paths = execFileSync('git', ['ls-files', files], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return paths
    .split('\n')
    .filter(Boolean)
    .flatMap((path) =>
      readFileSync(join(ROOT, path), 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          pattern.test(line) && !allowed?.test(line)
            ? `${path}:${index + 1}  ${message}\n    ${line.trim()}`
            : [],
        ),
    );
}

const problems = guards.flatMap(findProblems);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
