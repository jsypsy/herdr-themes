# herdr-themes

Themes for the [herdr](https://herdr.dev) app, installed as a Claude Code plugin. Install the plugin once, then pick a theme by name.

[![Christmas theme](docs/xmas.webp)](kit/themes/xmas/README.md)

## Themes

Click a theme for its full preview, features and options.

| [🎄 Christmas](kit/themes/xmas/README.md) | [🐑 Seollal (Korean Lunar New Year)](kit/themes/seollal/README.md) |
|---|---|
| [![Christmas](docs/xmas-thumb.jpg)](kit/themes/xmas/README.md) | [![Seollal](docs/seollal-thumb.jpg)](kit/themes/seollal/README.md) |
| `/herdr-themes:setup xmas` | `/herdr-themes:setup seollal` |

Each theme adds its own layout and leaves the default `main` layout untouched. You can install several and switch between them with `Ctrl+Shift+L`. To remove one, run `/herdr-themes:remove <name>`.

Tested on Windows with herdr 0.1.18. macOS is untested.

## Install the plugin

You need [herdr](https://herdr.dev), [Claude Code](https://claude.com/claude-code) and Node.js.

```
/plugin marketplace add jsypsy/herdr-themes
/plugin install herdr-themes@herdr-themes
/reload-plugins
```

Then run the setup command of the theme you want.

## Match Claude Code's side panel (optional)

Claude Code paints its side panel (`/btw`, for example) solid gray, so it stands out against the herdr theme. Run `/theme` in Claude Code and pick **Herdr Night** to make it navy, matching both themes. The panel stays opaque: the background picture does not show through it.

## Update

The theme files are copied into herdr's config folder, so updating the plugin alone does not change herdr. Update, restart Claude Code, then run setup again for each theme you use:

```
claude plugin marketplace update herdr-themes
claude plugin update herdr-themes@herdr-themes
```

Existing files are backed up as `.bak-<timestamp>`.

## License

[Apache License 2.0](LICENSE). The `*-spaces`, `*-agents`, `*-files`, `*-changes` and `*-chrome` mods, `sys-meter`, `seollal-status` and the `christmas` and `seollal` layouts are modified from herdr's built-in mods and layouts (Apache 2.0).