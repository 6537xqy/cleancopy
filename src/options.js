/*!
 * CleanCopy · 净抄 — options.js
 */
'use strict';

const DEFAULTS = {
  mode: 'rich',
  keepImages: true,
  keepLinks: true,
  keepTables: true,
  includeTitle: true
};

const BOOLEAN_KEYS = ['keepImages', 'keepLinks', 'keepTables', 'includeTitle'];

async function load() {
  const items = await chrome.storage.local.get(DEFAULTS);
  const settings = Object.assign({}, DEFAULTS, items);
  document.querySelectorAll('input[name="mode"]').forEach((el) => {
    el.checked = el.value === settings.mode;
  });
  BOOLEAN_KEYS.forEach((key) => {
    document.getElementById(key).checked = settings[key] !== false;
  });
}

async function save() {
  const modeEl = document.querySelector('input[name="mode"]:checked');
  const settings = { mode: modeEl ? modeEl.value : DEFAULTS.mode };
  BOOLEAN_KEYS.forEach((key) => { settings[key] = document.getElementById(key).checked; });
  await chrome.storage.local.set(settings);
  const status = document.getElementById('status');
  status.textContent = '已保存 ✓';
  setTimeout(() => { status.textContent = ''; }, 1800);
}

document.addEventListener('DOMContentLoaded', () => {
  load();
  document.getElementById('save').addEventListener('click', save);
  document.getElementById('shortcut').addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });
});
