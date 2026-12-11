const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 3805;
const ROOT_DIR = 'C:/Users/HP/Downloads/Portfolio';
const ARTIFACT_DIR = 'C:/Users/HP/.gemini/antigravity/brain/de785c08-62a6-4182-bae4-83e118f07f2f';

const server = http.createServer((req, res) => {
  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/') reqPath = '/project.html';
  const filePath = path.join(ROOT_DIR, reqPath);
  if (!fs.existsSync(filePath)) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(filePath).toLowerCase();
  const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg'
  };
  const stat = fs.statSync(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Content-Length': stat.size });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, async () => {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const tempDir = path.join(process.env.TEMP, 'edge_back_style_' + Date.now());
  const proc = spawn(edgePath, ['--headless=new', '--remote-debugging-port=9705', `--user-data-dir=${tempDir}`, 'about:blank']);

  for (let i = 0; i < 30; i++) {
    try { const res = await fetch('http://127.0.0.1:9705/json/version'); if (res.ok) break; } catch (e) {}
    await new Promise(r => setTimeout(r, 200));
  }

  const tabRes = await fetch(`http://127.0.0.1:9705/json/new?http://localhost:${PORT}/project.html`, { method: 'PUT' });
  const tab = await tabRes.json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  let id = 1;
  const callbacks = new Map();
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id && callbacks.has(d.id)) { callbacks.get(d.id)(d); callbacks.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const msgId = id++; callbacks.set(msgId, r); ws.send(JSON.stringify({ id: msgId, method, params })); });
  await new Promise(r => ws.onopen = r);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });

  for (let i = 0; i < 30; i++) {
    const res = await send('Runtime.evaluate', { expression: `!!document.querySelector('.case-study-nav')`, returnByValue: true });
    if (res.result.result.value) break;
    await new Promise(r => setTimeout(r, 200));
  }

  // Inject the prototype back style into .case-study-nav and test
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        let style = document.getElementById('test-back-style');
        if (!style) {
          style = document.createElement('style');
          style.id = 'test-back-style';
          document.head.appendChild(style);
        }
        style.textContent = \`
          .case-study-nav__back {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 13.5px;
            font-weight: 500;
            color: #737373;
            text-decoration: none;
            margin-bottom: 20px;
            cursor: pointer;
            transition: color 0.15s ease;
            user-select: none;
          }
          .case-study-nav__back:hover {
            color: #111111;
          }
          .case-study-nav__back svg {
            width: 14px;
            height: 14px;
            stroke-width: 2.2;
            transition: transform 0.15s ease;
          }
          .case-study-nav__back:hover svg {
            transform: translateX(-2px);
          }
          @media (min-width: 1081px) {
            .project-header {
              display: none !important;
            }
          }
        \`;

        const nav = document.querySelector('.case-study-nav');
        if (nav && !nav.querySelector('.case-study-nav__back')) {
          const back = document.createElement('a');
          back.className = 'case-study-nav__back';
          back.href = 'index.html';
          back.innerHTML = \`
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <span>Back</span>
          \`;
          nav.insertBefore(back, nav.firstChild);
        }
      })()
    `
  });
  await new Promise(r => setTimeout(r, 400));

  // Screenshot desktop left rail and page
  const ssDesktop = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_back_desktop.png'), Buffer.from(ssDesktop.result.data, 'base64'));

  // Crop / zoom in on the left rail
  await send('Emulation.setDeviceMetricsOverride', { width: 400, height: 600, deviceScaleFactor: 2, mobile: false });
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const nav = document.querySelector('.case-study-nav');
        nav.style.position = 'static';
        nav.style.transform = 'none';
        nav.style.padding = '40px 30px';
        document.body.innerHTML = '';
        document.body.appendChild(nav);
      })()
    `
  });
  await new Promise(r => setTimeout(r, 300));
  const ssRail = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_back_rail_zoom.png'), Buffer.from(ssRail.result.data, 'base64'));

  try { ws.close(); } catch(e) {}
  try { proc.kill(); } catch(e) {}
  server.close(() => process.exit(0));
});
