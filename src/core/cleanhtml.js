/*!
 * CleanCopy · 净抄 — cleanhtml.js
 * 生成可以直接粘进 Word / 飞书 / Notion / 石墨 的"干净富文本"：
 * 去掉 class、id、内联样式，只保留语义标签，并加一点克制的排版样式。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CleanCopy = root.CleanCopy || {};
  root.CleanCopy.cleanhtml = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var KEEP = {
    a: ['href', 'title'],
    img: ['src', 'alt', 'title'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan'],
    ol: ['start'],
    code: ['class']
  };

  var STYLES = {
    h1: 'font-size:22px;font-weight:700;line-height:1.4;margin:18px 0 10px;',
    h2: 'font-size:19px;font-weight:700;line-height:1.4;margin:16px 0 8px;',
    h3: 'font-size:17px;font-weight:700;line-height:1.4;margin:14px 0 6px;',
    h4: 'font-size:15px;font-weight:700;line-height:1.4;margin:12px 0 6px;',
    h5: 'font-size:14px;font-weight:700;line-height:1.4;margin:12px 0 6px;',
    h6: 'font-size:13px;font-weight:700;line-height:1.4;margin:12px 0 6px;',
    p: 'font-size:15px;line-height:1.75;margin:0 0 10px;',
    blockquote: 'margin:10px 0;padding:6px 12px;border-left:3px solid #c8ccd4;color:#555;',
    pre: 'margin:10px 0;padding:10px 12px;background:#f4f5f7;border-radius:6px;font-size:13px;line-height:1.6;white-space:pre-wrap;',
    code: 'font-family:Consolas,Menlo,monospace;font-size:13px;',
    table: 'border-collapse:collapse;margin:10px 0;width:100%;',
    th: 'border:1px solid #d0d4dc;padding:6px 8px;background:#f4f5f7;font-weight:600;text-align:left;',
    td: 'border:1px solid #d0d4dc;padding:6px 8px;',
    li: 'font-size:15px;line-height:1.75;margin:0 0 4px;',
    img: 'max-width:100%;height:auto;'
  };

  function resolveUrl(href, baseUrl) {
    if (!href) return '';
    href = String(href).trim();
    if (!href || /^(javascript|vbscript):/i.test(href)) return '';
    if (/^(data:|mailto:|tel:|#)/i.test(href)) return href;
    try { return new URL(href, baseUrl || undefined).href; } catch (e) { return href; }
  }

  function toCleanHtml(root, options) {
    var opts = Object.assign({ keepImages: true, keepLinks: true, keepTables: true, baseUrl: '' }, options || {});
    var clone = root.cloneNode(true);

    if (!opts.keepImages) {
      Array.prototype.slice.call(clone.querySelectorAll('img')).forEach(function (img) {
        if (img.parentNode) img.parentNode.removeChild(img);
      });
    }
    if (!opts.keepLinks) {
      Array.prototype.slice.call(clone.querySelectorAll('a')).forEach(function (a) {
        var text = a.ownerDocument.createTextNode(a.textContent || '');
        if (a.parentNode) a.parentNode.replaceChild(text, a);
      });
    }
    if (!opts.keepTables) {
      Array.prototype.slice.call(clone.querySelectorAll('table')).forEach(function (t) {
        if (t.parentNode) t.parentNode.removeChild(t);
      });
    }

    var all = clone.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var tag = el.tagName.toLowerCase();
      var keep = KEEP[tag] || [];
      Array.prototype.slice.call(el.attributes || []).forEach(function (attr) {
        var name = attr.name.toLowerCase();
        if (keep.indexOf(name) === -1) el.removeAttribute(attr.name);
      });

      if (tag === 'a') {
        var href = resolveUrl(el.getAttribute('href'), opts.baseUrl);
        if (href) el.setAttribute('href', href); else el.removeAttribute('href');
      }
      if (tag === 'img') {
        var src = resolveUrl(el.getAttribute('src'), opts.baseUrl);
        if (src) el.setAttribute('src', src); else if (el.parentNode) { el.parentNode.removeChild(el); continue; }
      }
      if (tag === 'code') {
        var cls = el.getAttribute('class') || '';
        if (!/^language-[a-z0-9+#]+$/i.test(cls)) el.removeAttribute('class');
      }
      if (STYLES[tag] && !(tag === 'code' && el.closest && el.closest('pre'))) {
        el.setAttribute('style', STYLES[tag]);
      }
    }

    var wrapper = clone.ownerDocument.createElement('div');
    wrapper.setAttribute('style', 'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#1f2328;');
    while (clone.firstChild) wrapper.appendChild(clone.firstChild);
    return wrapper.outerHTML;
  }

  return { toCleanHtml: toCleanHtml };
});
