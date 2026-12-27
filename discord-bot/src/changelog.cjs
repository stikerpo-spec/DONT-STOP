'use strict';

const BRAND_COLOR = 0x31cfe0;
const MAX_FIELD_LENGTH = 1024;

function clip(value, maxLength) {
  const text = String(value ?? '').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function normalizeBullets(value) {
  if (!value) return '';
  const lines = String(value).split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const clean = line.replace(/^[-*•]\s*/, '').trim();
    return clean ? `• ${clean}` : '';
  }).filter(Boolean);
  return clip(lines.join('\n'), MAX_FIELD_LENGTH);
}

function safeHttpsUrl(value) {
  if (!value) return null;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch { return null; }
}

function parseReleaseNotes(markdown) {
  const groups = { summary: [], bugFixes: [], newFeatures: [], improvements: [] };
  let current = 'summary';
  const classifyHeading = heading => {
    const h = heading.toLowerCase();
    if (/bug|fix|stabil|security|crash|problem/.test(h)) return 'bugFixes';
    if (/new feature|feature|neu|animation|world|level|content|truh|chest/.test(h)) return 'newFeatures';
    if (/improv|performance|optim|design|ui|balance|quality|verbesser/.test(h)) return 'improvements';
    return 'summary';
  };
  for (const rawLine of String(markdown ?? '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || /^(-{3,}|\*{3,}|_{3,})$/.test(line)) continue;
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (heading) { current = classifyHeading(heading[1]); continue; }
    if (/^\[[^\]]+\]\([^)]*\)$/.test(line)) continue;
    groups[current].push(line);
  }
  return Object.fromEntries(Object.entries(groups).map(([key, lines]) => [key, lines.join('\n').trim()]));
}

function buildChangelogPayload(options = {}) {
  const version = clip(options.version || 'LATEST', 60);
  const title = clip(options.title || `DON'T STOP ${version}`, 240);
  const summary = clip(options.summary || 'A new official update is ready. Check out what has changed below.', 1000);
  const platform = clip(options.platform || 'GAME UPDATE', 40).toUpperCase();
  const fields = [
    ['🛠️  BUG FIXES', normalizeBullets(options.bugFixes)],
    ['✨  NEW FEATURES', normalizeBullets(options.newFeatures)],
    ['⚡  IMPROVEMENTS', normalizeBullets(options.improvements)]
  ].filter(([, value]) => value);
  if (!fields.length) fields.push(["📦  WHAT'S INCLUDED", clip(summary, MAX_FIELD_LENGTH)]);
  const embed = {
    color: BRAND_COLOR,
    author: { name: "DON'T STOP  |  OFFICIAL UPDATE" },
    title: `🚀  UPDATE ${version} IS LIVE`,
    description: `**${title}**\n${summary}`,
    fields: [
      { name: 'VERSION', value: `\`${version}\``, inline: true },
      { name: 'PLATFORM', value: platform, inline: true },
      ...fields.map(([name, value]) => ({ name, value, inline: false }))
    ],
    footer: { text: "DON'T STOP  •  OFFICIAL COMMUNITY  •  KEEP MOVING" },
    timestamp: options.timestamp || new Date().toISOString()
  };
  const buttons = [];
  const releaseUrl = safeHttpsUrl(options.releaseUrl);
  const windowsUrl = safeHttpsUrl(options.windowsUrl);
  const androidUrl = safeHttpsUrl(options.androidUrl);
  if (releaseUrl) buttons.push({ type: 2, style: 5, label: 'FULL CHANGELOG', url: releaseUrl });
  if (windowsUrl) buttons.push({ type: 2, style: 5, label: 'WINDOWS DOWNLOAD', url: windowsUrl });
  if (androidUrl) buttons.push({ type: 2, style: 5, label: 'ANDROID DOWNLOAD', url: androidUrl });
  const payload = { allowed_mentions: { parse: [] }, embeds: [embed] };
  if (buttons.length) payload.components = [{ type: 1, components: buttons.slice(0, 5) }];
  return payload;
}

module.exports = { BRAND_COLOR, buildChangelogPayload, normalizeBullets, parseReleaseNotes, safeHttpsUrl };
