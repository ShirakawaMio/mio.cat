"use strict";

// Hexo's Open Graph helper does not include Catalan in its locale map.
const OG_LOCALES = { ca: "ca_ES" };
const TAG = /<(html|meta|link)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const ATTRIBUTE = /\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function attribute(tag, name) {
  return Array.from(tag.matchAll(ATTRIBUTE)).find(match => match[1].toLowerCase() === name);
}

function value(tag, name) {
  const match = attribute(tag, name);
  return match ? match[2] ?? match[3] ?? match[4] ?? "" : "";
}

function setAttribute(tag, name, content) {
  const match = attribute(tag, name);
  const replacement = ` ${name}="${escapeHtml(content)}"`;
  return match
    ? tag.slice(0, match.index) + replacement + tag.slice(match.index + match[0].length)
    : tag.replace(/\s*\/?>$/, ending => replacement + ending);
}

hexo.extend.filter.register("after_render:html", (html, locals) => {
  const page = locals && locals.page;
  if (!page || typeof page.lang !== "string" || !page.lang.trim()) return html;

  const lang = page.lang;
  const locale = Object.hasOwn(OG_LOCALES, lang) ? OG_LOCALES[lang] : null;
  let hasAlternate = false;
  let hasHtml = false;

  html = html.replace(TAG, (tag, name) => {
    name = name.toLowerCase();
    if (name === "html" && !hasHtml) {
      hasHtml = true;
      // The theme uses the site language even when front matter sets a page language.
      return setAttribute(tag, "lang", lang);
    }
    if (name === "meta" && locale && value(tag, "property").toLowerCase() === "og:locale" && !value(tag, "content").trim()) {
      return setAttribute(tag, "content", locale);
    }
    if (name === "link" && value(tag, "rel").toLowerCase().split(/\s+/).includes("alternate") && value(tag, "hreflang").toLowerCase() === lang.toLowerCase()) {
      hasAlternate = true;
    }
    return tag;
  });

  if (page.layout === "page" && !page.__post && page.permalink && !hasAlternate) {
    const href = String(page.permalink).replace(/\/index\.html$/, "/");
    const link = `<link rel="alternate" hreflang="${escapeHtml(lang)}" href="${escapeHtml(href)}">`;
    html = html.replace(/<\/head\s*>/i, closing => link + closing);
  }
  return html;
});
