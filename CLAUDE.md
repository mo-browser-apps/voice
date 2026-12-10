@AGENTS.md

## MoControl

This repository belongs to MoControl organization `df83b7c43c7c81c6f26dbf6cd89cd8e3be34e1eef6154612777f6d95abfff5b0`, app `75ee44c7f0e2782ccc12fb7254b40f22eba73af3c813c6f5d86de020b5c88f74`.
Use the `mocontrol` MCP connection to verify the app and current permissions. If needed,
authenticate through `/mcp` in Claude Code. Follow the repository's development and PR rules.

For publication and release status, use the `mocontrol-release` skill in
`.claude/skills/mocontrol-release/SKILL.md`. Only create or retry a release when the user
explicitly requests it. For code-only work, suggest publishing afterward but make no
release mutation. Never merge implicitly; OAuth consent is not permission to publish.

## Drover

This repository belongs to Drover organization `2347b3a98351bd92d2b64b862b88a74bf0e98e5aeca246f864d75a966497e94d`, app `c6b51949a81f7e8a4a3b3fedda1adb3b5a4b5181ff999bc0257931200ddcfaaf`.
Use the `drover` MCP connection to verify the app and current permissions. If needed,
authenticate through `/mcp` in Claude Code. Follow the repository's development and PR rules.

For publication and release status, use the `drover-release` skill in
`.claude/skills/drover-release/SKILL.md`. Only create or retry a release when the user
explicitly requests it. For code-only work, suggest publishing afterward but make no
release mutation. Never merge implicitly; OAuth consent is not permission to publish.

Drover owns `.github/workflows/release.yml` and `.drover/release.mjs`. Never edit, replace
or regenerate them, even where other instructions in this repository say to set up release
workflows (for example with `npm run add github-actions`). They are updated from the app's page
in Drover.
