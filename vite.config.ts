import os from 'node:os';
import { existsSync, readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function getPreferredLanUrl(port: number): string {
  const nets = os.networkInterfaces();
  const candidates: { address: string; priority: number }[] = [];
  for (const [ifaceName, addrs] of Object.entries(nets)) {
    for (const info of addrs || []) {
      if (info.family !== 'IPv4' || info.internal) continue;
      const lower = ifaceName.toLowerCase();
      const isVirtual = /vethernet|wsl|docker|virtualbox|vmware|loopback/.test(lower);
      const isPrivateLan =
        info.address.startsWith('192.168.') ||
        info.address.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(info.address);
      const priority = (isVirtual ? 10 : 0) + (isPrivateLan ? 0 : 5);
      candidates.push({ address: info.address, priority });
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);
  const ip = candidates[0]?.address || '127.0.0.1';
  return `http://${ip}:${port}`;
}

function renderStandalonePhoneHtml(lanBaseUrl: string): string {
  const escapedLanBase = lanBaseUrl
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DivyaJyoti Mobile Phone Link & Preview</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #050814;
      --panel: #0c1226;
      --panel-soft: rgba(15, 23, 42, 0.85);
      --border: rgba(255, 255, 255, 0.12);
      --gold: #f5b942;
      --sky: #38bdf8;
      --text: #f1f5f9;
      --muted: #94a3b8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: radial-gradient(circle at top center, #111b3a 0%, #050814 55%, #03050c 100%);
      color: var(--text);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      background: rgba(7, 11, 26, 0.92);
      border-bottom: 1px solid var(--border);
      backdrop-filter: blur(12px);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-badge {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: rgba(245, 185, 66, 0.16);
      border: 1px solid rgba(245, 185, 66, 0.45);
      display: grid;
      place-items: center;
      font-size: 18px;
    }
    .brand h1 {
      margin: 0;
      font-size: 14px;
      font-weight: 800;
      color: var(--gold);
      letter-spacing: 0.01em;
    }
    .brand p {
      margin: 2px 0 0;
      font-size: 11px;
      color: var(--muted);
    }
    .lan-box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      background: rgba(14, 165, 233, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.35);
      border-radius: 12px;
      padding: 7px 10px;
    }
    .lan-label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #7dd3fc;
    }
    .lan-url {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      font-weight: 700;
      color: #e0f2fe;
      text-decoration: none;
    }
    .lan-url:hover { text-decoration: underline; }
    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: rgba(30, 41, 59, 0.8);
      color: var(--text);
      padding: 6px 10px;
      border-radius: 9px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .btn:hover { border-color: rgba(245, 185, 66, 0.5); color: #fff; }
    .btn.active {
      background: rgba(245, 185, 66, 0.2);
      border-color: rgba(245, 185, 66, 0.65);
      color: #fde68a;
    }
    .btn.sky {
      background: rgba(14, 165, 233, 0.22);
      border-color: rgba(56, 189, 248, 0.55);
      color: #e0f2fe;
    }
    .workspace {
      flex: 1;
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      padding: 16px 18px 24px;
      align-items: flex-start;
      justify-content: center;
    }
    .sidebar {
      width: 280px;
      max-width: 100%;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .card {
      background: var(--panel-soft);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 12px;
    }
    .card-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--muted);
      margin-bottom: 9px;
    }
    .tab-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 6px;
    }
    .tab-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      text-align: left;
      padding: 8px 10px;
      border-radius: 11px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(15, 23, 42, 0.6);
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .tab-btn:hover { border-color: rgba(245, 185, 66, 0.45); }
    .tab-btn.active {
      background: linear-gradient(90deg, rgba(245, 185, 66, 0.22), rgba(245, 185, 66, 0.08));
      border-color: rgba(245, 185, 66, 0.7);
      color: #fde68a;
    }
    .row { display: flex; flex-wrap: wrap; gap: 6px; }
    .stage {
      flex: 1;
      min-width: 320px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      overflow-x: auto;
      padding-bottom: 12px;
    }
    .device-meta {
      margin-bottom: 10px;
      font-size: 11px;
      color: var(--muted);
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .phone-bezel {
      flex-shrink: 0;
      background: linear-gradient(165deg, #1f2937 0%, #090d16 100%);
      padding: 12px;
      border-radius: 40px;
      border: 2px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 28px 64px rgba(0, 0, 0, 0.7), inset 0 0 0 1px rgba(255, 255, 255, 0.06);
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .notch {
      width: 96px;
      height: 16px;
      border-radius: 999px;
      background: #020617;
      border: 1px solid rgba(255, 255, 255, 0.12);
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .speaker { width: 34px; height: 4px; border-radius: 999px; background: #334155; }
    .cam { width: 6px; height: 6px; border-radius: 50%; background: #0f172a; border: 1px solid #38bdf8; }
    .screen {
      overflow: hidden;
      border-radius: 26px;
      background: #050814;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    iframe#phoneFrame {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      background: #050814;
    }
    .home-bar {
      width: 110px;
      height: 4px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.45);
      margin-top: 9px;
    }
    .note {
      font-size: 11px;
      line-height: 1.45;
      color: var(--muted);
    }
    .note strong { color: #e2e8f0; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand">
      <div class="brand-badge">📱</div>
      <div>
        <h1>DivyaJyoti Mobile View &amp; Phone Wi-Fi Link</h1>
        <p>Separate browser view — app ke andar koi extra button nahi hai</p>
      </div>
    </div>

    <div class="lan-box">
      <span class="lan-label">Phone Wi-Fi Link:</span>
      <a id="lanLink" class="lan-url" href="${escapedLanBase}/#panjika" target="_blank" rel="noopener">${escapedLanBase}/#panjika</a>
      <button type="button" class="btn sky" id="copyBtn">Copy</button>
      <a class="btn" id="openAppBtn" href="/#panjika" target="_blank" rel="noopener">Open Full App ↗</a>
    </div>
  </header>

  <main class="workspace">
    <aside class="sidebar">
      <div class="card">
        <div class="card-title">1. Har Feature Phone Me Dekhein</div>
        <div class="tab-grid" id="tabList"></div>
      </div>

      <div class="card">
        <div class="card-title">2. Phone Screen Size</div>
        <div class="row" id="sizeRow">
          <button type="button" class="btn" data-size="360x760">Compact 360×760</button>
          <button type="button" class="btn active" data-size="390x844">Phone 390×844</button>
          <button type="button" class="btn" data-size="412x915">Large 412×915</button>
          <button type="button" class="btn" id="rotateBtn">⟳ Rotate</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">3. Language Test (EN / HI / OR)</div>
        <div class="row" id="langRow">
          <button type="button" class="btn" data-lang="en">English</button>
          <button type="button" class="btn" data-lang="hi">हिन्दी</button>
          <button type="button" class="btn" data-lang="or">ଓଡ଼ିଆ</button>
        </div>
      </div>

      <div class="card note">
        <strong>Apne Real Phone Me Kaise Chalayein:</strong><br/>
        1. Phone aur PC ek hi <strong>Wi-Fi</strong> par connect karein.<br/>
        2. Phone browser (Chrome/Safari) me upar wala <strong>${escapedLanBase}</strong> link kholein.<br/>
        3. Agar phone me page load na ho to Windows Defender Firewall par port <strong>5173</strong> allow karein.
      </div>
    </aside>

    <section class="stage">
      <div class="device-meta">
        <span id="metaDims">Viewport: 390 × 844 px (Portrait)</span>
        <span>•</span>
        <button type="button" class="btn" id="reloadBtn">↻ Reload</button>
      </div>
      <div class="phone-bezel">
        <div class="notch"><span class="speaker"></span><span class="cam"></span></div>
        <div class="screen" id="screenBox" style="width: 390px; height: 844px;">
          <iframe id="phoneFrame" title="DivyaJyoti Mobile Viewport Preview" src="/#panjika"></iframe>
        </div>
        <div class="home-bar"></div>
      </div>
    </section>
  </main>

  <script>
    (function () {
      const TABS = [
        { id: 'panjika', label: '☀️ Panjika (Home)' },
        { id: 'calendar', label: '🗓️ Vedic Calendar' },
        { id: 'jataka', label: '🪐 Kundali / Jataka' },
        { id: 'cosmos', label: '🌌 Brahmanda 3D' },
        { id: 'milan', label: '❤️ Milan / Vivah' },
        { id: 'mala', label: '📿 108 Japa Mala' },
        { id: 'meditation', label: '🧘 Meditation 3D' },
        { id: 'todo', label: '✅ Smart Planner' },
        { id: 'palm', label: '🖐️ Samudrika 3D Palm' }
      ];

      const lanBase = ${JSON.stringify(lanBaseUrl)};
      const frame = document.getElementById('phoneFrame');
      const screenBox = document.getElementById('screenBox');
      const tabList = document.getElementById('tabList');
      const sizeRow = document.getElementById('sizeRow');
      const langRow = document.getElementById('langRow');
      const rotateBtn = document.getElementById('rotateBtn');
      const reloadBtn = document.getElementById('reloadBtn');
      const copyBtn = document.getElementById('copyBtn');
      const lanLink = document.getElementById('lanLink');
      const openAppBtn = document.getElementById('openAppBtn');
      const metaDims = document.getElementById('metaDims');

      let activeTab = (location.hash || '').replace('#', '').trim();
      if (!TABS.some(t => t.id === activeTab)) {
        const sp = new URLSearchParams(location.search).get('tab') || 'panjika';
        activeTab = TABS.some(t => t.id === sp) ? sp : 'panjika';
      }
      let width = 390;
      let height = 844;
      let landscape = false;

      function updateMeta() {
        const w = landscape ? height : width;
        const h = landscape ? width : height;
        screenBox.style.width = w + 'px';
        screenBox.style.height = h + 'px';
        metaDims.textContent = 'Viewport: ' + w + ' × ' + h + ' px (' + (landscape ? 'Landscape' : 'Portrait') + ')';
      }

      function updateUrls(reloadFrame) {
        const targetHash = '#' + activeTab;
        const fullLan = lanBase + '/' + targetHash;
        lanLink.href = fullLan;
        lanLink.textContent = fullLan;
        openAppBtn.href = '/' + targetHash;
        if (history && history.replaceState) {
          history.replaceState(null, '', '/phone' + targetHash);
        }
        if (reloadFrame) {
          frame.src = '/' + targetHash;
        } else if (frame.contentWindow) {
          try {
            frame.contentWindow.location.hash = targetHash;
          } catch (_) {
            frame.src = '/' + targetHash;
          }
        }
      }

      function renderTabs() {
        tabList.innerHTML = '';
        TABS.forEach(tab => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tab-btn' + (tab.id === activeTab ? ' active' : '');
          btn.dataset.tab = tab.id;
          btn.innerHTML = '<span>' + tab.label + '</span><span>›</span>';
          btn.addEventListener('click', () => {
            activeTab = tab.id;
            renderTabs();
            updateUrls(false);
          });
          tabList.appendChild(btn);
        });
      }

      function renderLangButtons() {
        let cur = 'en';
        try { cur = localStorage.getItem('divyajyoti_lang') || 'en'; } catch (_) {}
        langRow.querySelectorAll('[data-lang]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.lang === cur);
        });
      }

      sizeRow.querySelectorAll('[data-size]').forEach(btn => {
        btn.addEventListener('click', () => {
          const parts = btn.dataset.size.split('x').map(Number);
          width = parts[0];
          height = parts[1];
          sizeRow.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          updateMeta();
        });
      });

      rotateBtn.addEventListener('click', () => {
        landscape = !landscape;
        rotateBtn.classList.toggle('active', landscape);
        updateMeta();
      });

      langRow.querySelectorAll('[data-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          const lang = btn.dataset.lang;
          try { localStorage.setItem('divyajyoti_lang', lang); } catch (_) {}
          renderLangButtons();
          frame.contentWindow ? frame.contentWindow.location.reload() : (frame.src = '/#' + activeTab);
        });
      });

      reloadBtn.addEventListener('click', () => {
        frame.contentWindow ? frame.contentWindow.location.reload() : (frame.src = '/#' + activeTab);
      });

      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(lanLink.textContent || '');
          copyBtn.textContent = 'Copied!';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
        } catch (_) {}
      });

      frame.addEventListener('load', () => {
        try {
          const doc = frame.contentDocument;
          if (doc && doc.head && !doc.getElementById('phone-thin-scroll')) {
            const st = doc.createElement('style');
            st.id = 'phone-thin-scroll';
            st.textContent =
              'html { scrollbar-width: none; } html::-webkit-scrollbar { width: 0px; height: 0px; } *::-webkit-scrollbar { width: 3px; height: 3px; }';
            doc.head.appendChild(st);
          }
          if (frame.contentWindow) {
            frame.contentWindow.addEventListener('hashchange', () => {
              const h = (frame.contentWindow.location.hash || '').replace('#', '').trim();
              if (h && h !== activeTab && TABS.some(t => t.id === h)) {
                activeTab = h;
                renderTabs();
                lanLink.href = lanBase + '/#' + activeTab;
                lanLink.textContent = lanBase + '/#' + activeTab;
                openAppBtn.href = '/#' + activeTab;
              }
            });
          }
        } catch (_) {}
      });

      renderTabs();
      renderLangButtons();
      updateMeta();
      updateUrls(true);
    })();
  </script>
</body>
</html>`;
}

function attachDevRoutes(
  middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void },
  getPort: () => number
) {
  middlewares.use((req, res, next) => {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/__lan-url') {
      const url = getPreferredLanUrl(getPort());
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ url }));
      return;
    }
    if (reqPath === '/phone' || reqPath === '/phone/') {
      const url = getPreferredLanUrl(getPort());
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(renderStandalonePhoneHtml(url));
      return;
    }
    next();
  });
}

function lanUrlDiscoveryPlugin(): Plugin {
  return {
    name: 'divyajyoti-lan-url',
    configureServer(server) {
      attachDevRoutes(server.middlewares, () => {
        const addr = server.httpServer?.address();
        return typeof addr === 'object' && addr ? addr.port : 5173;
      });
    },
    configurePreviewServer(server) {
      attachDevRoutes(server.middlewares, () => {
        const addr = server.httpServer?.address();
        return typeof addr === 'object' && addr ? addr.port : 4173;
      });
    },
  };
}

// https://vitejs.dev/config/
// `npm run dev:https` — browsers give the compass and GPS only to https pages. The certificate is
// made on this computer by scripts/make-dev-cert.ps1, so a phone shows a warning once.
const httpsDev = process.env.DJ_HTTPS === '1' && existsSync('.certs/dev.pfx');

export default defineConfig({
  plugins: [react(), lanUrlDiscoveryPlugin()],
  server: {
    port: httpsDev ? 5443 : 5173,
    host: true,
    https: httpsDev ? { pfx: readFileSync('.certs/dev.pfx'), passphrase: 'dev' } : undefined,
  },
});
