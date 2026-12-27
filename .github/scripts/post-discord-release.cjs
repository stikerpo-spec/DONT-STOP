'use strict';
const { buildChangelogPayload, parseReleaseNotes } = require('../../discord-bot/src/changelog.cjs');
function findAsset(assets, pattern) {
  const match = assets.find(asset => pattern.test(asset.name || ''));
  return match?.browser_download_url || null;
}
async function main() {
  const webhook = process.env.DISCORD_WEBHOOK;
  if (!webhook) { console.log('DISCORD_CHANGELOG_WEBHOOK is not configured; skipping Discord announcement.'); return; }
  const tag = process.env.RELEASE_TAG || 'latest';
  const title = process.env.RELEASE_NAME || `DON'T STOP ${tag}`;
  const releaseUrl = process.env.RELEASE_URL;
  const rawBody = process.env.RELEASE_BODY || '';
  let assets = [];
  try { assets = JSON.parse(process.env.RELEASE_ASSETS || '[]'); } catch { assets = []; }
  const windowsUrl = findAsset(assets, /\.(exe|msi)$/i);
  const androidUrl = findAsset(assets, /\.apk$/i);
  const isWindows = /^windows[-_]/i.test(tag) || Boolean(windowsUrl);
  const isAndroid = /^android[-_]/i.test(tag) || Boolean(androidUrl);
  const platform = isWindows ? 'WINDOWS' : isAndroid ? 'ANDROID' : 'GAME UPDATE';
  const notes = parseReleaseNotes(rawBody);
  const payload = buildChangelogPayload({
    version: tag, title,
    summary: notes.summary || `A new ${platform} build of DON'T STOP is now available. Open the full release for every detail.`,
    bugFixes: notes.bugFixes, newFeatures: notes.newFeatures, improvements: notes.improvements,
    platform, releaseUrl, windowsUrl, androidUrl,
    timestamp: process.env.RELEASE_PUBLISHED_AT || new Date().toISOString()
  });
  const response = await fetch(webhook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Discord webhook failed: HTTP ${response.status} ${details.slice(0, 500)}`);
  }
  console.log(`Posted ${platform} release ${tag} to Discord.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
