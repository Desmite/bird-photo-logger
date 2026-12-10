const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

function createLibrary(rootDir) {
  const originalsDir = path.join(rootDir, 'originals');
  const stateFile = path.join(rootDir, 'birds.json');
  const manifestFile = path.join(rootDir, 'originals.json');
  let manifest = {};

  function ensure() {
    fs.mkdirSync(originalsDir, { recursive: true });
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
      manifest = parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
      if (err.code !== 'ENOENT') console.warn('Could not read originals manifest:', err.message);
      manifest = {};
    }
  }

  function writeManifest() {
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  }

  function fileBase(id) {
    return crypto.createHash('sha1').update(String(id)).digest('hex');
  }

  function safeName(name) {
    return path.basename(String(name || '')).replace(/[\u0000-\u001f]/g, '').slice(0, 200);
  }

  function extFor(name, type) {
    const fromName = path.extname(safeName(name)).toLowerCase();
    if (/^\.[a-z0-9]{1,6}$/.test(fromName)) return fromName;
    const map = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'image/bmp': '.bmp',
      'image/avif': '.avif',
      'image/heic': '.heic',
      'image/heif': '.heif',
      'image/tiff': '.tiff',
    };
    return map[type] || '.bin';
  }

  async function getState() {
    try {
      return JSON.parse(await fsp.readFile(stateFile, 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return null;
      throw err;
    }
  }

  async function saveState(state) {
    const tmp = stateFile + '.tmp';
    await fsp.writeFile(tmp, JSON.stringify(state, null, 2));
    await fsp.rename(tmp, stateFile);
  }

  async function putOriginal(payload) {
    const { id, name, type, buffer } = payload || {};
    if (!id) throw new Error('Missing photo id.');
    const previous = manifest[id];
    if (previous) {
      try {
        await fsp.unlink(path.join(originalsDir, previous.file));
      } catch (err) {
        if (err.code !== 'ENOENT') console.warn('Could not replace old original:', err.message);
      }
    }
    const file = fileBase(id) + extFor(name, type);
    const data = Buffer.from(buffer);
    await fsp.writeFile(path.join(originalsDir, file), data);
    manifest[id] = { file, name: safeName(name), type: type || '', size: data.length };
    writeManifest();
    return manifest[id];
  }

  async function getOriginal(id) {
    const entry = manifest[id];
    if (!entry) return null;
    const data = await fsp.readFile(path.join(originalsDir, entry.file));
    const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    return { buffer, name: entry.name, type: entry.type, size: entry.size };
  }

  async function deleteOriginal(id) {
    const entry = manifest[id];
    if (!entry) return false;
    try {
      await fsp.unlink(path.join(originalsDir, entry.file));
    } catch (err) {
      if (err.code !== 'ENOENT') console.warn('Could not delete original:', err.message);
    }
    delete manifest[id];
    writeManifest();
    return true;
  }

  async function replaceOriginals(entries) {
    await fsp.rm(originalsDir, { recursive: true, force: true });
    await fsp.mkdir(originalsDir, { recursive: true });
    manifest = {};
    for (const entry of entries || []) {
      if (!entry || !entry.id) continue;
      const file = fileBase(entry.id) + extFor(entry.name, entry.type);
      const data = Buffer.from(entry.buffer);
      await fsp.writeFile(path.join(originalsDir, file), data);
      manifest[entry.id] = {
        file,
        name: safeName(entry.name),
        type: entry.type || '',
        size: data.length,
      };
    }
    writeManifest();
    return Object.keys(manifest).length;
  }

  return {
    rootDir,
    originalsDir,
    ensure,
    getState,
    saveState,
    putOriginal,
    getOriginal,
    deleteOriginal,
    replaceOriginals,
  };
}

module.exports = { createLibrary };
