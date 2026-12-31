/*!
 * CleanCopy · 净抄 — popup.js
 */
'use strict';

const CORE_FILES = [
  'src/core/readability.js',
  'src/core/markdown.js',
  'src/core/cleanhtml.js',
  'src/core/plaintext.js',
  'src/content.js'
];

const $ = (sel) => document.querySelector(sel);

const I18N = {
  zh: {
    loading: '正在提取正文…',
    errorDefault: '这个页面暂时读不了呢',
    errorHint: '试试普通网页（http / https），浏览器内置页面是不允许扩展读取的哦。',
    errorEmpty: '这一页好像没有找到正文内容呢',
    copy: '复制正文',
    copied: '已复制 ✓',
    copyFail: '复制失败了，再试一次呀',
    words: (n) => `${n} 字`,
    minutes: (n) => `约 ${n} 分钟`,
    images: (n) => `${n} 张图`,
    tables: (n) => `${n} 个表格`,
    code: (n) => `${n} 段代码`,
    modes: { rich: '富文本', markdown: 'Markdown', text: '纯文本' }
  },
  en: {
    loading: 'Extracting the article…',
    errorDefault: "Can't read this page",
    errorHint: 'Try a normal web page (http / https). Browser internal pages are off-limits for extensions.',
    errorEmpty: 'No article content found on this page',
    copy: 'Copy article',
    copied: 'Copied ✓',
    copyFail: 'Copy failed, please try again',
    words: (n) => `${n} words`,
    minutes: (n) => `~${n} min read`,
    images: (n) => `${n} images`,
    tables: (n) => `${n} tables`,
    code: (n) => `${n} code blocks`,
    modes: { rich: 'Rich text', markdown: 'Markdown', text: 'Plain text' }
  }
};

const LANG = (navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en';
const T = I18N[LANG];

const state = { data: null, mode: 'rich', tab: null, busy: false };

/* ---------- 基础工具 ---------- */

function sendMessage(tabId, message) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, message, (res) => {
      if (chrome.runtime.lastError) resolve(null);
      else resolve(res);
    });
  });
}

async function ensureInjected(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: CORE_FILES });
    return true;
  } catch (err) {
    return false;
  }
}

function show(id) {
  ['loading', 'error', 'result'].forEach((key) => {
    document.getElementById(key).classList.toggle('hidden', key !== id);
  });
}

/* ---------- 渲染 ---------- */

function renderStats(stats) {
  const ul = $('#stats');
  ul.innerHTML = '';
  const chips = [T.words(stats.words), T.minutes(stats.minutes)];
  if (stats.images) chips.push(T.images(stats.images));
  if (stats.tables) chips.push(T.tables(stats.tables));
  if (stats.codeBlocks) chips.push(T.code(stats.codeBlocks));
  chips.forEach((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    ul.appendChild(li);
  });
}

function renderPreview() {
  const preview = $('#preview');
  const data = state.data;
  if (!data) return;
  if (state.mode === 'rich') {
    preview.classList.add('rich');
    preview.innerHTML = data.html;
  } else {
    preview.classList.remove('rich');
    preview.textContent = state.mode === 'markdown' ? data.markdown : data.text;
  }
  preview.scrollTop = 0;
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  renderPreview();
}

function render(data) {
  state.data = data;
  $('#doc-title').textContent = data.title || '(无标题)';
  let site = data.siteName || '';
  try { site = site || new URL(data.url).hostname; } catch (e) { /* ignore */ }
  $('#doc-site').textContent = site;
  renderStats(data.stats);
  show('result');
  setMode(state.mode);
}

function renderError(text, hint) {
  $('#error-text').textContent = text || T.errorDefault;
  document.querySelector('#error .hint').textContent = hint || T.errorHint;
  show('error');
}

/* ---------- 复制 ---------- */

async function copyCurrent() {
  if (!state.data || state.busy) return;
  state.busy = true;
  const btn = $('#copy');
  const data = state.data;
  try {
    if (state.mode === 'rich') {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([data.html], { type: 'text/html' }),
        'text/plain': new Blob([data.text], { type: 'text/plain' })
      })]);
    } else {
      await navigator.clipboard.writeText(state.mode === 'markdown' ? data.markdown : data.text);
    }
    btn.textContent = T.copied;
    btn.classList.add('done');
    setTimeout(() => { btn.textContent = T.copy; btn.classList.remove('done'); }, 1600);
  } catch (err) {
    btn.textContent = T.copyFail;
    setTimeout(() => { btn.textContent = T.copy; }, 1800);
  } finally {
    state.busy = false;
  }
}

/* ---------- 启动 ---------- */

async function init() {
  // 文案本地化
  document.querySelector('.footnote').innerHTML = LANG === 'zh'
    ? '右键菜单或 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> 也能一键复制'
    : 'Right-click menu or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> works too';
  $('#copy').textContent = T.copy;
  document.querySelectorAll('.seg-btn').forEach((btn) => { btn.textContent = T.modes[btn.dataset.mode]; });

  const { mode: savedMode } = await chrome.storage.local.get({ mode: 'rich' });
  state.mode = savedMode;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  state.tab = tab;

  if (!tab || !tab.id || !/^(https?|file):/i.test(tab.url || '')) {
    renderError(T.errorDefault, T.errorHint);
    return;
  }

  show('loading');
  const injected = await ensureInjected(tab.id);
  if (!injected) { renderError(); return; }

  const res = await sendMessage(tab.id, { type: 'CC_EXTRACT' });
  if (!res || !res.ok) { renderError(res && res.error ? res.error : T.errorDefault); return; }
  if (!res.data || !res.data.stats || !res.data.stats.words) { renderError(T.errorEmpty, T.errorHint); return; }

  render(res.data);
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  $('#copy').addEventListener('click', copyCurrent);
  $('#open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
  init().catch((err) => renderError(String(err && err.message || err)));
});
