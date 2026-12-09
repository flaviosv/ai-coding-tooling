#!/usr/bin/env node
// Validates the markdown links in this harness's instruction and skill files.
//
// Links inside skill files must still resolve once installed. A relative link is written
// against the file's location in this repo, but skills/, extended/ overlays and
// AGENTS.global.md are symlinked into ~/.claude at install time — which can shift a file's
// *effective* directory depth (e.g. extended/<skill>/SKILL.md installs as
// ~/.claude/skills/<skill>/SKILL.extended.md, one directory shallower than
// extended/<skill>/ is in the repo). This pass resolves each relative .md link against the
// file's *installed* directory instead of its repo directory, mirroring how an agent
// actually reads it after `fs-harness setup`.
//
// Also validates that the project AGENTS.md links resolve, and that no skill/extended
// file links this harness's own root config files (AGENTS.md, AGENTS.global.md) by name —
// a skill must not hardcode a dependency on them (prose about a *target* project's
// instruction file is unaffected; only an actual markdown link to one of these two files
// counts).
//
// Exit 0 on a clean report, 1 if any check fails.
//
// STATE.md files are exempt from every pass: they're an append-only decision log
// where a past entry legitimately names a file that has since moved — not a live
// reference.
//
// Usage: node scripts/bin/misc/check-references.mjs

import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT, CONFIG_PATH,
  lexists, isDir, skillDest, overlayReferencesDestName, loadJson,
} from '../fs-harness.mjs';

// A real markdown link whose target is a .md file, e.g. [text](../../docs/cli.md) or
// [text](path.md#anchor). Anchors are captured separately so they don't leak into the path.
const MD_LINK_RE = /\[[^\]]*\]\(([^)\s#]+\.md)(?:#[^)]*)?\)/g;

const isStateFile = (relPath) => relPath.endsWith('/STATE.md') || relPath === 'STATE.md';
const isRelativeLink = (p) => !/^([a-z]+:)?\/\//i.test(p) && !p.startsWith('~/') && !p.startsWith('/');

// node_modules (and similar dependency-install dirs, e.g. mermaid-studio's .deps/) hold
// bundled third-party runtime dependencies, not skill content — never symlinked from
// this repo, so they can't have the installed-location bug this file checks for, and
// their own READMEs' broken links are an upstream concern, not ours.
const SKIP_DIRS = new Set(['node_modules']);

function walkMarkdown(dir) {
  const out = [];
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(p));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(p);
  }
  return out;
}

const fails = [];
const fail = (msg) => fails.push(msg);
const passes = [];
const pass = (msg) => passes.push(msg);

const skillFiles = [
  ...walkMarkdown(path.join(ROOT, 'skills')),
  ...walkMarkdown(path.join(ROOT, 'extended')),
].filter((f) => !isStateFile(path.relative(ROOT, f)));

const claudeGlobalFile = path.join(ROOT, 'AGENTS.global.md');

// 1. AGENTS.md (project-root) is never installed/symlinked anywhere — the agent loads
// it directly from whatever repo it's sitting in. Its own relative .md links still need
// to resolve, but plainly against this repo, never through ~/.claude (see #2 below).
const claudeProjectFile = path.join(ROOT, 'AGENTS.md');
if (lexists(claudeProjectFile)) {
  const text = fs.readFileSync(claudeProjectFile, 'utf8');
  let checked = 0;
  for (const m of text.matchAll(MD_LINK_RE)) {
    const linkPath = m[1];
    if (!isRelativeLink(linkPath)) continue;
    checked++;
    const resolved = path.resolve(path.dirname(claudeProjectFile), linkPath);
    if (!fs.existsSync(resolved)) fail(`AGENTS.md: links ${linkPath}, which does not exist`);
  }
  pass(`${checked} AGENTS.md project-relative link(s) checked`);
}

// 2. Installed-location resolution (see file header). Build the same repo-dir ->
// installed-dir map fs-harness.mjs's own install/override logic uses, then resolve
// every relative .md link in the mapped files against their *installed* directory.
//
// Known limitation: this is a plain regex scan, so a fenced code block that merely
// shows example link syntax could produce a false positive — none observed in this
// repo today, but worth knowing if a future skill embeds one.
function buildInstalledMappings() {
  const { skills } = loadJson('config/skills.json');
  const dirMirrors = [];
  const singleFiles = [{ repoFile: claudeGlobalFile, installedFile: CONFIG_PATH }];
  const skipped = [];

  for (const skill of skills) {
    if (skill.installScope === 'none') continue;
    const dest = skillDest(skill);
    if (!lexists(dest)) { skipped.push(skill.name); continue; } // not installed on this machine yet

    // Vendor skills are read-only upstream content, so their own links are not checked.
    if (skill.source === 'local') {
      dirMirrors.push({ repoDir: path.join(ROOT, 'skills', skill.name), installedDir: dest });
    }

    if (skill.extended) {
      const extSkillFile = path.join(ROOT, 'extended', skill.name, 'SKILL.md');
      if (lexists(extSkillFile)) {
        singleFiles.push({ repoFile: extSkillFile, installedFile: path.join(dest, 'SKILL.extended.md') });
      }
      const extRefDir = path.join(ROOT, 'extended', skill.name, 'references');
      if (isDir(extRefDir)) {
        dirMirrors.push({ repoDir: extRefDir, installedDir: path.join(dest, overlayReferencesDestName(dest)) });
      }
    }
  }
  return { dirMirrors, singleFiles, skipped };
}

function toInstalledPath(absFile, { dirMirrors, singleFiles }) {
  for (const sf of singleFiles) if (sf.repoFile === absFile) return sf.installedFile;
  let best = null;
  for (const dm of dirMirrors) {
    const rel = path.relative(dm.repoDir, absFile);
    if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) continue;
    if (!best || dm.repoDir.length > best.repoDir.length) best = { ...dm, rel };
  }
  return best ? path.join(best.installedDir, best.rel) : null;
}

const mappings = buildInstalledMappings();
const filesToScan = new Set();
for (const sf of mappings.singleFiles) filesToScan.add(sf.repoFile);
for (const dm of mappings.dirMirrors) for (const f of walkMarkdown(dm.repoDir)) filesToScan.add(f);

let installedLinksChecked = 0;
let installedFilesChecked = 0;
for (const file of filesToScan) {
  const rel = path.relative(ROOT, file);
  if (isStateFile(rel)) continue;

  const installedFile = toInstalledPath(file, mappings);
  if (!installedFile) continue;

  const text = fs.readFileSync(file, 'utf8');
  let fileHadLink = false;
  for (const m of text.matchAll(MD_LINK_RE)) {
    const linkPath = m[1];
    if (!isRelativeLink(linkPath)) continue;
    fileHadLink = true;
    installedLinksChecked++;
    const resolved = path.resolve(path.dirname(installedFile), linkPath);
    if (!fs.existsSync(resolved)) {
      fail(`${rel}: links ${linkPath}, which resolves to ${resolved} once installed under ~/.claude — but that path does not exist there`);
    }
  }
  if (fileHadLink) installedFilesChecked++;
}
const skippedNote = mappings.skipped.length
  ? ` (skipped ${mappings.skipped.length} not-yet-installed skill(s): ${mappings.skipped.join(', ')})`
  : '';
pass(`${installedLinksChecked} installed-location link(s) checked across ${installedFilesChecked} file(s)${skippedNote}`);

// 3. skills/ and extended/ must never *link* to this harness's own root config files
// (AGENTS.md, AGENTS.global.md) — a skill assuming those exact filenames is a hardcoded
// outside dependency.
const OUTSIDE_ROOT_CONFIG_NAMES = new Set(['AGENTS.md', 'AGENTS.global.md']);
const claudeMentionFiles = skillFiles;

let outsideConfigLinksChecked = 0;
for (const file of claudeMentionFiles) {
  const rel = path.relative(ROOT, file);
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(MD_LINK_RE)) {
    const base = path.basename(m[1]);
    if (!OUTSIDE_ROOT_CONFIG_NAMES.has(base)) continue;
    outsideConfigLinksChecked++;
    fail(`${rel}: links ${m[1]} — a skill must not depend on this harness's root ${base} by name`);
  }
}
pass(`${claudeMentionFiles.length} skill file(s) checked for outside links to AGENTS.md/AGENTS.global.md (${outsideConfigLinksChecked} found)`);

for (const p of passes) console.log(`OK    ${p}`);
for (const f of fails) console.error(`FAIL  ${f}`);

if (fails.length) {
  console.error(`\nFAIL — ${fails.length} reference issue(s) found.`);
  process.exit(1);
}
console.log('\nOK — all links resolve and no skill links the root config files.');
