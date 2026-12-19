import { readdir, realpath, lstat } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { musicRoot, formats } from '../config/music.js';
import { digest } from '../utils/crypto.js';
export async function catalog(root = musicRoot) {
  root = resolve(root);
  const tracks = [];
  for (const folder of ['', 'custom']) {
    const dir = join(root, folder);
    try {
      if (await realpath(dir) !== dir) continue;
      for (const entry of await readdir(dir, {withFileTypes: true})) {
        const match = /^([a-z0-9][a-z0-9 _-]{0,99})\.(mp3|wav|ogg)$/i.exec(entry.name);
        if (!entry.isFile() || !match) continue;
        const path = join(dir, entry.name);
        try { if (!(await lstat(path)).isFile() || dirname(await realpath(path)) !== dir) continue; }
        catch (err) { if (err.code === 'ENOENT') continue; throw err; }
        const id = digest(`${folder}/${entry.name}`);
        const title = match[1].replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tracks.push({id, title, collection: folder ? "custom" : "main", format: match[2].toUpperCase(), url: `/api/music/${id}`, path, type: formats[match[2].toLowerCase()]});
      }
    } catch (err) { if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err; }
  }
  return tracks.sort((a,b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}
export const publicTrack = ({id,title,url}) => ({id,title,url});
export const findTrack = async id => id ? (await catalog()).find(track => track.id === id) : undefined;
