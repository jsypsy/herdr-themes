# herdr-themes

Themes for the [herdr](https://herdr.dev) app, installed as a Claude Code plugin. Install the plugin once, then pick a theme by name.

| Theme | Name | Install |
|---|---|---|
| Christmas | `xmas` | `/herdr-themes:setup xmas` |
| Seollal (Korean Lunar New Year) | `seollal` | `/herdr-themes:setup seollal` |

Each theme adds its own layout and leaves the default `main` layout untouched. You can install several and switch between them with `Ctrl+Shift+L`.

Tested on Windows with herdr 0.1.18. macOS is untested.

## Install the plugin

You need [herdr](https://herdr.dev), [Claude Code](https://claude.com/claude-code) and Node.js.

```
/plugin marketplace add jsypsy/herdr-themes
/plugin install herdr-themes@herdr-themes
/reload-plugins
```

## Themes

Click a theme to open or close its preview.

<details open>
<summary><b>🎄 Christmas (<code>xmas</code>)</b></summary>

![Christmas theme](docs/xmas.webp)

```
/herdr-themes:setup xmas
```

- Village background, twinkling string lights, falling snow
- Santa hat logo, CPU/MEM meters in the status bar
- A sleigh that runs across the status bar (one reindeer per working agent)
- Finished agent tasks pile up as gifts by the tree; click one to jump to that agent
- Christmas countdown

Remove: `/herdr-themes:remove xmas`

**Status line HUD (optional)**

`/herdr-themes:setup xmas statusline` also installs a Claude Code status line (model, effort, context, usage limits).

The HUD calls the Anthropic usage API with your login token every 3 minutes to show per-model limits. To turn that off, set `SHOW_MODEL_LIMITS` to `false` in `~/.claude/statusline-xmas.js`.

</details>

<details>
<summary><b>🏮 Seollal, Korean Lunar New Year (<code>seollal</code>)</b></summary>

![Seollal theme](docs/seollal.webp)

```
/herdr-themes:setup seollal
```

- Snowy hanok village before dawn, falling snow
- A string of cheongsachorong (red and blue silk lanterns) with flickering candles
- Logo wearing a gat, CPU/MEM meters in the status bar
- Sheep that run across the status bar, one per working agent (2027 is the Year of the Sheep)
- Finished agent tasks pile up as lucky pouches; click one to jump to that agent
- Seollal countdown

The Changes panel is open by default. Click `Changes` at the top right to close it.

Remove: `/herdr-themes:remove seollal`

</details>

## Update

The theme files are copied into herdr's config folder, so updating the plugin alone does not change herdr. Update, restart Claude Code, then run setup again for each theme you use:

```
claude plugin marketplace update herdr-themes
claude plugin update herdr-themes@herdr-themes
```

Existing files are backed up as `.bak-<timestamp>`.

## License

[Apache License 2.0](LICENSE). The `*-spaces`, `*-agents`, `*-files`, `*-changes` and `*-chrome` mods, `sys-meter`, `seollal-status` and the `christmas` and `seollal` layouts are modified from herdr's built-in mods and layouts (Apache 2.0).