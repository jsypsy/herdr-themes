# 🎄 Christmas

![Christmas theme](../../../docs/xmas.webp)


- Village background, twinkling string lights, falling snow
- Santa hat logo, CPU/MEM meters in the status bar
- A sleigh that runs across the status bar (one reindeer per working agent)
- Finished agent tasks pile up as gifts by the tree; click one to jump to that agent
- Christmas countdown

## Install

[Install the plugin](../../../README.md#install-the-plugin) first, then:

```
/herdr-themes:setup xmas
```

## Status line HUD (optional)

`/herdr-themes:setup xmas statusline` also installs a Claude Code status line (model, effort, context, usage limits).

The HUD calls the Anthropic usage API with your login token every 3 minutes to show per-model limits. To turn that off, set `SHOW_MODEL_LIMITS` to `false` in `~/.claude/statusline-xmas.js`.

## Uninstall

```
/herdr-themes:remove xmas
```

[All themes](../../../README.md)
