const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 3806;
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
  const tempDir = path.join(process.env.TEMP, 'edge_back_mobile_' + Date.now());
  const proc = spawn(edgePath, ['--headless=new', '--remote-debugging-port=9706', `--user-data-dir=${tempDir}`, 'about:blank']);

  for (let i = 0; i < 30; i++) {
    try { const res = await fetch('http://127.0.0.1:9706/json/version'); if (res.ok) break; } catch (e) {}
    await new Promise(r => setTimeout(r, 200));
  }

  const tabRes = await fetch(`http://127.0.0.1:9706/json/new?http://localhost:${PORT}/project.html`, { method: 'PUT' });
  const tab = await tabRes.json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  let id = 1;
  const callbacks = new Map();
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id && callbacks.has(d.id)) { callbacks.get(d.id)(d); callbacks.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const msgId = id++; callbacks.set(msgId, r); ws.send(JSON.stringify({ id: msgId, method, params })); });
  await new Promise(r => ws.onopen = r);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  for (let i = 0; i < 30; i++) {
    const res = await send('Runtime.evaluate', { expression: `!!document.querySelector('.project-header__back')`, returnByValue: true });
    if (res.result.result.value) break;
    await new Promise(r => setTimeout(r, 200));
  }

  // Update in-page back icon to left chevron
  await send('Runtime.evaluate', {
    expression: `
      (() => {
        const back = document.querySelector('.project-header__back');
        if (back) {
          back.innerHTML = \`
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <span>Back</span>
          \`;
        }
      })()
    `
  });
  await new Promise(r => setTimeout(r, 300));

  const ss = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'test_back_mobile.png'), Buffer.from(ss.result.data, 'base64'));

  try { ws.close(); } catch(e) {}
  try { proc.kill(); } catch(e) {}
  server.close(() => process.exit(0));
});
