import { fileURLToPath } from 'node:url';
export const musicRoot = fileURLToPath(new URL('../public/music/', import.meta.url));
export const formats = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };
