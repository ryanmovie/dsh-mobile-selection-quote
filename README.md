# 手机端选区引用条（dsh-mobile-selection-quote）

一个只给手机端使用的 DeepSeek Harness 插件：选中对话文字后，把摘录显示在**输入框上方的 dock** 里，右侧一个「引用」按钮，点一下就把完整选中文本作为官方引用插入输入框。

![dsh-plugin](https://img.shields.io/badge/DSH-plugin-blue)

![手机端选区引用条：系统选区菜单下方，输入框上方的选区条与「引用」按钮](assets/screenshot-1.jpg)

![手机端选区引用条：选区条排在时间线卡片上方](assets/screenshot-2.jpg)

## 为什么需要它

手机上长按选字时，Android / iOS 的原生选区菜单（复制 / 搜索 / 翻译）会浮在选区上方，正好盖住 DSH 官方的「引用文本」浮层。这个插件把入口搬到输入框上方，不再和系统菜单抢位置。

## 安装

**DSH Desktop**：在 **插件 → 添加插件** 中填入

```text
github:ryanmovie/dsh-mobile-selection-quote
```

**dsh web**：

```sh
dsh plugin --profile web add github:ryanmovie/dsh-mobile-selection-quote
```

装好后刷新页面。

## 用法

1. 在手机上的会话里选中一条消息里的文字。
2. 输入框上方出现选区条：与时间线卡片同宽，单行显示，超出部分渐隐。
3. 点右侧「引用」：完整选中文本作为官方引用插入输入框，可以继续输入问题再发送。

时间线卡片开启时，选区条排在时间线**上方**。

## 行为

- **只在手机端生效**：通过 `useMobile()` 判断。桌面端看不到本插件的条，仍然使用官方「引用文本」浮层。
- **手机端隐藏官方选区浮层**（`[data-selection-action-bar]`）；其他插件挂在同一浮层上的按钮会一并隐藏。这是刻意的取舍。
- **单条消息内选区**：只识别 `[data-text-interaction-source]` 里的选区；跨消息选区暂不支持。
- **防抖 150ms**：拖动选区手柄时不会每帧重绘。
- **显示一行，引用全文**：CSS mask 渐隐只影响显示；点击「引用」传入的是完整文本。
- **文字投影与官方一致**：沿用官方 `text-selection.ts` 的可见文本投影，排除 KaTeX 隐藏副本、界面文字等。
- 会话被移除、或不可继续的子会话时，不显示选区条。
- 点击「引用」走公开的 `inputActions.insertQuote(text)`，与官方「引用文本」产生同样的引用块。

## 兼容性

- DSH：`^0.3.0-rc.3`（在 0.3.0-rc.3 上验证）
- 手机浏览器 / PWA；桌面使用官方浮层。

## 限制

- 仅手机（`useMobile()`）生效；手机端的官方选择浮层会被隐藏。
- 仅支持单条消息内的选区。
- 依赖 DSH 的 `conversation.input.dock` 槽位与 `InputActions.insertQuote` 公开接口；DSH 升级后需要复核。
- 作者只在 0.3.0-rc.3 上验证过。

## 隐私

无网络请求，无持久化。选区文本只存在当前页面组件的内存状态里，不写日志，不离开页面。

## 许可

[MIT](./LICENSE)

---

English summary: A mobile-only DeepSeek Harness plugin. Select text in a chat message and a dock appears above the composer (above the timeline card when present), showing the excerpt in one line with a fade. Tap **Quote** to insert the full selection as an official quote. On mobile it hides the official selection pill, which native selection menus tend to cover; desktop keeps the official pill. Requires DSH `^0.3.0-rc.3`.
