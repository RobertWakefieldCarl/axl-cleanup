#!/usr/bin/env node
/**
 * Emit JSON inventory from an extracted axl-capsule root (or workspace/ subtree).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  let root = null;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--root") root = argv[++i];
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.error("Usage: node inventory-capsule.mjs --root <capsule-root>");
      process.exit(0);
    }
  }
  if (!root) {
    console.error("Missing --root <capsule-root>");
    process.exit(1);
  }
  return { root: path.resolve(root) };
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function walkFiles(dir, suffix, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, suffix, out);
    else if (ent.name.endsWith(suffix)) out.push(full);
  }
  return out;
}

// A published version definition nests its tools under `definition`, and each tool
// carries the org object it binds under `target` ({ id, name }) rather than at the
// top level. `version` is a plain string ("19.0").
function toolsFromVersionDefinition(def) {
  const tools = def?.definition?.tools || def?.tools || def?.version?.tools || [];
  const rawVersion = def?.version;
  const ava = {
    agentId: def?.agentId || def?.id || def?._meta?.agent_id || null,
    name: def?.name || def?.displayName || def?.definition?.name || null,
    version:
      typeof rawVersion === "string" || typeof rawVersion === "number"
        ? String(rawVersion)
        : rawVersion?.version || def?.versionNumber || null,
    status: def?.status || null,
  };
  const dataActions = [];
  const knowledgeBases = [];
  const knowledgeSources = [];
  for (const tool of tools) {
    const type = tool?.type || tool?.toolType;
    const entry = {
      toolName: tool?.name || tool?.displayName,
      name: tool?.target?.name || tool?.name || tool?.displayName,
      id:
        tool?.target?.id ||
        tool?.id ||
        tool?.actionId ||
        tool?.knowledgeBaseId ||
        tool?.knowledgeSourceId,
      type,
    };
    if (type === "DataAction" || type === "data_action") dataActions.push(entry);
    else if (type === "KnowledgeBase" || type === "knowledge_base") knowledgeBases.push(entry);
    else if (type === "KnowledgeSource" || type === "knowledge_source") knowledgeSources.push(entry);
  }
  return { ava, dataActions, knowledgeBases, knowledgeSources };
}

function ownershipManifests(functionsDir) {
  const manifests = [];
  for (const file of walkFiles(functionsDir, "ownership-manifest.json")) {
    const data = readJsonIfExists(file);
    if (data?.recordedAssets) {
      manifests.push({ path: file, recordedAssets: data.recordedAssets });
    }
  }
  return manifests;
}

function scanNotes(memoryDir) {
  const hints = { botFlows: [], inboundFlows: [], freeform: [] };
  const files = ["Agent-Notes.md", "Worklog.md", "Decisions.md"];
  const flowRe = /(?:bot\s*flow|inbound|navigator|architect)[:\s]+[`"]?([^\s`"]+)/gi;
  for (const name of files) {
    const p = path.join(memoryDir, name);
    if (!fs.existsSync(p)) continue;
    const text = fs.readFileSync(p, "utf8");
    let m;
    while ((m = flowRe.exec(text)) !== null) {
      hints.freeform.push({ file: name, match: m[0] });
    }
  }
  return hints;
}

function capsuleNameFromYaml(root) {
  const manifestPath = path.join(root, "MANIFEST.yaml");
  if (!fs.existsSync(manifestPath)) return null;
  const raw = fs.readFileSync(manifestPath, "utf8");
  const block = raw.match(/^\s*capsule:\s*\n((?:[ \t]+.*\n?)+)/m);
  if (block) {
    const nameLine = block[1].match(/^\s*name:\s*(.+)$/m);
    if (nameLine) return nameLine[1].replace(/^["']|["']$/g, "").trim();
  }
  const fallback = raw.match(/^\s*name:\s*(\S+)/m);
  return fallback ? fallback[1] : null;
}

function main() {
  const { root } = parseArgs(process.argv);
  const capsuleName = capsuleNameFromYaml(root);

  const avaDir = path.join(root, "workspace", "ava");
  const versionFiles = walkFiles(avaDir, ".json");
  const versionDefs = [];
  for (const f of versionFiles) {
    if (/design-artifact/i.test(f)) continue;
    const j = readJsonIfExists(f);
    if (!j) continue;
    // Scorecards and eval manifests also carry `agentId` and `version`, so match on
    // the presence of a tools array instead - otherwise every eval run is reported
    // as a version definition with no tools.
    const parsed = toolsFromVersionDefinition(j);
    const toolCount =
      parsed.dataActions.length + parsed.knowledgeBases.length + parsed.knowledgeSources.length;
    if (toolCount > 0 || /version-definition/i.test(path.basename(f))) {
      versionDefs.push({ file: f, ...parsed });
    }
  }

  const design = readJsonIfExists(path.join(avaDir, "design-artifact.json"));
  const designMeta = design?._meta || null;

  const out = {
    capsuleRoot: root,
    capsuleName,
    designMeta,
    versionDefinitions: versionDefs,
    functionOwnership: ownershipManifests(path.join(root, "workspace", "functions")),
    knowledgeFiles: walkFiles(path.join(root, "workspace", "knowledge"), "").map((f) =>
      path.relative(root, f),
    ),
    flowHints: scanNotes(path.join(root, "memory")),
    specArtifact: fs.existsSync(path.join(root, "workspace", "axl", "spec-artifact.md"))
      ? path.join(root, "workspace", "axl", "spec-artifact.md")
      : null,
  };

  console.log(JSON.stringify(out, null, 2));
}

main();