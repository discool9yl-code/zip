'use strict';

/**
 * Automated visual QA for rendered preview pages.
 * Runs DOM checks inside the browser page and returns a list of issues.
 */

/** The function below is serialized and executed inside the page. */
function qaInPage() {
  const issues = [];
  const short = (text, max = 70) => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max) + '…' : clean;
  };

  // 1. Clipped / overflowing content inside the card.
  const containers = [...document.querySelectorAll('.container')];
  for (const container of containers) {
    const box = container.getBoundingClientRect();

    for (const el of container.querySelectorAll('*')) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      if (rect.left < box.left - 1 || rect.right > box.right + 1) {
        issues.push({
          type: 'outside-card',
          detail: `${el.tagName.toLowerCase()}.${el.className} "${short(el.textContent)}"`,
        });
      }

      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
        issues.push({
          type: 'clipped-text',
          detail: `${el.tagName.toLowerCase()}.${el.className} "${short(el.textContent)}" (${el.scrollWidth}px in ${el.clientWidth}px)`,
        });
      }
    }
  }
  if (!containers.length) issues.push({ type: 'no-container', detail: 'page has no V2 container' });

  // 1b. Overlapping sibling blocks (unintended element collisions).
  const rectOf = (el) => el.getBoundingClientRect();
  const intersects = (a, b) => {
    const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return width > 2 && height > 2 ? width * height : 0;
  };
  for (const parent of document.querySelectorAll('.container, .section-content')) {
    const children = [...parent.children].filter((child) => {
      const r = rectOf(child);
      return r.width > 0 && r.height > 0;
    });
    for (let i = 0; i < children.length; i += 1) {
      for (let j = i + 1; j < children.length; j += 1) {
        const area = intersects(rectOf(children[i]), rectOf(children[j]));
        if (area > 4) {
          issues.push({
            type: 'overlap',
            detail: `"${short(children[i].textContent, 30)}" × "${short(children[j].textContent, 30)}" (${Math.round(area)}px²)`,
          });
        }
      }
    }
  }

  // 1c. Content cut at the card edges (vertical overflow included).
  for (const container of containers) {
    const box = rectOf(container);
    for (const el of container.querySelectorAll('*')) {
      const r = rectOf(el);
      if (r.width === 0 && r.height === 0) continue;
      if (r.bottom > box.bottom + 1) {
        issues.push({ type: 'below-card', detail: `${el.tagName.toLowerCase()}.${el.className} "${short(el.textContent)}"` });
      }
    }
  }


  // 2. Empty text displays and action rows without buttons.
  document.querySelectorAll('.text-display').forEach((el, index) => {
    if (!el.textContent.trim()) issues.push({ type: 'empty-text', detail: `text display #${index + 1}` });
  });
  document.querySelectorAll('.action-row').forEach((row) => {
    if (!row.querySelector('.btn')) issues.push({ type: 'empty-action-row', detail: short(row.textContent) });
  });

  // 3. Broken images (avatars, media galleries).
  document.querySelectorAll('img').forEach((img) => {
    if (!img.complete || img.naturalWidth === 0) {
      issues.push({ type: 'broken-image', detail: img.src.slice(0, 80) });
    }
  });

  // 4. Required fonts.
  const arabicOk = document.fonts.check('16px "Noto Naskh Arabic"');
  const emojiOk = document.fonts.check('16px "Noto Color Emoji"');
  if (!arabicOk) issues.push({ type: 'missing-font', detail: 'Noto Naskh Arabic' });
  if (!emojiOk) issues.push({ type: 'missing-font', detail: 'Noto Color Emoji' });

  // 5. Missing emoji detection by comparing rendered pixels against the
  //    notdef glyph (U+FFFF). A glyph that looks identical to notdef is tofu.
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const draw = (char) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.font = '48px "Noto Color Emoji", "Noto Naskh Arabic", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#000';
    ctx.fillText(char, 0, 0);
    return ctx.getImageData(0, 0, 64, 64).data;
  };
  const notdef = draw('\uFFFF');
  const sameAsNotdef = (char) => {
    const data = draw(char);
    let painted = 0;
    let differing = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (notdef[i + 3] !== data[i + 3] || notdef[i] !== data[i]) differing += 1;
      if (data[i + 3] > 0) painted += 1;
    }
    // Identical to notdef (and not simply blank) => missing glyph.
    return painted > 0 && differing === 0;
  };

  const emojiRanges = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const text = walker.currentNode.nodeValue || '';
    for (const char of text) {
      if (!emojiRanges.test(char) || seen.has(char)) continue;
      seen.add(char);
      if (sameAsNotdef(char)) {
        issues.push({ type: 'missing-emoji', detail: `${char} U+${char.codePointAt(0).toString(16).toUpperCase()}` });
      }
    }
  }

  // 6. Contrast (WCAG) of text against the nearest solid background.
  const parse = (color) => {
    const match = color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    return match
      ? { r: +match[1], g: +match[2], b: +match[3], a: match[4] === undefined ? 1 : +match[4] }
      : null;
  };
  const luminance = ({ r, g, b }) => {
    const channel = (value) => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  };
  const background = (el) => {
    let node = el;
    while (node && node !== document.documentElement) {
      const color = parse(getComputedStyle(node).backgroundColor);
      if (color && color.a > 0.5) return color;
      node = node.parentElement;
    }
    return { r: 21, g: 16, b: 31, a: 1 }; // card surface fallback
  };
  const textEls = [...document.querySelectorAll('.container .line, .container h1, .container h2, .container h3, .container .subtext, .container code, .container blockquote, .container .btn')];
  let checked = 0;
  for (const el of textEls) {
    const text = (el.textContent || '').trim();
    if (!text) continue;
    checked += 1;
    const style = getComputedStyle(el);
    const fg = parse(style.color);
    const bg = background(el);
    if (!fg) continue;
    const l1 = luminance(fg);
    const l2 = luminance(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(style.fontSize);
    const bold = (parseInt(style.fontWeight, 10) || 400) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const min = large ? 3 : 4.5;
    if (ratio < min) {
      issues.push({
        type: 'low-contrast',
        detail: `"${short(text, 40)}" ratio ${ratio.toFixed(2)} < ${min}`,
      });
    }
  }

  return {
    issues,
    stats: {
      containers: containers.length,
      textContrastChecked: checked,
      direction: document.documentElement.dir || '',
      cardHeight: containers[0] ? Math.round(containers[0].getBoundingClientRect().height) : 0,
      fonts: { arabic: arabicOk, emoji: emojiOk },
    },
  };
}

/** Runs the in-page checks and returns { issues, stats }. */
async function runQa(page) {
  return page.evaluate(qaInPage);
}

module.exports = { runQa };
