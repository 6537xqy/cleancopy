/*!
 * CleanCopy · 净抄 — background.js (MV3 service worker)
 * 负责：右键菜单、快捷键、按需注入采集脚本。
 */
'use strict';

const CORE_FILES = [
  'src/core/readability.js',
  'src/core/markdown.js',
  'src/core/cleanhtml.js',
  'src/core/plaintext.js',
  'src/content.js'
];

const DEFAULTS = {
  mode: 'rich',
  keepImages: true,
  keepLinks: true,
  keepTables: true,
  includeTitle: true
};

const MENUS = [
  { id: 'cc-copy-rich', title: '净抄：复制正文为富文本（Word / 飞书）', mode: 'rich' },
  { id: 'cc-copy-markdown', title: '净抄：复制正文为 Markdown', mode: 'markdown' },
  { id: 'cc-copy-text', title: '净抄：复制正文为纯文本', mode: 'text' }
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(DEFAULTS, (items) => {
    chrome.storage.local.set(Object.assign({}, DEFAULTS, items || {}));
  });
  chrome.contextMenus.removeAll(() => {
    MENUS.forEach((m) => {
      chrome.contextMenus.create({ id: m.id, title: m.title, contexts: ['page', 'selection', 'action'] });
    });
  });
});

async function injectAndSend(tabId, message) {
  await chrome.scripting.executeScript({ target: { tabId }, files: CORE_FILES });
  return chrome.tabs.sendMessage(tabId, message);
}

async function copyInTab(tabId, mode) {
  try {
    await injectAndSend(tabId, { type: 'CC_PING' });
    const res = await chrome.tabs.sendMessage(tabId, { type: 'CC_COPY', mode });
    return res;
  } catch (err) {
    console.warn('[CleanCopy] 复制失败：', err);
    return { ok: false, error: String(err) };
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab || !tab.id) return;
  const menu = MENUS.find((m) => m.id === info.menuItemId);
  if (!menu) return;
  copyInTab(tab.id, menu.mode);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'copy-default') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  const { mode } = await chrome.storage.local.get({ mode: DEFAULTS.mode });
  copyInTab(tab.id, mode);
});
