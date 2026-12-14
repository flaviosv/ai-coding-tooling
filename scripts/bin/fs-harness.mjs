#!/usr/bin/env node
// fs-harness — skill manager for Claude Code. config/skills.json is the
// authoritative source map (sources: local, tech-leads-club, matt-pocock).
// Vendor calls go through execFileSync with an argument array, never a shell
// string, so skill names cannot inject commands.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// Paths & config
// ---------------------------------------------------------------------------

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.dirname(path.dirname(SCRIPT_DIR)); // repo root (scripts/bin/ is two levels down)

// Project-local skill installs (scope: local-only, or `add --local`) land under
// this repo's own .claude/skills/ — tracked directly in the repo, no linking.
export const PROJECT_LOCAL_DIR = '.claude';

// Claude Code's global paths (hardcoded — this tool manages Claude Code only).
export const CONFIG_PATH = expandHome('~/.claude/CLAUDE.md');
export const SKILLS_DIR = expandHome('~/.claude/skills');
const STATUSLINE_PATH = expandHome('~/.claude/statusline-command.sh');
const SETTINGS_PATH = expandHome('~/.claude/settings.json');
const NPX_AGENT_ID = 'claude-code';

const SKILL_NAME_RE = /^[a-z0-9][a-z0-9-]*$/;

const VENDORS_PATH = path.join(ROOT, 'config', 'vendors.json');
const DEFAULT_VENDORS = { vendors: ['.claude'] };
const DEFAULT_INSTRUCTIONS_FILE = 'CLAUDE.md';
const INSTRUCTIONS_FILE_RE = /^[A-Za-z0-9._-]+\.md$/;

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------

const c = {
  reset: '\x1b[0m', dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m',
  yellow: '\x1b[33m', cyan: '\x1b[36m', bold: '\x1b[1m',
};
const log = (m) => console.log(m);
const info = (m) => console.log(`${c.cyan}•${c.reset} ${m}`);
const ok = (m) => console.log(`${c.green}✓${c.reset} ${m}`);
const skip = (m) => console.log(`${c.dim}– ${m}${c.reset}`);
const warn = (m) => console.warn(`${c.yellow}!${c.reset} ${m}`);
const fail = (m) => console.error(`${c.red}✗ ${m}${c.reset}`);

class UserError extends Error {}

function expandHome(p) {
  if (p === '~') return os.homedir();
  if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2));
  return p;
}

// Existence check that does NOT follow symlinks (so broken symlinks count).
export function lexists(p) {
  try { fs.lstatSync(p); return true; } catch { return false; }
}
export function isSymlink(p) {
  try { return fs.lstatSync(p).isSymbolicLink(); }
  catch { return false; }
}
export function isDir(p) {
  try { return fs.statSync(p).isDirectory(); } catch { return false; }
}

// Returns the correct install path for a skill: project-local (.claude/skills/) for
// local-only scope, global SKILLS_DIR otherwise.
export function skillDest(skill) {
  if (skill.scope === 'local-only') return path.join(ROOT, PROJECT_LOCAL_DIR, 'skills', skill.name);
  return path.join(SKILLS_DIR, skill.name);
}

export function loadJson(rel) {
  const p = path.join(ROOT, rel);
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    throw new UserError(`Could not read ${rel}: ${e.message}`);
  }
}

function validateSkillName(name) {
  if (!SKILL_NAME_RE.test(name)) {
    throw new UserError(`Invalid skill name "${name}" (allowed: lowercase letters, digits, hyphens).`);
  }
  return name;
}

// ---------------------------------------------------------------------------
// Filesystem actions (dry-run aware)
// ---------------------------------------------------------------------------

let DRY = false;

function ensureDir(p) {
  if (isDir(p)) return;
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} mkdir -p ${p}`); return; }
  fs.mkdirSync(p, { recursive: true });
}

// Create a symlink, never clobbering anything that already exists.
// Returns 'linked' | 'present' | 'dry'.
function linkSafe(target, dest) {
  if (lexists(dest)) { skip(`${dest} already exists`); return 'present'; }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} ln -s ${target} ${dest}`); return 'dry'; }
  fs.symlinkSync(target, dest);
  ok(`linked ${dest} -> ${target}`);
  return 'linked';
}

// Force-create an overlay symlink: removes an existing symlink first, but never
// deletes a real file/dir.
function relinkOverlay(target, dest) {
  if (lexists(dest)) {
    if (!isSymlink(dest)) { warn(`${dest} is a real file/dir — leaving it untouched`); return 'blocked'; }
    if (!DRY) fs.unlinkSync(dest);
  }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} ln -sf ${target} ${dest}`); return 'dry'; }
  fs.symlinkSync(target, dest);
  return 'linked';
}

function unlinkIfSymlink(dest) {
  if (!lexists(dest)) { skip(`${dest} not present`); return; }
  if (!isSymlink(dest)) { skip(`${dest} is not a symlink`); return; }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm ${dest}`); return; }
  fs.unlinkSync(dest);
  ok(`removed ${dest}`);
}

// Third-party skills (and, per entry, local ones) are installed once under ~/.claude/skills and symlinked into every
// other vendor folder listed in config/vendors.json (machine-specific, gitignored), and
// AGENTS.global.md is symlinked there as that folder's instruction file. An entry is a
// folder name under the home directory, or an absolute / ~/ path — or
// {"path": <that>, "instructions": "<file>.md"} when the agent reads another file name.
// "localSkills": true links this repo's own skills into that folder too.
// "preamble": "<file>" links a generated file instead: that file followed by AGENTS.global.md.
function loadVendors() {
  if (!lexists(VENDORS_PATH)) return [];
  let data;
  try { data = JSON.parse(fs.readFileSync(VENDORS_PATH, 'utf8')); }
  catch (e) { throw new UserError(`Could not read config/vendors.json: ${e.message}`); }
  const bad = () => new UserError('config/vendors.json must be {"vendors": ["<folder>" | {"path": "<folder>", "instructions": "<file>.md", "localSkills": true, "preamble": "<file>"}, ...]}.');
  if (!Array.isArray(data.vendors)) throw bad();
  const primary = path.dirname(SKILLS_DIR);
  const seen = new Set();
  const vendors = [];
  for (const entry of data.vendors) {
    const spec = typeof entry === 'string' ? { path: entry } : entry;
    if (!spec || typeof spec.path !== 'string' || !spec.path.trim()) throw bad();
    const instructions = spec.instructions ?? DEFAULT_INSTRUCTIONS_FILE;
    if (typeof instructions !== 'string' || !INSTRUCTIONS_FILE_RE.test(instructions)) throw bad();
    const localSkills = spec.localSkills ?? false;
    if (typeof localSkills !== 'boolean') throw bad();
    const { preamble } = spec;
    if (preamble !== undefined && typeof preamble !== 'string') throw bad();
    if (preamble !== undefined && !lexists(path.resolve(ROOT, preamble))) throw new UserError(`config/vendors.json: preamble ${preamble} not found.`);
    const p = expandHome(spec.path.trim());
    const root = path.isAbsolute(p) ? p : path.join(os.homedir(), p);
    if (root === primary || seen.has(root)) continue;
    seen.add(root);
    vendors.push({ root, instructions, localSkills, preamble });
  }
  return vendors;
}

function ensureVendorsFile() {
  if (lexists(VENDORS_PATH)) { skip('config/vendors.json already exists'); return; }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} create config/vendors.json`); return; }
  fs.writeFileSync(VENDORS_PATH, JSON.stringify(DEFAULT_VENDORS, null, 2) + '\n');
  ok('created config/vendors.json');
}

function isLinkedInto(skill, { localSkills }) {
  const thirdParty = skill.source === 'tech-leads-club' || skill.source === 'matt-pocock';
  return (thirdParty || (localSkills && skill.source === 'local'))
    && (skill.installScope || 'global') === 'global';
}

function pointsTo(dest, target) {
  return isSymlink(dest) && path.resolve(path.dirname(dest), fs.readlinkSync(dest)) === target;
}

function linkVendors(skills) {
  const vendors = loadVendors();
  if (!vendors.length) { skip('no extra vendors in config/vendors.json'); return; }
  for (const vendor of vendors) {
    const { root } = vendor;
    if (!isDir(root)) { warn(`${root} does not exist — skipping`); continue; }
    const dir = path.join(root, 'skills');
    ensureDir(dir);
    let linked = 0;
    let present = 0;
    for (const skill of skills.filter((s) => isLinkedInto(s, vendor))) {
      const target = skillDest(skill);
      const dest = path.join(dir, skill.name);
      if (!lexists(target)) { warn(`${skill.name}: not installed, nothing to link into ${dir}`); continue; }
      if (pointsTo(dest, target)) { present++; continue; }
      if (relinkOverlay(target, dest) !== 'blocked') linked++;
    }
    ok(`${dir}: ${linked} linked, ${present} already linked`);
  }
}

function instructionsSource({ root, instructions, preamble }) {
  if (preamble === undefined) return path.join(ROOT, 'AGENTS.global.md');
  return path.join(ROOT, '.generated', path.basename(root).replace(/^\./, ''), instructions);
}

function combinedInstructions({ preamble }) {
  return [preamble, 'AGENTS.global.md']
    .map((file) => fs.readFileSync(path.resolve(ROOT, file), 'utf8').trim())
    .join('\n\n') + '\n';
}

function isCombinedStale(vendor) {
  if (vendor.preamble === undefined) return false;
  const file = instructionsSource(vendor);
  return !lexists(file) || fs.readFileSync(file, 'utf8') !== combinedInstructions(vendor);
}

function writeCombined(vendor) {
  if (!isCombinedStale(vendor)) return;
  const file = instructionsSource(vendor);
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} write ${file}`); return; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, combinedInstructions(vendor));
  ok(`generated ${file}`);
}

function linkInstructions() {
  for (const vendor of loadVendors()) {
    const { root, instructions } = vendor;
    if (!isDir(root)) continue;
    writeCombined(vendor);
    const source = instructionsSource(vendor);
    const dest = path.join(root, instructions);
    if (pointsTo(dest, source)) continue;
    if (relinkOverlay(source, dest) !== 'blocked') ok(`linked ${dest}`);
  }
}

function unlinkInstructions() {
  for (const vendor of loadVendors()) {
    const dest = path.join(vendor.root, vendor.instructions);
    if (!pointsTo(dest, instructionsSource(vendor))) continue;
    if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm ${dest}`); continue; }
    fs.unlinkSync(dest);
    ok(`removed ${dest}`);
  }
}

function unlinkVendors(skill) {
  const target = skillDest(skill);
  for (const { root } of loadVendors().filter((v) => isLinkedInto(skill, v))) {
    const dest = path.join(root, 'skills', skill.name);
    if (!pointsTo(dest, target)) continue;
    if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm ${dest}`); continue; }
    fs.unlinkSync(dest);
    ok(`removed ${dest}`);
  }
}

function runNpx(args, label, { cwd } = {}) {
  const printable = `npx ${args.join(' ')}`;
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} ${printable}`); return true; }
  info(printable);
  try {
    execFileSync('npx', args, { stdio: 'inherit', cwd });
    ok(label);
    return true;
  } catch (e) {
    fail(`${label} failed (${e.message})`);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Overrides (extended/) overlay
// ---------------------------------------------------------------------------

// Collision-aware: if the parent skill already ships a references/ dir, the overlay
// installs alongside it as references.extended/ instead of clobbering/merging into it.
export function overlayReferencesDestName(targetDir) {
  return isDir(path.join(targetDir, 'references')) ? 'references.extended' : 'references';
}

// Apply the extended/<skill>/ overlay into SKILLS_DIR/<skill>/ (or the project-local
// dest for local-only skills). skill may be a full skill object or a plain
// {name, scope} for the path resolver.
function applyOverlay(skill) {
  const name = skill.name;
  const extDir = path.join(ROOT, 'extended', name);
  if (!isDir(extDir)) return; // nothing to overlay
  const targetDir = skillDest(skill);
  if (!isDir(targetDir)) { warn(`override for ${name}: parent skill not installed yet — skipping overlay`); return; }

  const extSkill = path.join(extDir, 'SKILL.md');
  if (lexists(extSkill)) {
    const r = relinkOverlay(extSkill, path.join(targetDir, 'SKILL.extended.md'));
    if (r === 'linked' || r === 'dry') ok(`override ${name}: SKILL.extended.md`);
  }

  const refSrc = path.join(extDir, 'references');
  if (isDir(refSrc)) {
    const destName = overlayReferencesDestName(targetDir);
    const r = relinkOverlay(refSrc, path.join(targetDir, destName));
    if (r === 'linked' || r === 'dry') ok(`override ${name}: ${destName}/`);
  }
}

// ---------------------------------------------------------------------------
// Vendor install / update (hardcoded, arg arrays)
// ---------------------------------------------------------------------------

function tlcInstallArgs(name, installScope) {
  const args = ['@tech-leads-club/agent-skills', 'install', '--skill', name, '--agent', NPX_AGENT_ID];
  if (installScope !== 'local') args.push('--global');
  return args;
}

// `skills update` only tracks installs recorded in a skills-lock file, which global
// installs never get, so a Matt Pocock update re-runs the install (it overwrites in place).
function mattPocockInstallArgs(name, installScope) {
  const args = ['skills@latest', 'add', 'mattpocock/skills', '--agent', NPX_AGENT_ID, '--skill', name, '--yes'];
  if (installScope !== 'local') args.push('--global');
  return args;
}

function installSkill(skill, { force = false } = {}) {
  const name = validateSkillName(skill.name);
  const installScope = skill.installScope || 'global';

  if (installScope === 'none' || (!force && installScope === 'local')) {
    const reason = installScope === 'local' ? 'project-local'
      : `not installed: ${installScope}`;
    skip(`${name} (${reason})`);
    return true;
  }

  const dest = skillDest(skill);
  if (lexists(dest)) { skip(`${name} already installed`); return true; }

  switch (skill.source) {
    case 'local': {
      const src = path.join(ROOT, 'skills', name);
      if (!isDir(src)) { fail(`${name}: source skills/${name} not found`); return false; }
      linkSafe(src, dest);
      return true;
    }
    case 'tech-leads-club': {
      if (installScope === 'local') ensureDir(path.dirname(dest));
      return runNpx(tlcInstallArgs(name, installScope), `installed ${name} (Tech Leads Club)`);
    }
    case 'matt-pocock': {
      if (installScope === 'local') ensureDir(path.dirname(dest));
      return runNpx(mattPocockInstallArgs(name, installScope), `installed ${name} (Matt Pocock)`);
    }
    default:
      fail(`${name}: unknown source "${skill.source}"`);
      return false;
  }
}

function updateSkill(skill) {
  const name = validateSkillName(skill.name);
  const installScope = skill.installScope || 'global';
  switch (skill.source) {
    case 'tech-leads-club': {
      // The vendor `update` only rewrites skills recorded in its lock file, and reports
      // "up to date" for the rest once its cache is fresh, so re-run the install forced.
      // For global skills, run outside the repo so it never materializes a project-local
      // copy from this repo's .claude/ config.
      const args = [...tlcInstallArgs(name, installScope), '--force'];
      const cwd = installScope === 'local' ? undefined : os.homedir();
      return runNpx(args, `updated ${name} (Tech Leads Club)`, { cwd });
    }
    case 'matt-pocock': {
      return runNpx(mattPocockInstallArgs(name, installScope), `updated ${name} (Matt Pocock)`);
    }
    default:
      skip(`${name} (${skill.source}: nothing to update)`);
      return true;
  }
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function cmdSetup() {
  const { skills } = loadJson('config/skills.json');

  log(`${c.bold}Setting up Claude Code${c.reset}`);
  ensureDir(SKILLS_DIR);

  linkSafe(path.join(ROOT, 'AGENTS.global.md'), CONFIG_PATH);

  log(`\n${c.bold}Skills${c.reset}`);
  for (const skill of skills) installSkill(skill);

  log(`\n${c.bold}Overrides${c.reset}`);
  for (const skill of skills) if (skill.extended) applyOverlay(skill);

  log(`\n${c.bold}Vendors${c.reset}`);
  ensureVendorsFile();
  linkVendors(skills);
  linkInstructions();

  const personalDir = path.join(ROOT, 'personal');
  if (isDir(personalDir)) {
    log(`\n${c.bold}Personal${c.reset}`);
    for (const name of fs.readdirSync(personalDir)) {
      const sd = path.join(personalDir, name);
      if (!isDir(sd) || !lexists(path.join(sd, 'SKILL.md'))) continue;
      linkSafe(sd, path.join(SKILLS_DIR, name));
    }
  }

  log(`\n${c.bold}Hooks${c.reset}`);
  cmdHooks();

  log(`\n${c.green}Setup complete.${c.reset}`);
}

function cmdAdd(skillName, source, flags = {}) {
  const registry = loadJson('config/skills.json');
  const name = validateSkillName(skillName);

  let skill = registry.skills.find((s) => s.name === name);
  if (!skill) {
    if (!source) throw new UserError(`"${name}" is not in skills.json. Provide --source <local|tech-leads-club|matt-pocock>.`);
    const scope = flags.local ? 'local-only' : (source === 'local' ? 'built' : source);
    skill = { name, source, scope };
    if (flags.local) skill.installScope = 'local';
  }

  const dest = skillDest(skill);
  if (lexists(dest)) throw new UserError(`${dest} already exists. Remove it manually or run update.`);

  ensureDir(path.dirname(dest));
  const installed = installSkill(skill, { force: !!flags.local });
  if (!installed) throw new UserError(`Install of ${name} failed.`);

  applyOverlay(skill);
  linkVendors([skill]);

  // Register a newly-added skill in the registry.
  const known = registry.skills.find((s) => s.name === name);
  if (!known) {
    registry.skills.push(skill);
    registry.skills.sort((a, b) => a.name.localeCompare(b.name));
    if (!DRY) fs.writeFileSync(path.join(ROOT, 'config/skills.json'), JSON.stringify(registry, null, 2) + '\n');
    ok(`registered ${name} (${skill.source}) in skills.json`);
  }
  log(`\n${c.green}Added ${name}.${c.reset}`);
}

function cmdUpdate(names, all) {
  const registry = loadJson('config/skills.json');
  const { skills } = registry;

  const vendorSkills = skills.filter((s) => s.source === 'tech-leads-club' || s.source === 'matt-pocock');

  // Accept comma- and/or space-separated names; --all updates every vendor skill.
  const requested = names.flatMap((n) => n.split(',')).map((n) => n.trim()).filter(Boolean);
  if (!all && !requested.length) {
    throw new UserError('Specify skills to update (comma- or space-separated) or pass --all for every vendor skill.');
  }

  let scope;
  if (all) {
    scope = vendorSkills;
  } else {
    scope = [];
    for (const n of requested) {
      const s = vendorSkills.find((x) => x.name === n);
      if (!s) { warn(`${n} is not a vendor skill in skills.json — skipping`); continue; }
      scope.push(s);
    }
  }

  if (!scope.length) { warn('No vendor skills to update.'); return; }
  log(`${c.bold}Updating ${scope.length} vendor skill(s)${c.reset}`);
  for (const skill of scope) {
    updateSkill(skill);
    if (skill.extended) applyOverlay(skill);
  }
  log(`\n${c.green}Update complete.${c.reset}`);
}

function cmdLink() {
  const { skills } = loadJson('config/skills.json');
  log(`${c.bold}Linking skills and instructions into config/vendors.json folders${c.reset}`);
  linkVendors(skills);
  linkInstructions();
}

function cmdOverride(skillName) {
  const registry = loadJson('config/skills.json');
  const name = validateSkillName(skillName);

  const skill = registry.skills.find((s) => s.name === name);
  if (skill && skill.source === 'local') {
    warn(`${name} is a local skill you own — edit skills/${name}/ directly instead of overriding.`);
    return;
  }


  // Scaffold extended/<name>/SKILL.md from the frontmatter template.
  const extDir = path.join(ROOT, 'extended', name);
  const extSkill = path.join(extDir, 'SKILL.md');
  if (lexists(extSkill)) {
    skip(`extended/${name}/SKILL.md already exists — leaving it untouched`);
  } else {
    ensureDir(extDir);
    const body = overrideTemplate(name);
    if (DRY) log(`${c.dim}[dry-run]${c.reset} write extended/${name}/SKILL.md`);
    else fs.writeFileSync(extSkill, body);
    ok(`scaffolded extended/${name}/SKILL.md`);
  }

  if (skill) {
    if (!skill.extended) {
      skill.extended = true;
      if (!DRY) fs.writeFileSync(path.join(ROOT, 'config/skills.json'), JSON.stringify(registry, null, 2) + '\n');
      ok(`marked ${name} extended in skills.json`);
    }
  } else {
    warn(`${name} is not in skills.json — add it (or run \`add\`) so the override is tracked.`);
  }

  applyOverlay(skill || { name, scope: 'tech-leads-club' });
  log(`\n${c.green}Override scaffolded for ${name}. Fill in extended/${name}/SKILL.md.${c.reset}`);
}

function overrideTemplate(name) {
  return `---
name: ${name}-extended
extends: ${name}
description: >
  Extension for the ${name} skill. This file MUST be read together with the parent
  ${name} SKILL.md. The parent skill defines [what the parent governs]. This extension
  adds [what this adds].
metadata:
  version: "1.0.0"
  parent_skill: ${name}
  source: "ai-coding-tooling (extended/)"
---

# ${name} — Extension

<!-- Add project-specific guidance that layers on top of the parent ${name} skill. -->
`;
}

// Undo `override`: unlink the installed overlay symlinks that point into extended/<name>/,
// clear the extended flag in skills.json, and delete extended/<name>/. The vendor skill
// stays installed. Re-running is a no-op.
function cmdUnoverride(skillName) {
  const registry = loadJson('config/skills.json');
  const name = validateSkillName(skillName);
  const skill = registry.skills.find((s) => s.name === name);
  const extDir = path.join(ROOT, 'extended', name);

  log(`${c.bold}Removing override for ${name}${c.reset}`);

  const targetDir = skillDest(skill || { name, scope: 'tech-leads-club' });
  let unlinked = 0;
  for (const destName of ['SKILL.extended.md', 'references.extended', 'references']) {
    const dest = path.join(targetDir, destName);
    if (!isSymlink(dest)) continue;
    const actual = path.resolve(path.dirname(dest), fs.readlinkSync(dest));
    if (!actual.startsWith(extDir + path.sep)) { warn(`${dest} points elsewhere (${actual}) — leaving it untouched`); continue; }
    unlinked++;
    if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm ${dest}`); continue; }
    fs.unlinkSync(dest);
    ok(`removed ${dest}`);
  }
  if (!unlinked) skip(`no overlay symlinks for ${name} in ${targetDir}`);

  if (!skill) {
    warn(`${name} is not in skills.json — nothing to unmark.`);
  } else if (!skill.extended) {
    skip(`${name} is not marked extended in skills.json`);
  } else {
    delete skill.extended;
    if (DRY) log(`${c.dim}[dry-run]${c.reset} unmark ${name} extended in config/skills.json`);
    else {
      fs.writeFileSync(path.join(ROOT, 'config/skills.json'), JSON.stringify(registry, null, 2) + '\n');
      ok(`unmarked ${name} extended in skills.json`);
    }
  }

  if (!isDir(extDir)) {
    skip(`extended/${name}/ not present`);
  } else if (DRY) {
    log(`${c.dim}[dry-run]${c.reset} rm -rf extended/${name}/`);
  } else {
    fs.rmSync(extDir, { recursive: true, force: true });
    ok(`removed extended/${name}/`);
  }

  log(`\n${c.green}Override removed for ${name}.${c.reset}`);
}

function cmdList() {
  const { skills } = loadJson('config/skills.json');

  log(`${c.bold}Skills${c.reset} (skillsDir: ${SKILLS_DIR})\n`);
  const pad = Math.max(...skills.map((s) => s.name.length));
  for (const s of skills) {
    const dest = skillDest(s);
    let state;
    if (s.installScope === 'none') state = `${c.dim}n/a${c.reset}`;
    else if (!lexists(dest)) state = `${c.yellow}missing${c.reset}`;
    else if (isSymlink(dest)) state = `${c.green}symlink${c.reset}`;
    else state = `${c.green}installed${c.reset}`;
    const ext = s.extended ? ` ${c.cyan}[override]${c.reset}` : '';
    log(`  ${s.name.padEnd(pad)}  ${s.source.padEnd(16)} ${state}${ext}`);
  }
}

// Health check for the harness itself. Not single-purpose: add a new check here
// whenever a new harness invariant needs validating (another symlink, another
// install rule, another cross-reference contract) — see docs/cli.md's
// "Maintaining the CLI". Exits non-zero if anything fails.
function cmdDoctor() {
  log(`${c.bold}Doctor${c.reset}`);
  let failures = 0;

  log(`\n${c.bold}Links (installed-location resolution)${c.reset}`);
  try {
    execFileSync('node', [path.join(ROOT, 'scripts/bin/misc/check-references.mjs')], { stdio: 'inherit' });
  } catch {
    failures++;
  }

  log(`\n${c.bold}Installation${c.reset}`);
  failures += checkSymlink('CLAUDE.md', CONFIG_PATH, path.join(ROOT, 'AGENTS.global.md'));

  const { skills } = loadJson('config/skills.json');
  for (const skill of skills) {
    if (skill.installScope === 'none') continue;
    const dest = skillDest(skill);
    if (!lexists(dest)) { fail(`skill ${skill.name}: not installed (expected ${dest})`); failures++; }
    else if (isSymlink(dest) && !fs.existsSync(dest)) { fail(`skill ${skill.name}: broken symlink at ${dest}`); failures++; }
    else ok(`skill ${skill.name}: installed at ${dest}`);

    if (skill.extended) {
      const extSkill = path.join(ROOT, 'extended', skill.name, 'SKILL.md');
      const overlayDest = path.join(dest, 'SKILL.extended.md');
      if (lexists(extSkill) && !lexists(overlayDest)) {
        fail(`skill ${skill.name}: extended/${skill.name}/SKILL.md exists but ${overlayDest} is missing — run \`fs-harness override ${skill.name}\``);
        failures++;
      }
    }
  }

  log(`\n${c.bold}Vendors${c.reset}`);
  for (const vendor of loadVendors()) {
    const { root, instructions } = vendor;
    if (!isDir(root)) { fail(`vendor ${root}: folder missing — create it or remove it from config/vendors.json`); failures++; continue; }
    const instrDest = path.join(root, instructions);
    if (pointsTo(instrDest, instructionsSource(vendor))) {
      if (isCombinedStale(vendor)) { fail(`vendor ${root}: ${instructions} is out of date — run \`fs-harness link\``); failures++; }
      else ok(`vendor ${root}: ${instructions} linked`);
    }
    else if (lexists(instrDest) && !isSymlink(instrDest)) warn(`vendor ${root}: ${instructions} is a real file — left as is`);
    else { fail(`vendor ${root}: ${instructions} not linked — run \`fs-harness link\``); failures++; }
    for (const skill of skills.filter((s) => isLinkedInto(s, vendor))) {
      const dest = path.join(root, 'skills', skill.name);
      if (pointsTo(dest, skillDest(skill))) ok(`vendor ${root}: ${skill.name} linked`);
      else if (lexists(dest) && !isSymlink(dest)) warn(`vendor ${root}: ${skill.name} is a real dir — left as is`);
      else { fail(`vendor ${root}: ${skill.name} not linked — run \`fs-harness link\``); failures++; }
    }
  }

  log(`\n${c.bold}Hooks${c.reset}`);
  const settings = readSettings();
  for (const entry of loadJson('config/hooks.json')) {
    const scriptAbsPath = path.join(ROOT, entry.script);
    for (const event of Object.keys(entry.events)) {
      if (isHookInstalled(settings, event, scriptAbsPath)) ok(`hook ${entry.id}: installed for ${event}`);
      else { fail(`hook ${entry.id}: not installed for ${event} — run \`fs-harness hooks\``); failures++; }
    }
  }

  log(failures
    ? `\n${c.red}${c.bold}${failures} issue(s) found.${c.reset}`
    : `\n${c.green}${c.bold}All checks passed.${c.reset}`);
  if (failures) process.exitCode = 1;
}

// Verify dest is a symlink resolving to expectedTarget. Returns 0/1 for tallying.
function checkSymlink(label, dest, expectedTarget) {
  if (!lexists(dest)) { fail(`${label}: missing symlink at ${dest} — run \`fs-harness setup\``); return 1; }
  if (!isSymlink(dest)) { fail(`${label}: ${dest} exists but is not a symlink`); return 1; }
  let real, expectedReal;
  try {
    real = fs.realpathSync(dest);
    expectedReal = fs.realpathSync(expectedTarget);
  } catch (e) {
    fail(`${label}: ${dest} is a broken symlink (${e.message})`);
    return 1;
  }
  if (real !== expectedReal) { fail(`${label}: ${dest} points to ${real}, expected ${expectedReal}`); return 1; }
  ok(`${label}: ${dest} -> ${expectedTarget}`);
  return 0;
}

// Undo setup: remove the global config symlink, uninstall the skills setup
// installed globally, drop personal links.
function cmdDestroy() {
  const { skills } = loadJson('config/skills.json');

  log(`${c.bold}Tearing down Claude Code setup${c.reset} (undoes setup)`);

  log(`\n${c.bold}Global config${c.reset}`);
  removeConfigSymlink(CONFIG_PATH);

  unlinkInstructions();

  log(`\n${c.bold}Skills${c.reset}`);
  for (const skill of skills) { unlinkVendors(skill); uninstallSkill(skill); }

  const personalDir = path.join(ROOT, 'personal');
  if (isDir(personalDir)) {
    log(`\n${c.bold}Personal${c.reset}`);
    for (const name of fs.readdirSync(personalDir)) {
      const sd = path.join(personalDir, name);
      if (!isDir(sd) || !lexists(path.join(sd, 'SKILL.md'))) continue;
      unlinkIfSymlink(path.join(SKILLS_DIR, name));
    }
  }

  log(`\n${c.green}Teardown complete. Only setup-managed skills and symlinks were removed.${c.reset}`);
}

// Remove the global config symlink only if it points at this repo's AGENTS.global.md.
function removeConfigSymlink(configPath) {
  if (!lexists(configPath)) { skip(`${configPath} not present`); return; }
  if (!isSymlink(configPath)) { warn(`${configPath} is a real file — leaving it untouched`); return; }
  const expected = path.join(ROOT, 'AGENTS.global.md');
  const actual = path.resolve(path.dirname(configPath), fs.readlinkSync(configPath));
  if (actual !== expected) { warn(`${configPath} points elsewhere (${actual}) — leaving it untouched`); return; }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm ${configPath}`); return; }
  fs.unlinkSync(configPath);
  ok(`removed ${configPath}`);
}

// Uninstall a skill: unlink symlinks, rm -rf vendor dirs.
// Skips installScope=none and project-local skills unless force=true.
function uninstallSkill(skill, { force = false } = {}) {
  const name = validateSkillName(skill.name);
  const installScope = skill.installScope || 'global';
  if (installScope === 'none' || (!force && installScope === 'local')) {
    const reason = installScope === 'local' ? 'project-local'
      : 'installScope=none';
    skip(`${name} (${reason})`);
    return;
  }
  const dest = skillDest(skill);
  if (!lexists(dest)) { skip(`${name} not installed`); return; }
  if (isSymlink(dest)) {
    if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm ${dest}`); return; }
    fs.unlinkSync(dest);
    ok(`removed ${name} (symlink)`);
  } else if (isDir(dest)) {
    if (DRY) { log(`${c.dim}[dry-run]${c.reset} rm -rf ${dest}`); return; }
    fs.rmSync(dest, { recursive: true, force: true });
    ok(`uninstalled ${name} (${skill.source})`);
  }
}

// Remove a single skill: uninstall (symlink for local, rm -rf for vendor dirs),
// deregister from skills.json, and regenerate the doc. Keeps extended/<name>/ and,
// for local skills, the skills/<name>/ source.
function cmdDelete(skillName) {
  const registry = loadJson('config/skills.json');
  const name = validateSkillName(skillName);

  const skill = registry.skills.find((s) => s.name === name);
  if (!skill) throw new UserError(`"${name}" is not in skills.json — nothing to delete.`);

  log(`${c.bold}Deleting ${name}${c.reset} (${skill.source})`);

  // Filesystem uninstall: symlink unlink (local) / vendor rm -rf; extended/ left intact.
  unlinkVendors(skill);
  uninstallSkill(skill, { force: true });
  if (skill.extended && isDir(path.join(ROOT, 'extended', name))) {
    log(`${c.dim}kept extended/${name}/ (override overlay preserved)${c.reset}`);
  }

  // Deregister.
  registry.skills = registry.skills.filter((s) => s.name !== name);
  if (DRY) {
    log(`${c.dim}[dry-run]${c.reset} remove ${name} from config/skills.json`);
  } else {
    fs.writeFileSync(path.join(ROOT, 'config/skills.json'), JSON.stringify(registry, null, 2) + '\n');
    ok(`removed ${name} from skills.json`);
  }
  log(`\n${c.green}Deleted ${name}.${c.reset}`);
}

function cmdStatusline(force) {
  const dest = STATUSLINE_PATH;
  const src = path.join(ROOT, 'scripts', 'bin', 'misc', 'statusline.sh');
  if (!lexists(src)) throw new UserError(`Status line source not found: ${src}`);

  if (lexists(dest) && !force) {
    skip(`${dest} already exists (use --force to overwrite)`);
    return;
  }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} cp ${src} ${dest} && chmod +x ${dest}`); return; }
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
  fs.chmodSync(dest, 0o755);
  ok(`installed status line -> ${dest}`);
}

// Merges config/hooks.json's entries into settings.json's `hooks` object.
// Additive only: existing event arrays (ai-memory, etc.) are
// never touched, and re-running is a no-op once a script's absolute path is
// already present for an event.
function cmdHooks() {
  const entries = loadJson('config/hooks.json');
  if (entries.length === 0) { skip('no hooks registered'); return; }

  const settings = readSettings();
  settings.hooks = settings.hooks || {};

  let changed = false;
  for (const entry of entries) {
    const scriptAbsPath = path.join(ROOT, entry.script);
    for (const [event, cfg] of Object.entries(entry.events)) {
      settings.hooks[event] = settings.hooks[event] || [];
      if (isHookInstalled(settings, event, scriptAbsPath)) { skip(`${entry.id} already installed for ${event}`); continue; }
      settings.hooks[event].push({
        matcher: cfg.matcher ?? '',
        hooks: [{ type: 'command', command: scriptAbsPath, timeout: cfg.timeout ?? 10 }],
      });
      ok(`registered ${entry.id} on ${event}`);
      changed = true;
    }
  }

  if (!changed) { skip('hooks already up to date'); return; }
  if (DRY) { log(`${c.dim}[dry-run]${c.reset} update ${SETTINGS_PATH}`); return; }
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2) + '\n');
  ok(`installed hooks -> ${SETTINGS_PATH}`);
}

function readSettings() {
  if (!lexists(SETTINGS_PATH)) return {};
  try { return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8')); }
  catch (e) { throw new UserError(`Could not read ${SETTINGS_PATH}: ${e.message}`); }
}

function isHookInstalled(settings, event, scriptAbsPath) {
  return (settings.hooks?.[event] || []).some((g) =>
    g.hooks && g.hooks.some((h) => h.command === scriptAbsPath));
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const HELP = `${c.bold}fs-harness${c.reset} — skill manager for Claude Code

${c.bold}Usage:${c.reset} fs-harness <command> [args] [--dry-run]

${c.bold}Commands:${c.reset}
  setup                          Bootstrap: global config + skills + overrides
  destroy                        Undo setup (remove config, uninstall skills)
  add <skill> [--source <s>] [--local]   Install one skill (registers it if new; --local installs to .claude/skills/)
  delete <skill>                 Remove one skill (uninstall + deregister; keeps extended/)
  update <skills|--all>          Update vendor skills (Tech Leads Club / Matt Pocock).
                                  Pass a comma- or space-separated list, or --all for every vendor skill.
  override <skill>               Scaffold extended/<skill>/ and apply the overlay
  unoverride <skill>             Undo override (unlink overlay, unmark extended, delete extended/<skill>/)
  link                           Symlink skills and AGENTS.global.md into the extra folders in config/vendors.json
  list                           Show each skill's source and install state
  doctor                         Health check: cross-references, symlinks, skill installs
  statusline [--force]           Install the Claude Code status line script
  hooks                          Sync config/hooks.json into settings.json (run by setup)
  help                           Show this message

${c.bold}Sources:${c.reset} local · tech-leads-club · matt-pocock
${c.bold}Flags:${c.reset}   --dry-run (print actions, change nothing) · --all (update only) · --force (statusline only) · --local (add only)`;

function parseArgs(argv) {
  const positionals = [];
  const flags = { dryRun: false, force: false, all: false, local: false, source: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') flags.dryRun = true;
    else if (a === '--force') flags.force = true;
    else if (a === '--all') flags.all = true;
    else if (a === '--local') flags.local = true;
    else if (a === '--source') flags.source = argv[++i];
    else if (a.startsWith('--source=')) flags.source = a.slice('--source='.length);
    else positionals.push(a);
  }
  return { positionals, flags };
}

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  DRY = flags.dryRun;
  const [command, ...rest] = positionals;

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    log(HELP);
    return;
  }
  if (DRY) log(`${c.dim}(dry-run: no changes will be made)${c.reset}\n`);

  switch (command) {
    case 'setup': cmdSetup(); break;
    case 'destroy': cmdDestroy(); break;
    case 'add': {
      if (!rest[0]) throw new UserError('Usage: fs-harness add <skill> [--source <s>] [--local]');
      cmdAdd(rest[0], flags.source, flags);
      break;
    }
    case 'delete': {
      if (!rest[0]) throw new UserError('Usage: fs-harness delete <skill>');
      cmdDelete(rest[0]);
      break;
    }
    case 'update': cmdUpdate(rest, flags.all); break;
    case 'override': {
      if (!rest[0]) throw new UserError('Usage: fs-harness override <skill>');
      cmdOverride(rest[0]);
      break;
    }
    case 'unoverride': {
      if (!rest[0]) throw new UserError('Usage: fs-harness unoverride <skill>');
      cmdUnoverride(rest[0]);
      break;
    }
    case 'link': cmdLink(); break;
    case 'list': cmdList(); break;
    case 'doctor': cmdDoctor(); break;
    case 'statusline': cmdStatusline(flags.force); break;
    case 'hooks': cmdHooks(); break;
    default:
      throw new UserError(`Unknown command "${command}". Run \`fs-harness help\`.`);
  }
}

// Only run the CLI when this file is executed directly — check-references.mjs imports
// this module's path-resolution helpers without triggering the CLI's own main().
// argv[1] is realpath'd because `npm link` runs this file through a bin symlink.
const invokedPath = process.argv[1] && fs.realpathSync(process.argv[1]);
if (invokedPath === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    if (e instanceof UserError) { fail(e.message); process.exit(1); }
    throw e;
  }
}
