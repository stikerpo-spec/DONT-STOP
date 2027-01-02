'use strict';

const API_VERSION = '2022-11-28';
const VALID_PLATFORMS = new Set(['android', 'windows']);

function applyReleaseMetadata(source, platform, sha256) {
  if (!VALID_PLATFORMS.has(platform)) throw new Error('Unsupported release platform.');
  const checksum = String(sha256 || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(checksum)) throw new Error('A valid SHA-256 checksum is required.');
  const manifest = JSON.parse(JSON.stringify(source));
  if (!manifest.downloads || typeof manifest.downloads !== 'object') {
    throw new Error('Release manifest is missing download metadata.');
  }
  manifest.downloads[platform + 'Sha256'] = checksum;
  if (platform === 'android') manifest.androidUpdateAvailable = true;
  return manifest;
}

async function updateMainManifest({ repository, token, platform, sha256, fetchImpl = fetch }) {
  if (!repository || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    throw new Error('GITHUB_REPOSITORY is missing or invalid.');
  }
  if (!token) throw new Error('GitHub Actions token is missing.');
  const endpoint = 'https://api.github.com/repos/' + repository + '/contents/update-manifest.json';
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: 'Bearer ' + token,
    'X-GitHub-Api-Version': API_VERSION,
    'User-Agent': 'DONT-STOP-release-manifest'
  };

  for (let attempt = 1; attempt <= 5; attempt++) {
    const readResponse = await fetchImpl(endpoint + '?ref=main', { headers });
    if (!readResponse.ok) throw new Error('Could not read the current main update manifest (HTTP ' + readResponse.status + ').');
    const file = await readResponse.json();
    if (!file || typeof file.sha !== 'string' || typeof file.content !== 'string') {
      throw new Error('GitHub returned an invalid update manifest file.');
    }

    const currentText = Buffer.from(file.content.replace(/\s/g, ''), 'base64').toString('utf8');
    const current = JSON.parse(currentText);
    const next = applyReleaseMetadata(current, platform, sha256);
    if (JSON.stringify(current) === JSON.stringify(next)) {
      return { updated: false, sha: file.sha, manifest: current };
    }

    const body = {
      message: 'Publish ' + platform + ' release checksum for v' + String(next.version || 'unknown') + ' [skip ci]',
      content: Buffer.from(JSON.stringify(next, null, 2) + '\n', 'utf8').toString('base64'),
      sha: file.sha,
      branch: 'main'
    };
    const writeResponse = await fetchImpl(endpoint, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (writeResponse.ok) {
      const result = await writeResponse.json();
      return { updated: true, sha: result.content?.sha || null, manifest: next };
    }
    if (writeResponse.status !== 409 && writeResponse.status !== 422) {
      const detail = await writeResponse.text();
      throw new Error('Could not update main manifest (HTTP ' + writeResponse.status + '): ' + detail.slice(0, 400));
    }
  }
  throw new Error('The main update manifest changed repeatedly; checksum update could not be committed safely.');
}

if (require.main === module) {
  updateMainManifest({
    repository: process.env.GITHUB_REPOSITORY,
    token: process.env.GH_TOKEN || process.env.GITHUB_TOKEN,
    platform: process.env.RELEASE_PLATFORM,
    sha256: process.env.RELEASE_SHA256
  }).then(result => {
    console.log(result.updated ? 'Release checksum published in main manifest.' : 'Release checksum was already up to date.');
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { applyReleaseMetadata, updateMainManifest };
