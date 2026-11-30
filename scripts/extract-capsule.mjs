#!/usr/bin/env node
/**
 * Extract an axl-capsule archive (.tar.gz, .tgz, or .zip) into a destination folder.
 * Optional --verify checks files listed in CHECKSUMS.txt (SHA-256).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function usage() {
  console.error(`Usage:
  node extract-capsule.mjs --archive <path> --dest <dir> [--verify]

  --archive   .tar.gz, .tgz, .gz, or .zip from axl-capsule finalize (or repackaged zip)
  --dest      Empty or new directory; capsule root will be inside it
  --verify    If CHECKSUMS.txt exists under extracted root, verify SHA-256 entries`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { verify: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--archive") args.archive = argv[++i];
    else if (a === "--dest") args.dest = argv[++i];
    else if (a === "--verify") args.verify = true;
    else if (a === "--help" || a === "-h") usage();
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (!args.archive || !args.dest) usage();
  return args;
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function isGzip(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const magic = Buffer.alloc(2);
    fs.readSync(fd, magic, 0, 2, 0);
    return magic[0] === 0x1f && magic[1] === 0x8b;
  } finally {
    fs.closeSync(fd);
  }
}

function findCapsuleRoot(dest) {
  const manifestAtDest = path.join(dest, "MANIFEST.yaml");
  if (fs.existsSync(manifestAtDest)) return dest;
  const children = fs.readdirSync(dest, { withFileTypes: true }).filter((d) => d.isDirectory());
  for (const child of children) {
    const candidate = path.join(dest, child.name);
    if (fs.existsSync(path.join(candidate, "MANIFEST.yaml"))) return candidate;
  }
  return dest;
}

function extractArchive(archive, dest) {
  const lower = archive.toLowerCase();
  fs.mkdirSync(dest, { recursive: true });
  if (lower.endsWith(".zip")) {
    if (process.platform === "win32") {
      execSync(
        `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${archive.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}' -Force"`,
        { stdio: "inherit" },
      );
    } else {
      execSync(`unzip -q -o ${JSON.stringify(archive)} -d ${JSON.stringify(dest)}`, { stdio: "inherit" });
    }
    return;
  }
  // A facilitator-renamed capsule often arrives as a bare ".gz" rather than ".tar.gz".
  // Trust the gzip magic bytes over the file name before refusing it.
  if (lower.endsWith(".tar.gz") || lower.endsWith(".tgz") || (lower.endsWith(".gz") && isGzip(archive))) {
    execSync(`tar -xzf ${JSON.stringify(archive)} -C ${JSON.stringify(dest)}`, { stdio: "inherit" });
    return;
  }
  throw new Error(`Unsupported archive type: ${archive} (use .tar.gz, .tgz, .gz, or .zip)`);
}

function verifyChecksums(capsuleRoot) {
  const sumsPath = path.join(capsuleRoot, "CHECKSUMS.txt");
  if (!fs.existsSync(sumsPath)) {
    console.warn("No CHECKSUMS.txt — skip verify");
    return;
  }
  const lines = fs.readFileSync(sumsPath, "utf8").split(/\r?\n/).filter(Boolean);
  let ok = 0;
  let fail = 0;
  for (const line of lines) {
    const m = line.match(/^([a-f0-9]{64})\s{2}(.+)$/i);
    if (!m) continue;
    const [, expected, rel] = m;
    const full = path.join(capsuleRoot, rel.replace(/\//g, path.sep));
    if (!fs.existsSync(full)) {
      console.error(`✗ missing: ${rel}`);
      fail += 1;
      continue;
    }
    const actual = sha256File(full);
    if (actual !== expected.toLowerCase()) {
      console.error(`✗ checksum mismatch: ${rel}`);
      fail += 1;
    } else {
      ok += 1;
    }
  }
  console.log(`Checksum verify: ${ok} ok, ${fail} failed`);
  if (fail > 0) process.exit(2);
}

function main() {
  const args = parseArgs(process.argv);
  const archive = path.resolve(args.archive);
  const dest = path.resolve(args.dest);
  if (!fs.existsSync(archive)) throw new Error(`Archive not found: ${archive}`);
  extractArchive(archive, dest);
  const root = findCapsuleRoot(dest);
  console.log(`Extracted capsule root: ${root}`);
  if (args.verify) verifyChecksums(root);
}

main();