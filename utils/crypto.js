import { randomBytes, createHash, timingSafeEqual, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export const token = (size = 32) => randomBytes(size).toString('hex');
export const digest = value => createHash('sha256').update(value).digest('hex');
export function matches(a, b) {
  const hash = /^[a-f0-9]{64}$/;
  return typeof a === 'string' && typeof b === 'string' && hash.test(a) && hash.test(b) && timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
export const codeHash = async (code, salt) => (await derive(code, salt, 32)).toString('hex');
