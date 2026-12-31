/*!
 * CleanCopy · 净抄 — readability.js
 * 一个零依赖的"正文提取"实现：给任意网页打分，找出真正的正文区块。
 * 思路参考 Readability 的公开算法思想，用更轻量的方式重写，便于在 MV3 内容脚本里直接运行。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CleanCopy = root.CleanCopy || {};
  root.CleanCopy.readability = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // 明显不像正文的 class / id
  var UNLIKELY = /-ad-|ai2html|banner|breadcrumb|combx|comment|community|cover-wrap|disqus|extra|footer|gdpr|header|legends|menu|related|remark|replies|rss|shoutbox|sidebar|skyscraper|social|sponsor|supplemental|ad-break|agegate|pagination|pager|popup|yom-remote/i;
  // 明显像正文的 class / id
  var POSITIVE = /article|body|content|entry|hentry|h-entry|main|page|post|text|blog|story|rich_media|markdown/i;
  // 需要扣分的 class / id
  var NEGATIVE = /-ad-|hidden|banner|combx|comment|com-|contact|foot|footer|footnote|gdpr|masthead|media|meta|outbrain|promo|related|scroll|share|shoutbox|sidebar|skyscraper|sponsor|shopping|tags|tool|widget/i;

  var JUNK_SELECTOR = [
    'script', 'style', 'noscript', 'template', 'iframe', 'object', 'embed',
    'svg', 'canvas', 'form', 'input', 'button', 'select', 'textarea',
    'nav', 'footer', 'aside', 'dialog', 'link', 'meta'
  ].join(',');

  var BLOCK_TAGS = {
    P: 1, PRE: 1, BLOCKQUOTE: 1, TD: 1, DIV: 1, SECTION: 1, ARTICLE: 1,
    MAIN: 1, LI: 1, DD: 1, FIGCAPTION: 1, UL: 1, OL: 1, TABLE: 1, H1: 1,
    H2: 1, H3: 1, H4: 1, H5: 1, H6: 1
  };

  var KEEP_ATTRS = {
    href: 1, src: 1, alt: 1, title: 1, colspan: 1, rowspan: 1, lang: 1, dir: 1
  };

  function textOf(el) {
    return (el && el.textContent ? el.textContent : '').replace(/\s+/g, ' ').trim();
  }

  function attrString(el) {
    var cls = el.className;
    if (cls && typeof cls !== 'string') cls = cls.baseVal || '';
    return ((el.id || '') + ' ' + (cls || '')).trim();
  }

  function countCommas(text) {
    var m = text.match(/[,，、;；]/g);
    return m ? m.length : 0;
  }

  /* ---------- 1. 清洗：先丢掉一定不是正文的东西 ---------- */

  function removeJunk(root) {
    var junk = root.querySelectorAll(JUNK_SELECTOR);
    for (var i = 0; i < junk.length; i++) {
      var el = junk[i];
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    // [hidden] / aria-hidden / display:none
    var all = root.querySelectorAll('[hidden], [aria-hidden="true"], [style*="display:none"], [style*="display: none"]');
    for (var j = 0; j < all.length; j++) {
      var node = all[j];
      if (node.parentNode) node.parentNode.removeChild(node);
    }
    // 注释节点
    var walker = (root.ownerDocument || root).createTreeWalker(root, 128 /* SHOW_COMMENT */, null);
    var comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach(function (c) { if (c.parentNode) c.parentNode.removeChild(c); });
  }

  /* ---------- 2. 打分 ---------- */

  function scoreCandidates(root) {
    var scores = new Map();

    function add(el, value) {
      if (!el || el.nodeType !== 1) return;
      scores.set(el, (scores.get(el) || 0) + value);
    }

    var blocks = root.querySelectorAll('p, pre, blockquote, td, li, dd, figcaption');
    for (var i = 0; i < blocks.length; i++) {
      var el = blocks[i];
      var text = textOf(el);
      var len = text.length;
      if (len < 25) continue;
      var score = 1 + countCommas(text) + Math.min(Math.floor(len / 100), 3);
      add(el.parentElement, score);
      if (el.parentElement) add(el.parentElement.parentElement, score / 2);
    }

    var structural = root.querySelectorAll('div, article, section, main, td, body');
    for (var j = 0; j < structural.length; j++) {
      var node = structural[j];
      var attr = attrString(node);
      var s = scores.get(node) || 0;
      if (POSITIVE.test(attr)) s += 25;
      if (NEGATIVE.test(attr)) s -= 25;
      if (node.tagName === 'ARTICLE' || node.tagName === 'MAIN') s += 10;
      if (s !== 0) scores.set(node, s);
    }
    return scores;
  }

  function pickTop(root, scores) {
    var best = null;
    var bestScore = 0;
    scores.forEach(function (score, node) {
      if (!BLOCK_TAGS[node.tagName]) return;
      if (score > bestScore || (score === bestScore && best && textOf(node).length > textOf(best).length)) {
        best = node;
        bestScore = score;
      }
    });
    return best || root.querySelector('article') || root.querySelector('main') || root.body || root;
  }

  /* ---------- 3. 合并同级兄弟节点 ---------- */

  function assemble(top, scores, doc) {
    var parent = top.parentElement;
    if (!parent || top === doc.documentElement) {
      var single = doc.createElement('div');
      single.appendChild(top.cloneNode(true));
      return single;
    }
    var container = doc.createElement('div');
    var threshold = Math.max(10, (scores.get(top) || 0) * 0.2);
    var siblings = Array.prototype.slice.call(parent.children);
    siblings.forEach(function (sib) {
      var attr = attrString(sib);
      if (sib === top) {
        container.appendChild(sib.cloneNode(true));
        return;
      }
      if (UNLIKELY.test(attr)) return;
      var s = scores.get(sib) || 0;
      if (POSITIVE.test(attr)) s += 20;
      if (s >= threshold) container.appendChild(sib.cloneNode(true));
    });
    return container;
  }

  /* ---------- 4. 精修 ---------- */

  function linkDensity(el) {
    var total = textOf(el).length;
    if (!total) return 0;
    var links = el.querySelectorAll('a');
    var linked = 0;
    for (var i = 0; i < links.length; i++) linked += textOf(links[i]).length;
    return Math.min(linked / total, 1);
  }

  function cleanContent(container, doc) {
    // 懒加载图片：把真实地址挪回 src
    var lazy = container.querySelectorAll('img');
    for (var i = 0; i < lazy.length; i++) {
      var img = lazy[i];
      var src = img.getAttribute('src') || '';
      if (!src || /^data:image\/(gif|svg\+xml)/i.test(src) || src.length < 15) {
        var real = img.getAttribute('data-src') || img.getAttribute('data-original') ||
          img.getAttribute('data-actualsrc') || img.getAttribute('data-lazy-src') || '';
        if (real) img.setAttribute('src', real);
      }
      if (!img.getAttribute('alt')) img.setAttribute('alt', '');
    }

    // 去掉明显是广告/分享/相关推荐的小块
    var suspects = container.querySelectorAll('div, section, ul, ol, p');
    var toRemove = [];
    for (var j = 0; j < suspects.length; j++) {
      var el = suspects[j];
      var attr = attrString(el);
      var text = textOf(el);
      if (UNLIKELY.test(attr) && text.length < 800) { toRemove.push(el); continue; }
      if (NEGATIVE.test(attr) && text.length < 400) { toRemove.push(el); continue; }
      if ((el.tagName === 'DIV' || el.tagName === 'UL' || el.tagName === 'OL') &&
          text.length > 0 && text.length < 1500 && linkDensity(el) > 0.6) {
        toRemove.push(el);
      }
    }
    toRemove.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });

    // 去掉空元素
    var empties = container.querySelectorAll('p, div, span, li, blockquote, h1, h2, h3, h4, h5, h6');
    for (var k = empties.length - 1; k >= 0; k--) {
      var node = empties[k];
      if (!node.parentNode) continue;
      var hasMedia = node.querySelector('img, video, audio, table, pre, hr');
      if (!hasMedia && !textOf(node)) node.parentNode.removeChild(node);
    }

    // 只保留安全属性
    var all = container.querySelectorAll('*');
    for (var m = 0; m < all.length; m++) {
      var item = all[m];
      var attrs = Array.prototype.slice.call(item.attributes || []);
      attrs.forEach(function (a) {
        var name = a.name.toLowerCase();
        if (!KEEP_ATTRS[name] && name !== 'class') item.removeAttribute(a.name);
      });
      // class 只留语言标记，供代码块使用
      if (item.hasAttribute('class')) {
        var cls = item.getAttribute('class') || '';
        var lang = cls.match(/(?:language|lang)-([a-z0-9+#]+)/i);
        if (lang && item.tagName === 'CODE') item.setAttribute('class', 'language-' + lang[1]);
        else item.removeAttribute('class');
      }
    }

    // 去掉没有文字的裸链接
    var links = container.querySelectorAll('a');
    for (var n = 0; n < links.length; n++) {
      var a = links[n];
      if (!textOf(a) && !a.querySelector('img')) {
        if (a.parentNode) a.parentNode.removeChild(a);
      }
    }
    return container;
  }

  /* ---------- 5. 元信息 ---------- */

  function getTitle(doc) {
    var og = doc.querySelector('meta[property="og:title"], meta[name="og:title"]');
    var ogText = og && og.getAttribute('content') ? og.getAttribute('content').trim() : '';
    var h1 = doc.querySelector('h1');
    var title = (doc.title || '').trim();
    return ogText || title || (h1 ? textOf(h1) : '') || '';
  }

  function getSiteName(doc) {
    var og = doc.querySelector('meta[property="og:site_name"]');
    if (og && og.getAttribute('content')) return og.getAttribute('content').trim();
    return '';
  }

  function countStats(container) {
    var text = (container.textContent || '').replace(/\s+/g, ' ').trim();
    var cjkRe = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g;
    var cjk = (text.match(cjkRe) || []).length;
    var rest = text.replace(cjkRe, ' ');
    var latin = (rest.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
    var words = cjk + latin;
    return {
      words: words,
      characters: text.length,
      paragraphs: container.querySelectorAll('p, li, blockquote, pre').length,
      images: container.querySelectorAll('img').length,
      links: container.querySelectorAll('a').length,
      tables: container.querySelectorAll('table').length,
      codeBlocks: container.querySelectorAll('pre').length,
      minutes: Math.max(1, Math.round(words / 400))
    };
  }

  /* ---------- 对外入口 ---------- */

  /**
   * @param {Document} doc  原始文档（不会被改动）
   * @param {{baseUrl?: string}} [options]
   * @returns {{title:string, siteName:string, content:Element, stats:Object}}
   */
  function extract(doc, options) {
    options = options || {};
    var clone = doc.documentElement.cloneNode(true);
    removeJunk(clone);

    var scores = scoreCandidates(clone);
    var top = pickTop(clone, scores);
    var container = assemble(top, scores, doc);
    container = cleanContent(container, doc);

    return {
      title: getTitle(doc),
      siteName: getSiteName(doc),
      excerpt: textOf(container).slice(0, 200),
      content: container,
      stats: countStats(container)
    };
  }

  return {
    extract: extract,
    countStats: countStats,
    linkDensity: linkDensity,
    _internals: { removeJunk: removeJunk, scoreCandidates: scoreCandidates, cleanContent: cleanContent }
  };
});
