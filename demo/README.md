# demo

A Taro 4 app that renders every component on H5 and in WeChat.

```sh
bun install
bun run build:h5      # serves dist at any static host
bun run build:weapp   # open this folder in WeChat DevTools
```

`project.config.json` uses `touristappid`, which WeChat DevTools 2.x rejects.
Replace it with an appid you own before opening the project.

## Testing in WeChat DevTools on Linux

The [wechat-devtools-mcp](https://github.com/watertian/wechat-devtools-mcp)
server drives the IDE through the CLI and `miniprogram-automator`. It only
ships Windows and macOS defaults, so a Linux run needs two local adjustments:

- point `WECHAT_DEVTOOLS_CLI` at a wrapper that starts the Electron app with
  `ELECTRON_RUN_AS_NODE=1` (the community AppImage's bundled `node` shim slices
  the command away), and
- teach its IDE state reader the community profile path
  `~/.config/wechat-devtools/app/<hash>/Default`.

Once the IDE has the project open and the service port is on, the useful calls
are `wechat_automator(action="start")`, `wechat_screenshot(full_page=true)`,
`wechat_automator(action="tap", selector=...)` and
`wechat_inspector(action="console")`. Screenshots from the last run live under
`screenshots/` and are git-ignored.
