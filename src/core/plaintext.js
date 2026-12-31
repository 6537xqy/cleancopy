/*!
 * CleanCopy · 净抄 — plaintext.js
 * 正文 DOM → 纯文本：保留段落、列表、表格的结构感。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CleanCopy = root.CleanCopy || {};
  root.CleanCopy.plaintext = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var BLOCKS = {
    P: 1, DIV: 1, SECTION: 1, ARTICLE: 1, MAIN: 1, FIGURE: 1, FIGCAPTION: 1,
    H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, BLOCKQUOTE: 1, PRE: 1,
    UL: 1, OL: 1, TABLE: 1, TR: 1, DT: 1, DD: 1, HR: 1
  };

  function text(node) {
    var out = '';
    var children = node.childNodes;
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (child.nodeType === 3) {
        out += (child.nodeValue || '').replace(/\u00a0/g, ' ');
        continue;
      }
      if (child.nodeType !== 1) continue;
      var tag = child.tagName;
      if (tag === 'BR') { out += '\n'; continue; }
      if (tag === 'LI') {
        out += '\n' + '• ' + text(child).trim() + '\n';
        continue;
      }
      if (tag === 'TD' || tag === 'TH') {
        out += text(child).replace(/\s+/g, ' ').trim() + '\t';
        continue;
      }
      if (BLOCKS[tag]) {
        out += '\n' + text(child).trim() + '\n';
      } else {
        out += text(child);
      }
    }
    return out;
  }

  function toPlainText(root) {
    return text(root)
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\s+|\s+$/g, '') + '\n';
  }

  return { toPlainText: toPlainText };
});
