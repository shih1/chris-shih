import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

const SITE = {
  title: "Chris Shih",
  url: "https://chris-shih.com",
  description: "Notes, experiments, and small things on the web.",
  email: "mail@chris-shih.com",
};

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const POSTS_DIR = path.join(ROOT, "posts");
const PUBLIC_DIR = path.join(ROOT, "public");

marked.setOptions({
  gfm: true,
  breaks: false,
});

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: raw };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val === "true") val = true;
    else if (val === "false") val = false;
    data[key] = val;
  }
  return { data, content: match[2] };
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).split("-").map(Number);
  if (!y || !m || !d) return String(iso);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const CSS = `
:root {
  color-scheme: light dark;
  --bg: #faf9f6;
  --fg: #1c1b19;
  --muted: #6c6962;
  --border: #e5e2da;
  --surface: #f2f0ea;
  --accent: #1c1b19;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #131312;
    --fg: #e7e5df;
    --muted: #9a968c;
    --border: #2a2926;
    --surface: #1b1b19;
    --accent: #e7e5df;
  }
}
* { box-sizing: border-box; }
html {
  background: var(--bg);
  color: var(--fg);
  font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, Cambria, serif;
  font-size: 18px;
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
body {
  margin: 0;
  padding: 2.5rem 1.25rem 4rem;
}
.wrap {
  max-width: 39rem;
  margin: 0 auto;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding-bottom: 1.25rem;
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--border);
}
.site-title {
  font-size: 1.1rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--fg);
  text-decoration: none;
}
nav {
  display: flex;
  gap: 1.25rem;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 0.82rem;
}
nav a {
  color: var(--muted);
  text-decoration: none;
}
nav a:hover, nav a[aria-current="page"] {
  color: var(--fg);
}
h1, h2, h3 {
  line-height: 1.28;
  letter-spacing: -0.015em;
  font-weight: 600;
  margin-top: 2rem;
  margin-bottom: 0.75rem;
}
h1 { font-size: 1.75rem; margin-top: 0; }
h2 { font-size: 1.25rem; }
h3 { font-size: 1.05rem; }
p { margin: 0 0 1.2rem; }
a {
  color: var(--accent);
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
  text-decoration-color: var(--muted);
}
a:hover { text-decoration-color: var(--fg); }
hr {
  border: 0;
  border-top: 1px solid var(--border);
  margin: 2.25rem 0;
}
blockquote {
  margin: 1.5rem 0;
  padding-left: 1rem;
  border-left: 2px solid var(--border);
  color: var(--muted);
}
code, kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.84em;
  background: var(--surface);
  padding: 0.12em 0.35em;
  border-radius: 4px;
}
kbd {
  border: 1px solid var(--border);
}
pre {
  background: var(--surface);
  padding: 1rem;
  border-radius: 6px;
  overflow-x: auto;
  border: 1px solid var(--border);
}
pre code { background: none; padding: 0; }
ul, ol { padding-left: 1.35rem; margin: 0 0 1.2rem; }
li { margin-bottom: 0.35rem; }
.meta {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 0.82rem;
  color: var(--muted);
  margin-bottom: 1.75rem;
}
.post-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
}
.post-list li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.25rem 1rem;
  padding: 0.55rem 0;
  border-bottom: 1px solid var(--border);
}
.post-list li:last-child { border-bottom: 0; }
.post-list a {
  text-decoration: none;
  font-weight: 500;
}
.post-list a:hover { text-decoration: underline; }
.post-date {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 0.8rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.section-label {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-top: 2.5rem;
  margin-bottom: 0.5rem;
}
.demo-embed {
  margin: 1.75rem 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  background: #000;
}
.demo-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0.85rem;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 0.8rem;
  color: var(--muted);
}
.demo-bar a {
  color: var(--fg);
  text-decoration: none;
  font-weight: 500;
}
.demo-bar a:hover { text-decoration: underline; }
.demo-embed iframe {
  display: block;
  width: 100%;
  height: 500px;
  border: 0;
  background: #000;
}
@media (max-width: 600px) {
  .demo-embed iframe { height: 380px; }
}
footer {
  margin-top: 4rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 0.8rem;
  color: var(--muted);
}
footer a { color: var(--muted); text-decoration: none; }
footer a:hover { color: var(--fg); }
`;

function layout({ title, description, activeNav, body }) {
  const fullTitle = title ? `${title} — ${SITE.title}` : SITE.title;
  const desc = description || SITE.description;
  const nav = (href, label, key) =>
    `<a href="${href}"${activeNav === key ? ' aria-current="page"' : ""}>${label}</a>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(SITE.title)}" href="/rss.xml">
  <style>${CSS}</style>
</head>
<body>
  <div class="wrap">
    <header>
      <a class="site-title" href="/">${escapeHtml(SITE.title)}</a>
      <nav>
        ${nav("/yap", "Yap", "yap")}
        ${nav("/about", "About", "about")}
        ${nav("/rss.xml", "RSS", "rss")}
      </nav>
    </header>
    <main>
      ${body}
    </main>
    <footer>
      <span>${escapeHtml(SITE.title)}</span>
      <span><a href="mailto:${SITE.email}">${SITE.email}</a></span>
    </footer>
  </div>
</body>
</html>
`;
}

function writeOut(relPath, content) {
  const full = path.join(DIST, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function loadPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((file) => {
      const slug = file.replace(/\.md$/, "");
      const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
      const { data, content } = parseFrontmatter(raw);
      return {
        slug,
        title: data.title || slug,
        date: data.date || "",
        description: data.description || "",
        draft: Boolean(data.draft),
        html: marked.parse(content),
      };
    })
    .filter((p) => !p.draft)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function buildRss(posts) {
  const items = posts
    .map((p) => {
      const link = `${SITE.url}/yap/${p.slug}`;
      const pubDate = p.date ? new Date(`${p.date}T00:00:00Z`).toUTCString() : "";
      return `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      ${pubDate ? `<pubDate>${pubDate}</pubDate>` : ""}
      <description>${escapeHtml(p.description || p.title)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(SITE.title)}</title>
    <link>${SITE.url}</link>
    <description>${escapeHtml(SITE.description)}</description>
    <atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

// Clean & rebuild dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const posts = loadPosts();

// 1. Home page (/)
const homeRaw = fs.existsSync(path.join(ROOT, "home.md"))
  ? fs.readFileSync(path.join(ROOT, "home.md"), "utf8")
  : "";
const homeHtml = marked.parse(parseFrontmatter(homeRaw).content);
const latestList =
  posts.length > 0
    ? `<div class="section-label">Latest</div>
       <ul class="post-list">
         ${posts
           .slice(0, 5)
           .map(
             (p) =>
               `<li><a href="/yap/${p.slug}">${escapeHtml(p.title)}</a><span class="post-date">${formatDate(p.date)}</span></li>`
           )
           .join("\n")}
       </ul>`
    : "";

writeOut(
  "index.html",
  layout({
    title: "",
    activeNav: "home",
    body: `${homeHtml}${latestList}`,
  })
);

// 2. Writing index (/yap)
const yapList =
  posts.length > 0
    ? `<ul class="post-list">
         ${posts
           .map(
             (p) =>
               `<li><a href="/yap/${p.slug}">${escapeHtml(p.title)}</a><span class="post-date">${formatDate(p.date)}</span></li>`
           )
           .join("\n")}
       </ul>`
    : `<p>Nothing here yet.</p>`;

writeOut(
  "yap/index.html",
  layout({
    title: "Yap",
    description: "Writing and experiments.",
    activeNav: "yap",
    body: `<h1>Yap</h1>${yapList}`,
  })
);

// 3. Individual posts (/yap/<slug>)
for (const post of posts) {
  writeOut(
    `yap/${post.slug}/index.html`,
    layout({
      title: post.title,
      description: post.description,
      activeNav: "yap",
      body: `<article>
        <h1>${escapeHtml(post.title)}</h1>
        ${post.date ? `<div class="meta">${formatDate(post.date)}</div>` : ""}
        ${post.html}
      </article>
      <hr>
      <p class="meta"><a href="/yap">← All posts</a></p>`,
    })
  );
}

// 4. About page (/about)
const aboutRaw = fs.existsSync(path.join(ROOT, "about.md"))
  ? fs.readFileSync(path.join(ROOT, "about.md"), "utf8")
  : "# About\n";
const aboutHtml = marked.parse(parseFrontmatter(aboutRaw).content);

writeOut(
  "about/index.html",
  layout({
    title: "About",
    description: "About Chris Shih.",
    activeNav: "about",
    body: aboutHtml,
  })
);

// 5. RSS feed (/rss.xml)
writeOut("rss.xml", buildRss(posts));

// 6. Static assets (public/ -> dist/)
copyDir(PUBLIC_DIR, DIST);

console.log(`Built ${posts.length} post(s) -> dist/`);
