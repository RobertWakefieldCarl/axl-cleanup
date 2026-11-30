# Installing axl-cleanup

`axl-cleanup` is a portable Agent Skill (`SKILL.md`). Scripts are dependency-free Node 18+.

## Cursor

**Personal (all projects):**

```bash
git clone https://github.com/RobertWakefieldCarl/axl-cleanup.git ~/.cursor/skills/axl-cleanup
```

Or copy the folder:

```bash
cp -R axl-cleanup ~/.cursor/skills/axl-cleanup
```

Invoke in chat: *"Use axl-cleanup"* or *"Run axl-cleanup on my capsule tar.gz"*.

`disable-model-invocation: true` — the skill loads only when you name it.

## Project-scoped

```bash
mkdir -p .cursor/skills
git clone https://github.com/RobertWakefieldCarl/axl-cleanup.git .cursor/skills/axl-cleanup
```

Or symlink your clone:

```bash
ln -s /path/to/axl-cleanup .cursor/skills/axl-cleanup
```

## Claude Code

Same Agent Skills standard:

```bash
cp -R axl-cleanup ~/.claude/skills/axl-cleanup
# or project-scoped:
cp -R axl-cleanup <repo>/.claude/skills/axl-cleanup
```

## MCP and sibling skills

Before running org teardown:

1. Configure **user-ava-harness** (or `ava-harness*`) in `~/.cursor/mcp.json` with OAuth client credentials and `AVA_HABITAT`.
2. Install related skills as needed: `axl-capsule`, `axl-gc-functions`, `ava-bot-flow-builder`.

## Windows

Clone or copy the repo anywhere stable, then point Cursor skills at that path. `extract-capsule.mjs` uses PowerShell `Expand-Archive` for `.zip` on Windows and `tar` for `.tar.gz` (available on Windows 10+).

## Verify install

```bash
node scripts/inventory-capsule.mjs --help
node scripts/extract-capsule.mjs --help
```

Both should print usage and exit 0.