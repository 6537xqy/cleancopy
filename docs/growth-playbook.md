# 涨星与标签运营手册

> 这份手册回答一个问题：**一个刚发布的开源插件，怎么拿到更多 GitHub 标签（Topics / Labels / Tags）和 Star？**
> 先说结论：标签决定「能不能被搜到」，Star 决定「别人愿不愿意点」。前者是 SEO，后者是产品 + 分发。

---

## 一、先分清三种「标签」

| 类型 | 在哪设置 | 上限 | 作用 |
| --- | --- | --- | --- |
| **Topics（主题标签）** | 仓库首页右上角 ⚙ → Topics | 20 个 | GitHub 搜索和「Explore by topic」的入口，**最影响曝光** |
| **Labels（Issue 标签）** | Issues → Labels | 不限 | 让项目看起来成熟、方便社区提 Issue / PR |
| **Tags（版本标签）** | Releases / `git tag` | 不限 | 版本管理，配合 Release 才有人敢下载 |

三者都能「变多」，但只有 Topics 和 Star 直接相关，所以先把它用满。

---

## 二、Topics：20 个位置一个都别浪费

规则：**小写、用连字符、不带 `#`、不要堆砌无关词**。结构建议：

```
3–4 个「它是什么」   chrome-extension  manifest-v3  browser-extension  javascript
3–4 个「解决什么」   clipboard  copy-paste  web-clipper  readability
3–4 个「给谁用」     productivity  productivity-tools  note-taking  knowledge-management
3–4 个「粘到哪」     markdown  word  notion  feishu  obsidian
2–3 个「同类对比词」 web-scraper  content-extraction  text-extraction
1–2 个「长尾场景」   chinese  writing-tools
```

**本项目已设置的 20 个 Topics：**

`chrome-extension` `browser-extension` `manifest-v3` `javascript` `clipboard` `copy-paste`
`web-clipper` `readability` `content-extraction` `productivity` `productivity-tools`
`note-taking` `knowledge-management` `markdown` `word` `notion` `feishu` `obsidian`
`chinese` `text-extraction`

挑词的小技巧：

1. 去 GitHub 搜同类项目，看它们的 Topics 里哪些词条下有几百个仓库（说明有人逛），又不会大到被淹没；
2. 用 `github.com/topics/<词>` 看看该词下排名前几的项目星数，判断竞争度；
3. 每 1–2 个月按搜索量替换 2–3 个冷门词，观察 30 天内的流量变化（仓库 Insights → Traffic → Referring sites 里能看到 `github.com/topics/...`）。

---

## 三、Labels：让仓库看起来「有人维护」

新建仓库默认只有 9 个标签，建议扩到 14–16 个，形成体系：

| 分组 | 标签 | 颜色建议 |
| --- | --- | --- |
| 类型 | `bug` `enhancement` `documentation` `question` | 红 / 蓝 / 青 / 紫 |
| 状态 | `good first issue` `help wanted` `duplicate` `invalid` `wontfix` | 绿 / 黄 / 灰 |
| 优先级 | `priority: high` `priority: low` | 橙 / 浅橙 |
| 适配 | `site: wechat` `site: zhihu` `site: notion` | 蓝紫 |
| 其他 | `needs-repro` `needs-info` `stale` `release` | 灰 |

要点：

- 颜色别全用默认灰，视觉上「有设计感」；
- 建好之后在 Issue 里真的用起来（比如给「某网站提取效果差」打 `site: xxx`），标签数量才有意义；
- `good first issue` + `help wanted` 是新人 PR 的入口，比空标签更能带来 Star。

---

## 四、Tags & Releases：把版本标签变成信任状

- 从 `v1.0.0` 开始，**每个 Release 一个 tag**（语义化版本：`v1.0.0`、`v1.1.0`、`v1.1.1`）；
- Release 说明写「改了什么 / 怎么升级 / 已知问题」，不要只写「update」；
- 重大版本可以加 `v1.0.0-beta.1` 预发布标签，制造一次更新动态；
- 每次发版都会出现在关注者的动态流里，等于一次免费曝光。

---

## 五、README：Star 的转化率全在这里

1. **首屏 5 秒**：一句话说清「给谁、解决什么、怎么用」，配一张真实截图（本项目：`docs/popup.svg`）；
2. **徽章**：版本、Star、License、Manifest V3、零依赖、PRs welcome —— 都是信任信号；
3. **对比表**：把「三种格式 / 适合粘到哪」做成表格，用户一眼知道自己需不需要；
4. **30 秒安装**：步骤编号，别让人读三屏才装上；
5. **隐私声明**：扩展类项目最容易被问「你是不是在偷我数据」，把「不联网、不上传、最小权限」写在显眼位置；
6. **中英双语**：中文用户 + 英文用户都能读，覆盖两个搜索词池；
7. **Roadmap + 贡献入口**：让人知道「这个项目还活着，我也可以参与」。

---

## 六、分发渠道：Star 不会自己来

按性价比排序，建议一周内依次做完：

1. **V2EX**（分享创造节点）：标题用「我做了个 XXX，用来解决 YYY」，正文讲痛点 + 截图 + 安装方式；
2. **少数派 / 小众软件**：适合「效率工具」类投稿，被收录后长尾流量很稳；
3. **掘金 / 知乎 / 小红书**：发「网页复制到 Word 总是带一堆导航栏？我写了个插件」，配前后对比图；
4. **Reddit**：`r/coolgithubprojects`、`r/InternetIsBeautiful`、`r/webdev`（注意各版规则，别硬广）；
5. **Show HN**（Hacker News）：标题 `Show HN: CleanCopy – Copy just the article from any page`；
6. **Product Hunt**：准备好图标、截图、30 字简介，选周二 / 周三发布；
7. **Awesome Lists**：给 `awesome-chrome-extensions`、`awesome-productivity` 等仓库提 PR 收录自己 —— 这类 PR 通过率不低，而且是长期被动流量；
8. **Chrome Web Store 上架**：上架后把商店链接写进 README 的 Homepage，商店本身也是搜索入口。

发帖小贴士：

- 标题写「用户能得到什么」，不要写「我写了一个插件」；
- 配一张**前后对比图**（复制前：一堆导航；复制后：干净正文）转化率最高；
- 每个渠道的评论区都认真回，前 24 小时的互动决定算法推不推。

---

## 七、发布节奏（前 30 天）

| 时间 | 动作 |
| --- | --- |
| 第 1 天 | 发 v1.0.0 + Release Notes；V2EX、小红书首发 |
| 第 3 天 | 投稿少数派 / 掘金长文（把「怎么实现正文识别」写成技术文，文末放仓库链接） |
| 第 7 天 | Reddit / Show HN；给 2–3 个 awesome list 提 PR |
| 第 14 天 | 根据 Issue 修 2–3 个网站适配，发 v1.1.0，更新帖子「已支持 XX 网站」 |
| 第 30 天 | 复盘：Insights → Traffic 看来源占比，保留有效渠道，换掉无效 Topics |

---

## 八、别做的事

- ❌ 买 Star / 互赞群 —— GitHub 会清理，且会毁掉项目信誉；
- ❌ Topics 堆满无关热词（如 `ai`、`machine-learning`）—— 会被举报，也拉低转化；
- ❌ 只发链接不说话 —— 社区更愿意点「有故事」的帖子；
- ❌ 拿到 Star 就停更 —— 三个月不更新，Star 会变成「已归档」的印象。

---

## 九、本项目当前进度

- [x] 20 个 Topics 已设置
- [x] 19 个 Issue Labels 已建好
- [x] `v1.0.0` Release + Tag
- [x] README 首屏截图 + 徽章 + 中英双语
- [x] MIT License / CHANGELOG / PRIVACY
- [x] GitHub Actions 自动跑单元测试（已结绿）
- [ ] Chrome Web Store 上架（需要开发者账号，$5）
- [ ] 投稿渠道（V2EX / 少数派 / Reddit …）
