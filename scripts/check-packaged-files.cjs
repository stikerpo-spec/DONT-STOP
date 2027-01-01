'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../package.json');
const androidWorkflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/android-build.yml'), 'utf8');

const androidCopyMatch = androidWorkflow.match(/^\s*cp (.+) www\/$/m);
assert.ok(androidCopyMatch, 'Android workflow must have a single explicit web-bundle copy command.');
const androidCopyFiles = new Set(androidCopyMatch[1].split(/\s+/).filter(item => item && !item.includes('*')));
const androidWildcardAssets = androidWorkflow.includes('cp assets/*.svg www/assets/');
const windowsFiles = new Set(pkg.build.files.filter(item => !item.includes('*')));

const pages = [
  'index.html','progress.html','settings.html','game.html','game-3d.html',
  'story.html','online.html','admin.html','terms.html','privacy.html'
];
const localRefs = (html, attribute) => Array.from(
  html.matchAll(new RegExp("\\b" + attribute + "=[\"']([^\"']+)[\"']", "gi")),
  match => match[1]
);
const isExternal = value => /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value);
const localPath = value => decodeURIComponent(value.split(/[?#]/, 1)[0].replace(/^\.\//, ''));

for (const page of pages) {
  assert.ok(fs.existsSync(page), 'Missing source page ' + page);
  assert.ok(windowsFiles.has(page), 'Windows installer must include page ' + page);
  assert.ok(androidCopyFiles.has(page), 'Android app bundle must include page ' + page);

  const html = fs.readFileSync(page, 'utf8');
  for (const attribute of ['src','href']) {
    for (const ref of localRefs(html, attribute)) {
      if (isExternal(ref)) continue;
      const target = localPath(ref);
      if (!target || target.startsWith('mailto:') || target.startsWith('tel:')) continue;
      assert.ok(fs.existsSync(target), page + ' references a missing local file: ' + ref);
      if (attribute === 'src' && /\.js(?:$|[?#])/i.test(ref)) {
        assert.ok(windowsFiles.has(target), 'Windows installer is missing script ' + target + ' referenced by ' + page);
        assert.ok(androidCopyFiles.has(target), 'Android bundle is missing script ' + target + ' referenced by ' + page);
      }
      if (attribute === 'href' && /\.html(?:$|[?#])/i.test(ref)) {
        assert.ok(windowsFiles.has(target), 'Windows installer is missing page ' + target + ' linked from ' + page);
        assert.ok(androidCopyFiles.has(target), 'Android bundle is missing page ' + target + ' linked from ' + page);
      }
      if (target.startsWith('assets/')) {
        assert.ok(pkg.build.files.some(item => item === 'assets/**/*'), 'Windows installer must include local assets.');
        assert.ok(androidWildcardAssets, 'Android bundle must copy local SVG assets.');
      }
    }
  }
}

assert.ok(pkg.build.files.includes('game-3d.html') && pkg.build.files.includes('game-3d.js'), 'The canonical 3D runner must be present in Windows packaging.');
assert.ok(androidCopyFiles.has('game-3d.html') && androidCopyFiles.has('game-3d.js'), 'The canonical 3D runner must be present in Android packaging.');
assert.ok(!pkg.build.files.includes('game-stable.js') && !androidCopyFiles.has('game-stable.js'), 'The retired 2D engine must not ship in either app package.');
console.log('Package-integrity checks passed: all local HTML, scripts, linked pages and assets exist in Windows and Android packages.');
