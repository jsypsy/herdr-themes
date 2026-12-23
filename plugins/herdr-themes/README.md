# herdr-themes

Themes for the [herdr](https://herdr.dev) app, installed as a Claude Code plugin.

| Theme | Name | Layout |
|---|---|---|
| Christmas: village background, string lights, falling snow, a sleigh that runs while agents work | `xmas` | `christmas` |

Each theme adds its own layout and leaves the default `main` layout untouched. Switch between them with `Ctrl+Shift+L`.

Tested on Windows with herdr 0.1.18. macOS is untested.

## Requirements

- [herdr](https://herdr.dev)
- [Claude Code](https://claude.com/claude-code)
- Node.js

## Commands

| Command | Does |
|---|---|
| `/herdr-themes:setup xmas` | Installs or updates the theme |
| `/herdr-themes:setup xmas statusline` | Also installs the Claude Code status line HUD |
| `/herdr-themes:remove xmas` | Removes the theme |

The HUD calls the Anthropic usage API with your login token every 3 minutes to show per-model limits. To turn that off, set `SHOW_MODEL_LIMITS` to `false` in `~/.claude/statusline-xmas.js`.

The theme files are copied into herdr's config folder, so run setup again after updating the plugin. Existing files are backed up as `.bak-<timestamp>`.

## License

[Apache License 2.0](LICENSE). The `xmas-spaces`, `xmas-agents`, `xmas-files`, `xmas-changes`, `xmas-chrome` and `sys-meter` mods and the `christmas` layout are modified from herdr's built-in mods and layouts (Apache 2.0).
