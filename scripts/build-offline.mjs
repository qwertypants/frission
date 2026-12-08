import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import { setupOffline } from './service-worker.js';

const outDir = fileURLToPath(new URL('../dist/', import.meta.url));

async function listFiles(directory) {
  const entries = await readdir(join(outDir, directory), { withFileTypes: true });
  const paths = await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : path;
  }));
  return paths.flat();
}

const paths = (await listFiles('')).filter(path => path !== 'sw.js').sort();
const files = await Promise.all(paths.map(async path => {
  const url = path.split(sep).map(encodeURIComponent).join('/');
  const content = await readFile(join(outDir, path));
  const integrity = `sha384-${createHash('sha384').update(content).digest('base64')}`;
  return { url, integrity };
}));

const worker = setupOffline.toString();
const version = createHash('sha256').update(worker).update(JSON.stringify(files)).digest('hex');
await writeFile(join(outDir, 'sw.js'), `(${worker})(${JSON.stringify({ version, files })});\n`);
