/*!
 * CleanCopy · 净抄 — content.js
 * 运行在页面里的"采集器"：提取正文 → 生成三种格式 → 写剪贴板 / 返回给 popup。
 */
(function () {
  'use strict';

  if (window.__cleancopyReady) return;
  window.__cleancopyReady = true;

  var DEFAULTS = {
    mode: 'rich',        // rich | markdown | text
    keepImages: true,
    keepLinks: true,
    keepTables: true,
    includeTitle: true
  };

  var MODE_LABEL = { rich: '富文本', markdown: 'Markdown', text: '纯文本' };

  function loadSettings() {
    return new Promise(function (resolve) {
      try {
        chrome.storage.local.get(DEFAULTS, function (items) {
          resolve(Object.assign({}, DEFAULTS, items || {}));
        });
      } catch (e) {
        resolve(Object.assign({}, DEFAULTS));
      }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>\"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function build(settings) {
    var core = window.CleanCopy;
    if (!core || !core.readability) throw new Error('提取模块未加载');

    var baseUrl = location.href;
    var extracted = core.readability.extract(document, { baseUrl: baseUrl });
    var opts = {
      keepImages: settings.keepImages !== false,
      keepLinks: settings.keepLinks !== false,
      keepTables: settings.keepTables !== false,
      baseUrl: baseUrl
    };

    var title = (extracted.title || document.title || '').replace(/\s+/g, ' ').trim();
    var markdown = core.markdown.toMarkdown(extracted.content, opts);
    var html = core.cleanhtml.toCleanHtml(extracted.content, opts);
    var text = core.plaintext.toPlainText(extracted.content);

    if (settings.includeTitle && title) {
      markdown = '# ' + title + '\n\n' + markdown;
      text = title + '\n\n' + text;
      var h1 = '<h1 style="font-size:24px;font-weight:700;line-height:1.4;margin:0 0 14px;">' + escapeHtml(title) + '</h1>';
      var idx = html.indexOf('>');
      if (idx > 0) html = html.slice(0, idx + 1) + h1 + html.slice(idx + 1);
    }

    return {
      title: title,
      url: baseUrl,
      siteName: extracted.siteName || '',
      stats: extracted.stats,
      markdown: markdown,
      html: html,
      text: text
    };
  }

  /* ---------- 写剪贴板 ---------- */

  function legacyCopyHtml(html, text) {
    var holder = document.createElement('div');
    holder.setAttribute('contenteditable', 'true');
    holder.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;white-space:normal;';
    holder.innerHTML = html;
    document.body.appendChild(holder);
    var ok = false;
    try {
      var range = document.createRange();
      range.selectNodeContents(holder);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      ok = document.execCommand('copy');
      sel.removeAllRanges();
    } catch (e) { ok = false; }
    holder.remove();
    if (!ok) return legacyCopyText(text);
    return true;
  }

  function legacyCopyText(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  async function writeClipboard(data, mode) {
    var plain = mode === 'markdown' ? data.markdown : mode === 'text' ? data.text : data.text;
    try {
      if (mode === 'rich' && navigator.clipboard && window.ClipboardItem) {
        var item = new ClipboardItem({
          'text/html': new Blob([data.html], { type: 'text/html' }),
          'text/plain': new Blob([data.text], { type: 'text/plain' })
        });
        await navigator.clipboard.write([item]);
        return true;
      }
      if (mode !== 'rich' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(plain);
        return true;
      }
    } catch (e) { /* 走兜底方案 */ }

    if (mode === 'rich') return legacyCopyHtml(data.html, data.text);
    return legacyCopyText(plain);
  }

  /* ---------- 页面提示 ---------- */

  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById('cleancopy-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cleancopy-toast';
      el.style.cssText = [
        'position:fixed', 'right:20px', 'bottom:20px', 'z-index:2147483647',
        'padding:10px 16px', 'border-radius:10px', 'font-size:13px', 'line-height:1.5',
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
        'color:#fff', 'background:rgba(28,32,40,.92)', 'box-shadow:0 6px 20px rgba(0,0,0,.18)',
        'opacity:0', 'transform:translateY(6px)', 'transition:opacity .18s,transform .18s',
        'pointer-events:none', 'max-width:280px'
      ].join(';');
      document.documentElement.appendChild(el);
    }
    el.textContent = message;
    requestAnimationFrame(function () {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
    }, 1800);
  }

  /* ---------- 消息通道 ---------- */

  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg || !msg.type) return;

    if (msg.type === 'CC_PING') {
      sendResponse({ ok: true, ready: true });
      return;
    }

    if (msg.type === 'CC_EXTRACT') {
      loadSettings().then(function (settings) {
        try {
          var data = build(settings);
          sendResponse({ ok: true, data: data, settings: settings });
        } catch (err) {
          sendResponse({ ok: false, error: String(err && err.message || err) });
        }
      });
      return true;
    }

    if (msg.type === 'CC_COPY') {
      loadSettings().then(function (settings) {
        var mode = msg.mode || settings.mode;
        try {
          var data = build(settings);
          writeClipboard(data, mode).then(function (ok) {
            toast(ok ? '已复制为' + MODE_LABEL[mode] + ' ✓' : '复制失败，请再试一次');
            sendResponse({ ok: ok, mode: mode, title: data.title, stats: data.stats });
          });
        } catch (err) {
          toast('这个页面没找到正文内容');
          sendResponse({ ok: false, error: String(err && err.message || err) });
        }
      });
      return true;
    }
  });
})();
