export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderKatex(expr, displayMode) {
  const katexLib = globalThis.katex;
  if (katexLib && typeof katexLib.renderToString === 'function') {
    return katexLib.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false
    });
  }
  return displayMode
    ? `<div class="math-fallback">${escapeHtml(expr.trim())}</div>`
    : `<span class="math-inline-fallback">${escapeHtml(expr.trim())}</span>`;
}

function formatPlainText(text) {
  const escaped = escapeHtml(text);
  const bolded = escaped.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  const lines = bolded.split('\n');
  let html = '';
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${trimmed.slice(2)}</li>`;
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      if (trimmed === '') {
        html += '<div class="spacer"></div>';
      } else {
        html += `<p>${line}</p>`;
      }
    }
  }
  if (inList) html += '</ul>';
  return html;
}

// Tokeniza en orden estricto para que `<double>` o `a < b` en C++ nunca choquen con KaTeX/HTML.
const TOKEN_RE = /(```[a-zA-Z0-9_-]*\n[\s\S]*?```|\$\$[\s\S]*?\$\$|`[^`\n]+`|\$(?!\$)(?:\\.|[^$\\\n])+\$)/g;

export function renderRichText(input) {
  if (!input) return '';
  const text = String(input);
  let out = '';
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      out += formatPlainText(text.slice(lastIndex, idx));
    }
    const token = match[0];
    if (token.startsWith('```')) {
      const nl = token.indexOf('\n');
      const lang = token.slice(3, nl).trim();
      const code = token.slice(nl + 1, -3).replace(/\n$/, '');
      const cls = lang ? ` class="lang-${escapeHtml(lang)}"` : '';
      out += `<pre><code${cls}>${escapeHtml(code)}</code></pre>`;
    } else if (token.startsWith('$$')) {
      out += `<div class="math-block">${renderKatex(token.slice(2, -2), true)}</div>`;
    } else if (token.startsWith('`')) {
      out += `<code>${escapeHtml(token.slice(1, -1))}</code>`;
    } else if (token.startsWith('$')) {
      out += renderKatex(token.slice(1, -1), false);
    }
    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    out += formatPlainText(text.slice(lastIndex));
  }
  return out;
}
