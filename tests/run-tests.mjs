import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));

const readability = require('../src/core/readability.js');
const markdown = require('../src/core/markdown.js');
const cleanhtml = require('../src/core/cleanhtml.js');
const plaintext = require('../src/core/plaintext.js');

function load(name, url = 'https://example.com/blog/post') {
  const html = readFileSync(path.join(here, 'fixtures', name), 'utf8');
  const dom = new JSDOM(html, { url });
  return dom.window.document;
}

function run(name, options = {}) {
  const doc = load(name);
  const baseUrl = 'https://example.com/blog/post';
  const extracted = readability.extract(doc, { baseUrl });
  const opts = Object.assign({ keepImages: true, keepLinks: true, keepTables: true, baseUrl }, options);
  return {
    extracted,
    md: markdown.toMarkdown(extracted.content, opts),
    html: cleanhtml.toCleanHtml(extracted.content, opts),
    text: plaintext.toPlainText(extracted.content)
  };
}

test('英文文章：标题与统计', () => {
  const { extracted } = run('article-en.html');
  assert.equal(extracted.title, 'How to Keep Web Content Clean | Example Blog');
  assert.ok(extracted.stats.words > 200, `words=${extracted.stats.words}`);
  assert.ok(extracted.stats.minutes >= 1);
  assert.equal(extracted.stats.tables, 1);
  assert.equal(extracted.stats.codeBlocks, 1);
});

test('英文文章：正文保留，导航/侧栏/评论/相关推荐被剔除', () => {
  const { md } = run('article-en.html');
  assert.match(md, /## What makes a paragraph worth keeping/);
  assert.match(md, /The reason is simple/);
  assert.match(md, /\| Target \| Headings \| Tables \|/);
  assert.match(md, /\| Word \| Yes \| Yes \|/);
  assert.match(md, /```js\nfunction clean\(text\)/);
  assert.match(md, /- Long paragraphs with commas and periods are strong signals\./);
  assert.match(md, /> The best clipboard is the one that does not surprise you\./);
  assert.match(md, /!\[Paste flow diagram\]\(https:\/\/example\.com\/images\/paste-flow\.png\)/);

  assert.doesNotMatch(md, /Ten tips for a tidy inbox/, '侧边栏不应出现');
  assert.doesNotMatch(md, /Great article, thanks for sharing/, '评论不应出现');
  assert.doesNotMatch(md, /Read more about clipboards/, '相关推荐不应出现');
  assert.doesNotMatch(md, /© 2026 Example Blog/, '页脚不应出现');
});

test('中文文章：正文保留，分享栏/推荐/评论/页脚被剔除', () => {
  const { md, extracted } = run('article-zh.html');
  assert.match(md, /## 一、先找到真正的正文/);
  assert.match(md, /网页里真正有用的内容/);
  assert.match(md, /- 写周报、方案：用富文本/);
  assert.match(md, /\| 场景 \| 推荐格式 \|/);
  assert.match(md, /> 整理资料的目标不是把网页搬进文档/);
  assert.ok(extracted.stats.words > 250, `words=${extracted.stats.words}`);

  assert.doesNotMatch(md, /\[分享到微信\]/, '分享栏不应出现');
  assert.doesNotMatch(md, /如何整理你的收藏夹/, '推荐区不应出现');
  assert.doesNotMatch(md, /写得很好，已经收藏了/, '评论不应出现');
  assert.doesNotMatch(md, /版权所有/, '页脚不应出现');
});

test('干净富文本：去掉 class / 事件属性，保留语义与排版样式', () => {
  const { html } = run('article-en.html');
  assert.doesNotMatch(html, /class="post-content"/);
  assert.doesNotMatch(html, /onclick|onerror|javascript:/i);
  assert.match(html, /<h2 style="[^"]+">What makes a paragraph worth keeping<\/h2>/);
  assert.match(html, /<table style="[^"]*border-collapse:collapse/);
  assert.match(html, /<img[^>]+src="https:\/\/example\.com\/images\/paste-flow\.png"/);
  assert.match(html, /<pre style="[^"]+">/);
});

test('纯文本：结构清晰且不含标签', () => {
  const { text } = run('article-zh.html');
  assert.doesNotMatch(text, /<[a-z]/i);
  assert.match(text, /一、先找到真正的正文/);
  assert.match(text, /• 写周报、方案/);
  assert.match(text, /\n\n/);
});

test('选项：关闭图片 / 链接 / 表格', () => {
  const noImages = run('article-en.html', { keepImages: false });
  assert.doesNotMatch(noImages.md, /!\[/);
  assert.doesNotMatch(noImages.html, /<img/);

  const noLinks = run('article-en.html', { keepLinks: false });
  assert.doesNotMatch(noLinks.html, /<a /);

  // 单独用一段带链接的正文验证 Markdown 链接开关
  const linkDoc = new JSDOM(
    '<html><body><article class="post-content"><p>这是一段足够长的正文内容，用来测试链接开关是否生效，里面有一个 <a href="/doc">说明链接</a>，以及更多用来让算法识别为正文的文字说明。</p></article></body></html>',
    { url: 'https://example.com/p' }
  ).window.document;
  const linkContent = readability.extract(linkDoc, { baseUrl: 'https://example.com/p' }).content;
  const withLinks = markdown.toMarkdown(linkContent, { baseUrl: 'https://example.com/p' });
  const withoutLinks = markdown.toMarkdown(linkContent, { baseUrl: 'https://example.com/p', keepLinks: false });
  assert.match(withLinks, /\[说明链接\]\(https:\/\/example\.com\/doc\)/);
  assert.doesNotMatch(withoutLinks, /example\.com\/doc/);
  assert.match(withoutLinks, /说明链接/);

  const noTables = run('article-en.html', { keepTables: false });
  assert.doesNotMatch(noTables.md, /\| Target \|/);
  assert.doesNotMatch(noTables.html, /<table/);
});

test('Markdown 转义与 URL 解析', () => {
  const { escapeText, resolveUrl } = markdown._internals;
  assert.equal(escapeText('a *b* [c]'), 'a \\*b\\* \\[c\\]');
  assert.equal(resolveUrl('/a/b', 'https://example.com/x/y'), 'https://example.com/a/b');
  assert.equal(resolveUrl('javascript:alert(1)', 'https://example.com'), '');
  assert.equal(resolveUrl('mailto:a@b.com', 'https://example.com'), 'mailto:a@b.com');
});

test('极端页面不会崩：空文档 / 纯 div 文本', () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div><div><div>只有一句话。</div></div></div></body></html>', { url: 'https://example.com' });
  const extracted = readability.extract(dom.window.document, {});
  assert.ok(extracted.content);
  const md = markdown.toMarkdown(extracted.content, { baseUrl: 'https://example.com' });
  assert.match(md, /只有一句话。/);
});
