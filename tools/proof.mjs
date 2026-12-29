import { execFileSync, spawnSync } from 'node:child_process';
import console from 'node:console';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';

const ROOT = resolve(import.meta.dirname, '..');
const E2E = join(ROOT, 'e2e');

function git(...args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function findChangedFlows(base) {
  // Only exact renames are left out: a flow that moved proves nothing new.
  const files = git(
    'diff',
    '--name-only',
    '--find-renames=100%',
    '--diff-filter=AM',
    base,
    'HEAD',
    '--',
    'e2e/**/*.test.ts',
  );
  return files.split('\n').filter(Boolean);
}

function collectTests(suite) {
  return [
    ...(suite.specs ?? []),
    ...(suite.suites ?? []).flatMap(collectTests),
  ];
}

function runFlows(flows, appDir, reportFile) {
  const env = {
    ...process.env,
    E2E_APP_DIR: appDir,
    PLAYWRIGHT_JSON_OUTPUT_FILE: reportFile,
  };
  execFileSync('node', ['prepare.ts'], { cwd: E2E, env, stdio: 'inherit' });

  rmSync(reportFile, { force: true });
  spawnSync(
    'npx',
    [
      'playwright',
      'test',
      '--reporter=list,json',
      ...flows.map((flow) => relative('e2e', flow)),
    ],
    { cwd: E2E, env, stdio: 'inherit' },
  );

  const report = JSON.parse(readFileSync(reportFile, 'utf8'));
  // Not a flow that failed: the app didn't start, or a file didn't load.
  if (report.errors.length > 0) stop('The flows could not run. See above.');

  const tests = collectTests(report);
  if (tests.length === 0) stop('Playwright found no test in the flows.');
  return tests;
}

function list(tests) {
  return tests.map(({ file, title }) => `  ${file}: ${title}`).join('\n');
}

if (git('status', '--porcelain')) {
  stop('Commit your changes first: the proof compares two commits.');
}

const base = git('merge-base', process.argv[2] ?? 'origin/main', 'HEAD');
const flows = findChangedFlows(base);
if (flows.length === 0) {
  stop(`No flow was added or changed since ${base.slice(0, 7)}.`);
}

const temporary = mkdtempSync(join(tmpdir(), 'retrovia-proof-'));
const baseDir = join(temporary, 'base');
const reportFile = join(temporary, 'report.json');
process.on('exit', () => {
  spawnSync('git', ['worktree', 'remove', '--force', baseDir], { cwd: ROOT });
  rmSync(temporary, { recursive: true, force: true });
});

console.log(`\nOn the old code (${base.slice(0, 7)}), the flows must fail.\n`);
git('worktree', 'add', '--detach', baseDir, base);
execFileSync('npm', ['ci'], { cwd: baseDir, stdio: 'inherit' });
const passedBefore = runFlows(flows, baseDir, reportFile).filter(
  ({ ok }) => ok,
);
if (passedBefore.length > 0) {
  stop(
    `Not proven. These also pass on the old code:\n${list(passedBefore)}\nKeep one flow per file, so a new flow is not mixed with an old one.`,
  );
}

console.log('\nOn this branch, the same flows must pass.\n');
const failedAfter = runFlows(flows, ROOT, reportFile).filter(({ ok }) => !ok);
if (failedAfter.length > 0) {
  stop(`Not proven. These fail on this branch:\n${list(failedAfter)}`);
}

console.log(
  `\nProven: ${flows.length} flow file(s) fail on ${base.slice(0, 7)} and pass on this branch.`,
);
