const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');
const https = require('node:https');
const { createHash } = require('node:crypto');
const discordPresence = require('./discord-presence.cjs');

const ALLOWED_UPDATE_HOSTS = new Set(['github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com']);

function downloadFile(url, destination, onProgress = () => {}, redirects = 0, expectedSha256 = '') {
  return new Promise((resolve, reject) => {
    if (redirects > 8) return reject(new Error('Zu viele Weiterleitungen beim Update.'));
    let parsed;
    try { parsed = new URL(url); } catch { return reject(new Error('Ungültige Update-URL.')); }
    if (parsed.protocol !== 'https:' || !ALLOWED_UPDATE_HOSTS.has(parsed.hostname)) return reject(new Error('Update-Quelle wurde aus Sicherheitsgründen abgelehnt.'));
    const expected = String(expectedSha256 || '').trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(expected)) return reject(new Error('Update-Prüfsumme fehlt oder ist ungültig.'));
    const request = https.get(parsed, { headers: { 'User-Agent': 'DONT-STOP-Updater/1.0', Accept: 'application/octet-stream' } }, response => {
      const status = response.statusCode || 0;
      if ([301,302,303,307,308].includes(status) && response.headers.location) {
        response.resume();
        return downloadFile(new URL(response.headers.location, parsed).toString(), destination, onProgress, redirects + 1, expected).then(resolve, reject);
      }
      if (status < 200 || status >= 300) { response.resume(); return reject(new Error(`Update-Download fehlgeschlagen (HTTP ${status}).`)); }
      const total = Number(response.headers['content-length'] || 0);
      const maxBytes = 200 * 1024 * 1024;
      if (total > maxBytes) { response.resume(); return reject(new Error('Update-Datei ist unerwartet groß.')); }
      const digest = createHash('sha256');
      let received = 0;
      onProgress({ stage: 'downloading', percent: total > 0 ? 0 : null, received, total });
      const output = fs.createWriteStream(destination);
      let settled = false;
      const fail = error => { if (settled) return; settled = true; output.destroy(); try { fs.unlinkSync(destination); } catch {} reject(error); };
      response.on('data', chunk => {
        received += chunk.length;
        digest.update(chunk);
        if (received > maxBytes) { fail(new Error('Update-Datei ist unerwartet groß.')); response.destroy(); return; }
        const percent = total > 0 ? Math.min(99, Math.floor(received / total * 100)) : null;
        onProgress({ stage: 'downloading', percent, received, total });
      });
      response.on('error', fail); output.on('error', fail);
      output.on('finish', () => {
        output.close(error => {
          if (error) return fail(error);
          if (settled) return;
          const actual = digest.digest('hex');
          if (actual !== expected) return fail(new Error('Update-Datei konnte nicht verifiziert werden.'));
          settled = true;
          onProgress({ stage: 'downloaded', percent: 100, received, total: total || received });
          resolve(destination);
        });
      });
      response.pipe(output);
    });
    request.on('error', reject); request.setTimeout(120000, () => request.destroy(new Error('Update-Download ist abgelaufen.')));
  });
}

ipcMain.handle('dont-stop:download-and-install', async (event, payload) => {
  if (process.platform !== 'win32') throw new Error('Der Windows-Updater ist nur unter Windows verfügbar.');
  const updateUrl = typeof payload === 'string' ? payload : String(payload?.url || '');
  const expectedSha256 = typeof payload === 'object' && payload ? String(payload.sha256 || '').trim() : '';
  let parsed; try { parsed = new URL(updateUrl); } catch { throw new Error('Ungültige Update-URL.'); }
  if (!/^[a-f0-9]{64}$/i.test(expectedSha256)) throw new Error('Update-Prüfsumme fehlt oder ist ungültig.');
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || parsed.pathname !== '/stikerpo-spec/DONT-STOP/releases/download/windows-latest/DONT-STOP-Setup.exe') throw new Error('Ungültige Update-Quelle.');
  const destination = path.join(os.tmpdir(), `DONT-STOP-update-${Date.now()}.exe`);
  const sendProgress = progress => {
    try { if (!event.sender.isDestroyed()) event.sender.send('dont-stop:update-progress', progress); } catch {}
  };
  await downloadFile(updateUrl, destination, sendProgress, 0, expectedSha256);
  sendProgress({ stage: 'installing', percent: 100 });
  const child = spawn(destination, ['/S', '--force-run'], { detached: true, stdio: 'ignore', windowsHide: true });
  child.unref();
  setTimeout(() => app.quit(), 650);
  return { started: true };
});

ipcMain.handle('dont-stop:open-external', async (_event, targetUrl) => {
  let parsed;
  try { parsed = new URL(targetUrl); } catch { return { ok: false }; }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'discord.gg' || parsed.pathname !== '/JNr2xUZfkn') return { ok: false };
  await shell.openExternal(parsed.toString());
  return { ok: true };
});

ipcMain.handle('dont-stop:discord-update', async (_event, payload = {}) => {
  if (process.platform !== 'win32') return { ok: false };
  try { return { ok: await discordPresence.update(payload) }; } catch { return { ok: false }; }
});

ipcMain.handle('dont-stop:discord-clear', async () => {
  if (process.platform !== 'win32') return { ok: false };
  try { discordPresence.clear(); return { ok: true }; } catch { return { ok: false }; }
});

const createWindow = () => {
  const win = new BrowserWindow({ width: 560, height: 900, minWidth: 420, minHeight: 650, backgroundColor: '#050711', title: "DON'T STOP", autoHideMenuBar: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.cjs') } });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, '..', 'game-3d.html'));
};

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('before-quit', () => { try { discordPresence.clear(); discordPresence.disconnect(); } catch {} });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
