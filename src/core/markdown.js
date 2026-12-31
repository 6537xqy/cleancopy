/*!
 * CleanCopy · 净抄 — markdown.js
 * 把提取出的正文 DOM 转成干净的 Markdown（标题、列表、表格、代码块、引用、图片）。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CleanCopy = root.CleanCopy || {};
  root.CleanCopy.markdown = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var BLOCK_TAGS = {
    P: 1, DIV: 1, SECTION: 1, ARTICLE: 1, MAIN: 1, HEADER: 1, FOOTER: 1,
    FIGURE: 1, FIGCAPTION: 1, DL: 1, DT: 1, DD: 1, TABLE: 1, UL: 1, OL: 1,
    BLOCKQUOTE: 1, PRE: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, HR: 1
  };

  function resolveUrl(href, baseUrl) {
    if (!href) return '';
    href = String(href).trim();
    if (!href || /^(javascript|vbscript):/i.test(href)) return '';
    if (/^(data:|mailto:|tel:|#)/i.test(href)) return href;
    try {
      return new URL(href, baseUrl || undefined).href;
    } catch (e) {
      return href;
    }
  }

  function escapeText(text) {
    return text
      .replace(/([\\`*_{}\[\]])/g, '\\$1')
      .replace(/^(\s*)([#>+-])(\s)/gm, '$1\\$2$3')
      .replace(/^(\s*)(\d+)\.(\s)/gm, '$1$2\\.$3');
  }

  function collapse(text) {
    return text.replace(/[\t\r\n]+/g, ' ').replace(/\u00a0/g, ' ').replace(/ {2,}/g, ' ');
  }

  function rawText(node) {
    return (node.textContent || '').replace(/\u00a0/g, ' ');
  }

  /* ---------- 行内 ---------- */

  function inline(node, ctx) {
    var out = '';
    var children = node.childNodes;
    for (var i = 0; i < children.length; i++) out += inlineNode(children[i], ctx);
    return out;
  }

  function inlineNode(node, ctx) {
    if (node.nodeType === 3) {
      var t = collapse(node.nodeValue || '');
      if (!t.trim()) return t.indexOf(' ') >= 0 ? ' ' : '';
      return escapeText(t);
    }
    if (node.nodeType !== 1) return '';

    var tag = node.tagName;
    var opts = ctx.options;

    switch (tag) {
      case 'BR': return '  \n';
      case 'STRONG': case 'B': {
        var b = inline(node, ctx).trim();
        return b ? '**' + b + '**' : '';
      }
      case 'EM': case 'I': {
        var e = inline(node, ctx).trim();
        return e ? '*' + e + '*' : '';
      }
      case 'DEL': case 'S': case 'STRIKE': {
        var d = inline(node, ctx).trim();
        return d ? '~~' + d + '~~' : '';
      }
      case 'CODE': {
        var code = rawText(node).replace(/\n/g, ' ').trim();
        if (!code) return '';
        var ticks = code.indexOf('`') >= 0 ? '``' : '`';
        return ticks + (code.indexOf('`') >= 0 ? ' ' + code + ' ' : code) + ticks;
      }
      case 'A': {
        var text = inline(node, ctx).replace(/\s+/g, ' ').trim();
        var href = opts.keepLinks ? resolveUrl(node.getAttribute('href'), ctx.baseUrl) : '';
        if (!href) return text;
        if (!text) text = href;
        if (text === href) return '<' + href + '>';
        return '[' + text + '](' + href.replace(/\)/g, '%29') + ')';
      }
      case 'IMG': {
        if (!opts.keepImages) return '';
        var src = resolveUrl(node.getAttribute('src'), ctx.baseUrl);
        if (!src) return '';
        var alt = (node.getAttribute('alt') || '').replace(/[\[\]]/g, ' ').trim();
        return '![' + alt + '](' + src.replace(/\)/g, '%29') + ')';
      }
      case 'SUP': case 'SUB': case 'SMALL': case 'MARK': case 'U': case 'ABBR': case 'SPAN': case 'FONT':
        return inline(node, ctx);
      default:
        if (BLOCK_TAGS[tag]) return '\n\n' + inline(node, ctx) + '\n\n';
        return inline(node, ctx);
    }
  }

  /* ---------- 块级 ---------- */

  function block(node, ctx) {
    var out = '';
    var children = node.childNodes;
    for (var i = 0; i < children.length; i++) out += blockNode(children[i], ctx);
    return out;
  }

  function blockNode(node, ctx) {
    if (node.nodeType === 3) return collapse(node.nodeValue || '');
    if (node.nodeType !== 1) return '';

    var tag = node.tagName;
    var opts = ctx.options;

    if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4' || tag === 'H5' || tag === 'H6') {
      var level = parseInt(tag.charAt(1), 10);
      var heading = inline(node, ctx).replace(/\s+/g, ' ').trim();
      return heading ? '\n\n' + repeat('#', level) + ' ' + heading + '\n\n' : '';
    }

    switch (tag) {
      case 'P':
        return '\n\n' + inline(node, ctx).replace(/^\s+|\s+$/g, '') + '\n\n';
      case 'HR':
        return '\n\n---\n\n';
      case 'BR':
        return '\n';
      case 'PRE':
        return '\n\n' + codeBlock(node) + '\n\n';
      case 'BLOCKQUOTE': {
        var inner = block(node, ctx).replace(/^[\s\n]+|[\s\n]+$/g, '');
        if (!inner) return '';
        var quoted = inner.split('\n').map(function (line) { return line ? '> ' + line : '>'; }).join('\n');
        return '\n\n' + quoted + '\n\n';
      }
      case 'UL':
        return renderList(node, ctx, false, 0);
      case 'OL':
        return renderList(node, ctx, true, 0);
      case 'TABLE':
        if (!opts.keepTables) return '\n\n' + block(node, ctx).trim() + '\n\n';
        return '\n\n' + renderTable(node, ctx) + '\n\n';
      case 'FIGURE': {
        var body = block(node, ctx).replace(/^\n+|\n+$/g, '');
        return body ? '\n\n' + body + '\n\n' : '';
      }
      case 'FIGCAPTION': {
        var cap = inline(node, ctx).trim();
        return cap ? '\n\n*' + cap + '*\n\n' : '';
      }
      case 'DT': {
        var dt = inline(node, ctx).trim();
        return dt ? '\n\n**' + dt + '**\n\n' : '';
      }
      case 'DD':
        return '\n\n' + inline(node, ctx).trim() + '\n\n';
      case 'IMG':
        return '\n\n' + inlineNode(node, ctx) + '\n\n';
      default:
        if (BLOCK_TAGS[tag]) {
          var content = block(node, ctx);
          return content ? '\n\n' + content.replace(/^\n+|\n+$/g, '') + '\n\n' : '';
        }
        return inlineNode(node, ctx);
    }
  }

  function codeBlock(pre) {
    var codeEl = pre.querySelector('code') || pre;
    var lang = '';
    var cls = (codeEl.getAttribute('class') || '') + ' ' + (pre.getAttribute('class') || '');
    var m = cls.match(/(?:language|lang)-([a-z0-9+#]+)/i);
    if (m) lang = m[1].toLowerCase();
    var text = rawText(codeEl).replace(/^\n+|\s+$/g, '');
    var fence = '```';
    while (text.indexOf(fence) >= 0) fence += '`';
    return fence + lang + '\n' + text + '\n' + fence;
  }

  function renderList(listEl, ctx, ordered, depth) {
    var out = '';
    var index = parseInt(listEl.getAttribute('start') || '1', 10) || 1;
    var items = Array.prototype.slice.call(listEl.children).filter(function (c) { return c.tagName === 'LI'; });
    items.forEach(function (li) {
      var marker = ordered ? (index++) + '. ' : '- ';
      var inlineParts = '';
      var nested = '';
      Array.prototype.slice.call(li.childNodes).forEach(function (child) {
        if (child.nodeType === 1 && (child.tagName === 'UL' || child.tagName === 'OL')) {
          nested += renderList(child, ctx, child.tagName === 'OL', depth + 1);
        } else if (child.nodeType === 1 && BLOCK_TAGS[child.tagName]) {
          inlineParts += ' ' + blockNode(child, ctx).replace(/\s*\n+\s*/g, ' ').trim();
        } else {
          inlineParts += inlineNode(child, ctx);
        }
      });
      var text = inlineParts.replace(/\s+/g, ' ').trim();
      var indent = repeat('  ', depth);
      out += indent + marker + text + '\n';
      if (nested) out += nested;
    });
    return '\n\n' + out + '\n';
  }

  function renderTable(table, ctx) {
    var rows = [];
    var trs = table.querySelectorAll('tr');
    for (var i = 0; i < trs.length; i++) {
      // 跳过嵌套表格里的行
      if (closestTable(trs[i]) !== table) continue;
      var cells = Array.prototype.slice.call(trs[i].children).filter(function (c) {
        return c.tagName === 'TD' || c.tagName === 'TH';
      });
      if (!cells.length) continue;
      rows.push(cells.map(function (cell) {
        return inline(cell, ctx).replace(/\s*\n+\s*/g, ' ').replace(/\|/g, '\\|').trim();
      }));
    }
    if (!rows.length) return '';
    var width = rows.reduce(function (n, r) { return Math.max(n, r.length); }, 0);
    rows = rows.map(function (r) {
      while (r.length < width) r.push('');
      return r;
    });
    var head = rows[0];
    var lines = ['| ' + head.join(' | ') + ' |'];
    lines.push('| ' + head.map(function () { return '---'; }).join(' | ') + ' |');
    rows.slice(1).forEach(function (r) { lines.push('| ' + r.join(' | ') + ' |'); });
    return lines.join('\n');
  }

  function closestTable(node) {
    var cur = node.parentNode;
    while (cur && cur.nodeType === 1) {
      if (cur.tagName === 'TABLE') return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  function repeat(str, n) {
    var out = '';
    for (var i = 0; i < n; i++) out += str;
    return out;
  }

  function cleanup(md) {
    return md
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, function (m) { return / {2}\n$/.test(m) ? m : '\n'; })
      .replace(/\n[ \t]+\n/g, '\n\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\s+/, '')
      .replace(/\s+$/, '') + '\n';
  }

  /**
   * @param {Element} root 正文容器
   * @param {{keepImages?:boolean, keepLinks?:boolean, keepTables?:boolean, baseUrl?:string}} [options]
   */
  function toMarkdown(root, options) {
    var opts = Object.assign({ keepImages: true, keepLinks: true, keepTables: true, baseUrl: '' }, options || {});
    var ctx = { options: opts, baseUrl: opts.baseUrl };
    return cleanup(block(root, ctx));
  }

  return { toMarkdown: toMarkdown, _internals: { escapeText: escapeText, resolveUrl: resolveUrl } };
});
