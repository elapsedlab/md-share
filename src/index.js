import { marked } from 'marked';

const SLUG_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const SLUG_LEN = 8;

function randomSlug() {
  let s = '';
  const arr = new Uint8Array(SLUG_LEN);
  crypto.getRandomValues(arr);
  for (const b of arr) s += SLUG_CHARS[b % SLUG_CHARS.length];
  return s;
}

function authorized(request, env) {
  const auth = request.headers.get('Authorization') || '';
  return auth === `Bearer ${env.WRITE_TOKEN}`;
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function htmlPage(title, body) {
  return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escHtml(title)}</title>
<style>
  :root{--bg:#0f0f0f;--surface:#1a1a1a;--border:#2a2a2a;--text:#e0e0e0;--muted:#888;--accent:#4fc3f7;--mono:"JetBrains Mono","Fira Code",monospace}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--bg);color:var(--text);font-family:system-ui,sans-serif;font-size:16px;line-height:1.7;padding:2rem 1rem}
  .wrap{max-width:720px;margin:0 auto}
  .meta{font-size:.75rem;font-family:var(--mono);color:var(--muted);margin-bottom:2rem;display:flex;gap:1rem;flex-wrap:wrap}
  .raw-link{color:var(--accent);text-decoration:none}.raw-link:hover{text-decoration:underline}
  article h1,article h2,article h3,article h4{color:var(--text);margin:1.5rem 0 .5rem;line-height:1.3}
  article h1{font-size:1.8rem}article h2{font-size:1.35rem}article h3{font-size:1.1rem}
  article p{color:#ccc;margin-bottom:.9rem}
  article a{color:var(--accent)}
  article code{font-family:var(--mono);font-size:.85em;background:var(--surface);padding:.1em .35em;border-radius:4px;color:#f9a8d4}
  article pre{background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:1rem;overflow-x:auto;margin-bottom:1rem}
  article pre code{background:none;padding:0;color:#e0e0e0}
  article blockquote{border-left:3px solid var(--accent);padding-left:1rem;color:var(--muted);margin-bottom:1rem}
  article ul,article ol{padding-left:1.4rem;margin-bottom:.9rem;color:#ccc}
  article hr{border:none;border-top:1px solid var(--border);margin:1.5rem 0}
  article table{width:100%;border-collapse:collapse;margin-bottom:1rem;font-size:.9rem}
  article th,article td{border:1px solid var(--border);padding:.4rem .7rem;text-align:left}
  article th{background:var(--surface);color:var(--text)}
</style>
</head>
<body>
<div class="wrap">
  <div class="meta">
    <span>${escHtml(title)}</span>
    <a class="raw-link" href="?raw">raw ↗</a>
  </div>
  <article>${body}</article>
</div>
</body>
</html>`;
}

function adminUI() {
  return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>md-share admin</title>
<style>
  :root{--bg:#0f0f0f;--surface:#1a1a1a;--surface2:#222;--border:#2a2a2a;--text:#e0e0e0;--muted:#888;--accent:#4fc3f7;--red:#f87171;--green:#4ade80;--mono:"JetBrains Mono","Fira Code",monospace}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--bg);color:var(--text);font-family:var(--mono);font-size:14px;min-height:100vh}
  #login{display:flex;align-items:center;justify-content:center;min-height:100vh}
  .login-box{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:2rem;width:340px}
  .login-box h1{font-size:1rem;margin-bottom:1.25rem;color:var(--accent)}
  input[type=password],input[type=text]{width:100%;background:var(--surface2);border:1px solid var(--border);color:var(--text);padding:.5rem .75rem;border-radius:4px;font-family:var(--mono);font-size:.85rem;outline:none;margin-bottom:.75rem}
  input:focus{border-color:var(--accent)}
  button{cursor:pointer;border:none;border-radius:4px;font-family:var(--mono);font-size:.8rem;padding:.4rem .9rem;transition:opacity .15s}
  button:hover{opacity:.85}
  .btn-primary{background:var(--accent);color:#000;width:100%;padding:.55rem}
  .btn-sm-green{background:rgba(74,222,128,.15);color:var(--green);border:1px solid rgba(74,222,128,.3)}
  .btn-sm-red{background:rgba(248,113,113,.12);color:var(--red);border:1px solid rgba(248,113,113,.3)}
  .btn-sm-muted{background:var(--surface2);color:var(--muted);border:1px solid var(--border)}
  #app{display:none;padding:1.5rem}
  .topbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:1px solid var(--border)}
  .topbar h1{font-size:.95rem;color:var(--accent)}
  .stats{font-size:.75rem;color:var(--muted)}
  table{width:100%;border-collapse:collapse}
  th,td{padding:.55rem .75rem;text-align:left;border-bottom:1px solid var(--border);font-size:.8rem}
  th{color:var(--muted);font-weight:500;background:var(--surface)}
  tr:hover td{background:var(--surface)}
  .doc-title a{color:var(--text);text-decoration:none}.doc-title a:hover{color:var(--accent)}
  .slug{color:var(--muted);font-size:.72rem}
  .badge{display:inline-block;padding:.15rem .5rem;border-radius:3px;font-size:.72rem;font-weight:600}
  .badge-on{background:rgba(74,222,128,.15);color:var(--green);border:1px solid rgba(74,222,128,.3)}
  .badge-off{background:var(--surface2);color:var(--muted);border:1px solid var(--border)}
  .actions{display:flex;gap:.4rem}
  .date{color:var(--muted);font-size:.72rem}
  .error{color:var(--red);font-size:.8rem;margin-top:.5rem}
  .empty{text-align:center;padding:3rem;color:var(--muted)}
  .new-doc{background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:1.25rem;margin-bottom:1.5rem}
  .new-doc summary{cursor:pointer;color:var(--accent);font-size:.85rem;outline:none;user-select:none}
  .new-doc summary:hover{opacity:.8}
  .new-doc-body{margin-top:1rem;display:flex;flex-direction:column;gap:.6rem}
  textarea{width:100%;background:var(--surface2);border:1px solid var(--border);color:var(--text);padding:.6rem .75rem;border-radius:4px;font-family:var(--mono);font-size:.8rem;outline:none;resize:vertical;min-height:160px;line-height:1.6}
  textarea:focus{border-color:var(--accent)}
  .new-doc-footer{display:flex;align-items:center;gap:.75rem}
  .btn-create{background:var(--accent);color:#000;padding:.45rem 1.2rem;font-size:.8rem}
  .created-link{font-size:.78rem;color:var(--green)}
  .created-link a{color:var(--green)}
</style>
</head>
<body>

<div id="login">
  <div class="login-box">
    <h1>md-share / admin</h1>
    <input type="password" id="token-input" placeholder="Write token" autocomplete="current-password"/>
    <div id="login-error" class="error"></div>
    <button class="btn-primary" onclick="doLogin()">登入</button>
  </div>
</div>

<div id="app">
  <div class="topbar">
    <h1>md-share / admin</h1>
    <div style="display:flex;align-items:center;gap:1rem">
      <span class="stats" id="stats"></span>
      <button class="btn-sm-muted" onclick="logout()">登出</button>
    </div>
  </div>
  <details class="new-doc" id="new-doc-panel">
    <summary>＋ 新增文件</summary>
    <div class="new-doc-body">
      <textarea id="new-content" placeholder="# 標題&#10;&#10;在這裡輸入 Markdown 內容…"></textarea>
      <div class="new-doc-footer">
        <button class="btn-create" onclick="createDoc()">建立</button>
        <span id="created-link" class="created-link"></span>
      </div>
    </div>
  </details>
  <table>
    <thead><tr><th>Title / Slug</th><th>狀態</th><th>建立時間</th><th>操作</th></tr></thead>
    <tbody id="doc-list"></tbody>
  </table>
  <div id="empty" class="empty" style="display:none">尚無文件</div>
</div>

<script>
  let TOKEN = sessionStorage.getItem('md-share-token') || '';
  if (TOKEN) init();

  async function doLogin() {
    TOKEN = document.getElementById('token-input').value.trim();
    document.getElementById('login-error').textContent = '';
    const res = await fetch('/admin/docs', { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!res.ok) { document.getElementById('login-error').textContent = '認證失敗'; return; }
    sessionStorage.setItem('md-share-token', TOKEN);
    const data = await res.json();
    showApp(data);
  }

  document.getElementById('token-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') doLogin();
  });

  async function init() {
    const res = await fetch('/admin/docs', { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!res.ok) { TOKEN = ''; sessionStorage.removeItem('md-share-token'); return; }
    showApp(await res.json());
  }

  function showApp(data) {
    document.getElementById('login').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    render(data.docs);
  }

  function render(docs) {
    document.getElementById('stats').textContent = docs.length + ' 篇文件';
    const tbody = document.getElementById('doc-list');
    if (!docs.length) { tbody.innerHTML = ''; document.getElementById('empty').style.display = 'block'; return; }
    document.getElementById('empty').style.display = 'none';
    tbody.innerHTML = docs.map(d => \`
      <tr id="row-\${d.slug}">
        <td class="doc-title">
          <a href="/\${d.slug}" target="_blank">\${esc(d.title)}</a><br/>
          <span class="slug">\${d.slug}</span>
        </td>
        <td><span class="badge \${d.visible ? 'badge-on' : 'badge-off'}">\${d.visible ? '● 公開' : '○ 隱藏'}</span></td>
        <td class="date">\${d.createdAt ? d.createdAt.slice(0,10) : '—'}</td>
        <td class="actions">
          <button class="\${d.visible ? 'btn-sm-muted' : 'btn-sm-green'}" onclick="toggleVis('\${d.slug}', \${!d.visible})">\${d.visible ? '隱藏' : '公開'}</button>
          <button class="btn-sm-red" onclick="del('\${d.slug}')">刪除</button>
        </td>
      </tr>
    \`).join('');
  }

  async function createDoc() {
    const content = document.getElementById('new-content').value.trim();
    if (!content) return;
    const res = await fetch('/', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'text/plain' },
      body: content
    });
    if (!res.ok) { alert('建立失敗'); return; }
    const data = await res.json();
    document.getElementById('new-content').value = '';
    document.getElementById('created-link').innerHTML = '已建立 → <a href="/' + data.slug + '" target="_blank">' + data.url + '</a>';
    document.getElementById('new-doc-panel').open = false;
    refresh();
  }

  async function toggleVis(slug, visible) {
    await fetch('/' + slug + '/visibility', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ visible })
    });
    refresh();
  }

  async function del(slug) {
    if (!confirm('刪除 ' + slug + '？')) return;
    await fetch('/' + slug, { method: 'DELETE', headers: { Authorization: 'Bearer ' + TOKEN } });
    refresh();
  }

  async function refresh() {
    const res = await fetch('/admin/docs', { headers: { Authorization: 'Bearer ' + TOKEN } });
    render((await res.json()).docs);
  }

  function logout() {
    sessionStorage.removeItem('md-share-token');
    location.reload();
  }

  function esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
</script>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // strip leading slash, split into [slug, ...rest]
    const segments = url.pathname.replace(/^\//, '').split('/').filter(Boolean);
    const slug = segments[0] || '';
    const sub = segments[1] || '';
    const method = request.method.toUpperCase();

    // ── POST / — create new document ─────────────────────────────────────────
    if (method === 'POST' && !slug) {
      if (!authorized(request, env)) return new Response('Unauthorized', { status: 401 });
      const ct = request.headers.get('content-type') || '';
      let body;
      if (ct.includes('application/json')) {
        const json = await request.json();
        body = json.content;
      } else {
        body = await request.text();
      }
      if (!body?.trim()) return new Response('Empty content', { status: 400 });
      const newSlug = randomSlug();
      const titleMatch = body.match(/^#\s+(.+)/m);
      const title = titleMatch ? titleMatch[1].trim() : newSlug;
      await env["md-share-docs"].put(newSlug, body, {
        metadata: { title, visible: true, createdAt: new Date().toISOString() }
      });
      const docUrl = `${url.origin}/${newSlug}`;
      return Response.json({ slug: newSlug, url: docUrl, raw: `${docUrl}?raw` }, { status: 201 });
    }

    // ── PUT /:slug — update content ───────────────────────────────────────────
    if (method === 'PUT' && slug && !sub) {
      if (!authorized(request, env)) return new Response('Unauthorized', { status: 401 });
      const existing = await env["md-share-docs"].getWithMetadata(slug);
      if (!existing.value) return new Response('Not found', { status: 404 });
      const ct = request.headers.get('content-type') || '';
      let body;
      if (ct.includes('application/json')) {
        const json = await request.json();
        body = json.content;
      } else {
        body = await request.text();
      }
      if (!body?.trim()) return new Response('Empty content', { status: 400 });
      const titleMatch = body.match(/^#\s+(.+)/m);
      const title = titleMatch ? titleMatch[1].trim() : (existing.metadata?.title || slug);
      await env["md-share-docs"].put(slug, body, {
        metadata: { ...existing.metadata, title, updatedAt: new Date().toISOString() }
      });
      return Response.json({ slug, url: `${url.origin}/${slug}` });
    }

    // ── PATCH /:slug/visibility — toggle doc visibility ───────────────────────
    if (method === 'PATCH' && slug && sub === 'visibility') {
      if (!authorized(request, env)) return new Response('Unauthorized', { status: 401 });
      const { value: md, metadata } = await env["md-share-docs"].getWithMetadata(slug);
      if (!md) return new Response('Not found', { status: 404 });
      const { visible } = await request.json();
      if (typeof visible !== 'boolean') return new Response('visible must be boolean', { status: 400 });
      await env["md-share-docs"].put(slug, md, { metadata: { ...metadata, visible } });
      return Response.json({ slug, visible });
    }

    // ── GET /admin — admin web UI ─────────────────────────────────────────────
    if (method === 'GET' && slug === 'admin' && !sub) {
      return new Response(adminUI(), { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    // ── GET /admin/docs — list all docs with visibility status ────────────────
    if (method === 'GET' && slug === 'admin' && sub === 'docs') {
      if (!authorized(request, env)) return new Response('Unauthorized', { status: 401 });
      const list = await env["md-share-docs"].list();
      const docs = list.keys.map(k => ({
        slug: k.name,
        title: k.metadata?.title || k.name,
        visible: k.metadata?.visible !== false,
        createdAt: k.metadata?.createdAt || null,
        updatedAt: k.metadata?.updatedAt || null,
      }));
      return Response.json({ docs, total: docs.length });
    }

    // ── DELETE /:slug ─────────────────────────────────────────────────────────
    if (method === 'DELETE' && slug && !sub) {
      if (!authorized(request, env)) return new Response('Unauthorized', { status: 401 });
      await env["md-share-docs"].delete(slug);
      return new Response(null, { status: 204 });
    }

    // ── GET /:slug — render or raw ────────────────────────────────────────────
    if (method === 'GET' && slug && !sub) {
      const { value: md, metadata } = await env["md-share-docs"].getWithMetadata(slug);
      if (!md) return new Response('Not found', { status: 404 });
      // hidden docs return 404 (admin sees it via /admin/docs)
      if (metadata?.visible === false) return new Response('Not found', { status: 404 });
      if (url.searchParams.has('raw')) {
        return new Response(md, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
      const title = metadata?.title || slug;
      const html = htmlPage(title, marked.parse(md));
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    // ── GET / — usage hint ────────────────────────────────────────────────────
    if (method === 'GET' && !slug) {
      return new Response(
        `md-share\n\n` +
        `POST /                         create doc  (auth)\n` +
        `GET  /:slug                    render HTML (public)\n` +
        `GET  /:slug?raw                raw markdown\n` +
        `PUT  /:slug                    update content (auth)\n` +
        `DELETE /:slug                  delete (auth)\n` +
        `PATCH /:slug/visibility        {"visible":bool} (auth)\n` +
        `GET  /admin/docs               list all docs + visibility (auth)\n`,
        { headers: { 'content-type': 'text/plain; charset=utf-8' } }
      );
    }

    return new Response('Not found', { status: 404 });
  }
};
