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
ships Windows and macOS defaults; Linux support is proposed upstream in
[WaterTian/wechat-devtools-mcp#14](https://github.com/WaterTian/wechat-devtools-mcp/pull/14),
with the same patches on the [ZanDev32 fork](https://github.com/ZanDev32/wechat-devtools-mcp)
until it lands. The patch resolves the AppImage, extracts it once, runs the CLI
through the bundled Electron (the `bin/node` shim otherwise drops the
subcommand), and reads state from `~/.config/wechat-devtools/app`.

Once the IDE has the project open and the service port is on, the useful calls
are `wechat_automator(action="start")`, `wechat_screenshot(full_page=true)`,
`wechat_automator(action="tap", selector=...)` and
`wechat_inspector(action="console")`. Screenshots from the last run live under
`screenshots/` and are git-ignored.
