# 净抄 CleanCopy

> 一键把网页正文**干净地**复制到 Word / 飞书 / Notion / Markdown：自动去掉广告、导航、侧边栏和评论区，保留标题、列表、表格、代码块和图片。

[![Release](https://img.shields.io/github/v/release/6537xqy/cleancopy?color=2f7cf6&label=release)](https://github.com/6537xqy/cleancopy/releases)
[![Stars](https://img.shields.io/github/stars/6537xqy/cleancopy?style=social)](https://github.com/6537xqy/cleancopy/stargazers)
[![License](https://img.shields.io/github/license/6537xqy/cleancopy?color=2f7cf6)](LICENSE)
[![Manifest](https://img.shields.io/badge/Manifest-V3-2f7cf6)](manifest.json)
[![Zero deps](https://img.shields.io/badge/dependencies-0-22c55e)](package.json)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-ff69b4)](https://github.com/6537xqy/cleancopy/issues)

简体中文 · [English](#english)

![净抄 CleanCopy 弹窗预览](docs/popup.svg)

## 你是不是也这样

- 网页上「全选 → 复制 → 粘进文档」，结果**导航栏、广告、相关推荐、评论区**一起搬了进来；
- 粘进 Word / 飞书之后字体忽大忽小，还得手动一页页删；
- 想要 Markdown，却只能一段段手动敲 `#` 和 `|`；
- 装过一些剪藏插件，要么要注册登录，要么要上传到云端，要么权限一大串。

**净抄只做一件事：把网页里真正属于「正文」的部分挑出来，转成你需要的格式，放进剪贴板。** 不登录、不联网、不上传。

## 三种格式，一键切换

| 格式 | 适合粘到 | 会保留什么 |
| --- | --- | --- |
| **富文本** | Word / 飞书文档 / Notion / 石墨 / 腾讯文档 | 标题层级、段落、列表、表格、引用、代码块、图片（带克制排版样式） |
| **Markdown** | Obsidian / 语雀 / Typora / GitHub / 微信公众号编辑器 | `#` 标题、`-` 列表、GFM 表格、``` 代码块（带语言标记）、`>` 引用、图片 |
| **纯文本** | 聊天框 / 邮件 / 终端 | 干净的文字，段落之间空一行 |

## 功能

- **正文识别**：给页面区块打分（段落长度、标点密度、class/id 语义），挑出真正的正文，自动剔除导航、侧边栏、相关推荐、评论区、分享栏、页脚。
- **弹窗预览**：点一下工具栏图标，先看提取效果和字数统计，再决定复制成什么格式。
- **三种触发方式**：弹窗按钮 · 页面右键菜单（富文本 / Markdown / 纯文本）· 快捷键 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>。
- **内容开关**：图片、链接、表格、标题都可以单独保留或去掉。
- **懒加载图片**：自动把 `data-src` / `data-original` 等真实地址还原到 `src`。
- **绝对链接**：相对路径自动补全为完整 URL，粘到别的文档里也不会失效。
- **零依赖、零构建**：纯原生 JS + HTML + CSS，改完刷新扩展就能用；核心逻辑有 8 组单元测试。
- **隐私友好**：只用 `activeTab` 按需注入，不申请 `<all_urls>`，不发送任何网络请求。

## 安装

### 方式一：下载压缩包（推荐）

1. 到 [Releases](https://github.com/6537xqy/cleancopy/releases) 下载最新版本的 `Source code (zip)` 并解压；
2. 打开 Chrome / Edge 的扩展页面：`chrome://extensions`；
3. 打开右上角「开发者模式」；
4. 点「加载已解压的扩展程序」，选择解压后的文件夹（里面有 `manifest.json` 的那一层）；
5. 把「净抄 CleanCopy」固定到工具栏即可。

### 方式二：从源码加载

```bash
git clone https://github.com/6537xqy/cleancopy.git
```

然后在 `chrome://extensions` → 开发者模式 → 加载已解压的扩展程序 → 选择 `cleancopy` 文件夹。

## 使用

| 操作 | 结果 |
| --- | --- |
| 点击工具栏图标 | 打开弹窗，预览正文，选择格式后点「复制正文」 |
| 页面右键 → 净抄 | 直接按指定格式复制正文，页面右下角会有提示 |
| <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> | 按「默认格式」一键复制（默认格式可在设置里改） |
| 扩展设置页 | 设置默认格式、是否保留图片 / 链接 / 表格 / 标题 |

> 小提示：浏览器内置页面（`chrome://`、扩展商店等）不允许扩展读取，遇到这类页面会给出提示，属于正常现象。

## 隐私

- **不联网**：扩展本身没有任何网络请求，也没有统计和埋点。
- **不上传**：网页内容只在你的浏览器里处理，直接写入系统剪贴板。
- **最小权限**：`activeTab`（点击时读取当前页）+ `scripting`（按需注入）+ `storage`（保存设置）+ `contextMenus`（右键菜单）+ `clipboardWrite`（写剪贴板）。没有 `<all_urls>`，也没有 `tabs` 权限。

## 工作原理

```
页面 DOM
  └─ readability.js   清洗噪声 → 区块打分 → 选出正文容器 → 精修（懒加载图片、空节点、高链接密度块）
       ├─ markdown.js     → GFM Markdown
       ├─ cleanhtml.js    → 干净富文本（白名单属性 + 少量内联样式）
       └─ plaintext.js    → 纯文本
  └─ content.js  写入剪贴板（Clipboard API，失败时回退 execCommand）并显示提示
```

- 打分规则：段落长度 ≥ 25 字符、标点数量、`article/main/content/post` 等 class/id 加分，`sidebar/comment/ad/footer` 等扣分，`<article>`/`<main>` 额外加分。
- 正文容器会合并得分相近的同级兄弟节点，避免「一页正文被拆成好几段」。
- 链接密度 > 60% 的区块会被当作导航剔除。

## 项目结构

```
cleancopy/
├── manifest.json            # MV3 清单
├── src/
│   ├── background.js        # 右键菜单、快捷键、按需注入
│   ├── content.js           # 页面内的提取与剪贴板写入
│   ├── popup.html/.css/.js  # 弹窗
│   ├── options.html/.css/.js# 设置页
│   └── core/
│       ├── readability.js   # 正文识别
│       ├── markdown.js      # DOM → Markdown
│       ├── cleanhtml.js     # DOM → 干净富文本
│       └── plaintext.js     # DOM → 纯文本
├── icons/                   # 16 / 32 / 48 / 128 图标
├── tests/                   # jsdom 单元测试 + 中英文示例页面
└── docs/                    # 截图与运营手册
```

## 开发与测试

```bash
npm install        # 只安装测试用的 jsdom
npm test           # node --test tests/run-tests.mjs
```

不需要打包工具：改完源码后在 `chrome://extensions` 点一下刷新按钮即可。

## Roadmap

- [ ] 只复制「选中区域」的正文
- [ ] 自动复制 / 自定义快捷键格式
- [ ] 图片转 Base64 内嵌（粘进不支持外链的编辑器）
- [ ] Firefox 版（`browser.*` 兼容层）
- [ ] 更多语言界面（目前支持中 / 英）

有想法欢迎开 [Issue](https://github.com/6537xqy/cleancopy/issues) 或直接提 PR 🌱

## 参与贡献

- 发现某类网页提取效果不好？欢迎在 Issue 里贴上网址（或脱敏后的 HTML 片段），附上期望结果；
- 新功能请先开 Issue 讨论，再提 PR；
- 提交前请跑一遍 `npm test`，并为新逻辑补上测试用例。

## License

[MIT](LICENSE) © 2026 6537xqy

如果这个小工具帮你省下了几次「删导航栏」的时间，欢迎点个 ⭐ **Star**，让更多人看到它～

---

## English

**CleanCopy** is a zero-dependency Chrome (Manifest V3) extension that copies the *article* of a web page — not the whole page — into Word, Feishu, Notion, or Markdown.

- **Smart article extraction**: scores blocks by paragraph length, punctuation density and class/id semantics; drops nav, sidebars, ads, related posts, comments and footers.
- **Three output formats**: rich text (for Word / Feishu / Notion), GFM Markdown (headings, lists, tables, fenced code), plain text.
- **Popup preview**, **context-menu** items and a **keyboard shortcut** (`Alt+Shift+C`).
- **Private by design**: no network requests, no analytics, no `<all_urls>` — only `activeTab` + on-demand injection.
- **Zero build step**: plain JS/HTML/CSS, with 8 jsdom unit tests (`npm test`).

### Install (from source)

```bash
git clone https://github.com/6537xqy/cleancopy.git
```

Open `chrome://extensions`, enable Developer mode, click "Load unpacked" and pick the `cleancopy` folder.

### License

[MIT](LICENSE). If CleanCopy saves you some copy-paste pain, a ⭐ star is much appreciated!
