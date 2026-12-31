# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)，所有值得注意的改动都会记录在这里。

## [1.0.0] - 2026-12-31

第一个可用版本 🎉

### 新增

- 正文识别引擎（`src/core/readability.js`）：区块打分 + 同级合并 + 精修，自动剔除导航、侧边栏、广告、相关推荐、评论区、分享栏与页脚
- 三种输出格式：富文本（Word / 飞书 / Notion）、GFM Markdown、纯文本
- 弹窗预览：标题、站点、字数 / 阅读时长 / 图片 / 表格 / 代码块统计，三种格式一键切换
- 右键菜单三项：复制为富文本 / Markdown / 纯文本
- 快捷键 `Alt+Shift+C`：按默认格式一键复制
- 设置页：默认格式、保留图片 / 链接 / 表格 / 标题
- 懒加载图片还原（`data-src` / `data-original` / `data-actualsrc` / `data-lazy-src`）
- 相对链接自动补全为绝对地址
- 页面内复制结果轻提示
- 中 / 英界面文案
- 8 组 jsdom 单元测试（中英文示例页面）

### 隐私

- 不发起任何网络请求，不收集任何数据
- 仅使用 `activeTab` 按需注入，不申请 `<all_urls>`

[1.0.0]: https://github.com/6537xqy/cleancopy/releases/tag/v1.0.0
