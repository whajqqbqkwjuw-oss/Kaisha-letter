import Letter from '../models/Letter.js';
import { token, digest, matches, codeHash } from '../utils/crypto.js';
import { requireThat as check } from '../utils/errors.js';
import { content, privacy, object, contentKeys, privacyKeys, secret, validCode, galleryQuery } from '../utils/validators.js';
import { findTrack, publicTrack } from './musicService.js';
const publicFields = ['publicId','sender','recipient','title','description','category','createdAt'];
const pick = (letter, keys) => Object.fromEntries(keys.map(key => [key, letter[key]]));
const view = letter => pick(letter, [...publicFields,'message','theme','font','animation','envelope','music']);
const managed = letter => ({...view(letter), ...pick(letter, ['privacy','gallery','expiresAt','revoked','updatedAt'])});
async function readable(letter) {
  const track = await findTrack(letter.music);
  return {...view(letter), track: track ? publicTrack(track) : null};
}
async function ensureMusic(data) { if (data.music) check(await findTrack(data.music), 'Selected music is unavailable.'); }
async function applyPrivacy(letter, data) {
  const previous = letter.privacy;
  letter.set(privacy(data, letter));
  let shareToken;
  if (letter.privacy === 'private' && previous !== 'private') {
    shareToken = token(); letter.shareHash = digest(shareToken);
  } else if (letter.privacy !== 'private') letter.shareHash = undefined;
  if (letter.privacy === 'code' && data.accessCode) {
    letter.accessSalt = token(16); letter.accessHash = await codeHash(data.accessCode, letter.accessSalt);
  } else if (letter.privacy !== 'code') { letter.accessSalt = undefined; letter.accessHash = undefined; }
  return shareToken;
}
export function letterService(Model = Letter) {
  async function find(id, fields = '') {
    const letter = await Model.findOne({publicId: id}).select(fields);
    check(letter, 'Letter not found.', 404); return letter;
  }
  async function access(id, fields) {
    const letter = await find(id, fields);
    check(!letter.revoked && (!letter.expiresAt || +letter.expiresAt > Date.now()), 'This letter has expired or been revoked.', 410);
    return letter;
  }
  async function authorize(id, authorization) {
    const key = /^Bearer ([a-f0-9]{64})$/.exec(authorization || '')?.[1];
    check(key, 'Enter your management key.', 401);
    const letter = await find(id, '+managementHash');
    check(matches(digest(key), letter.managementHash), 'Invalid management key.', 403); return letter;
  }
  return {
    async create(body) {
      object(body, [...contentKeys,...privacyKeys]);
      const data = content(body, true); await ensureMusic(data);
      const managementToken = token();
      const letter = new Model({...data, publicId: token(16), managementHash: digest(managementToken)});
      const shareToken = await applyPrivacy(letter, body); await letter.save();
      return {letter: managed(letter), managementToken, shareToken};
    },
    async gallery(query) {
      const {q, category, page} = galleryQuery(query);
      const filter = {privacy: 'public', gallery: true, revoked: false, $or: [{expiresAt: null}, {expiresAt: {$gt: new Date()}}]};
      if (category) filter.category = category;
      if (q) filter.$and = [{$or: ['title','description','sender'].map(key => ({[key]: new RegExp(q, 'i')}))}];
      const size = 9;
      const rows = await Model.find(filter).select(publicFields.join(' ')).sort({createdAt: -1, publicId: 1}).skip((page - 1) * size).limit(size + 1).maxTimeMS(4000).lean();
      return {letters: rows.slice(0,size).map(row => pick(row,publicFields)), page, hasNext: rows.length > size};
    },
    async get(id) {
      const letter = await access(id);
      check(letter.privacy === 'public', 'This letter requires a private link or access code.', 401);
      return readable(letter);
    },
    async unlock(id, body) {
      object(body, ['shareToken','accessCode']);
      check(Object.keys(body).length === 1, 'Supply one access credential.');
      if ('shareToken' in body) check(typeof body.shareToken === 'string' && secret.test(body.shareToken), 'Invalid private link.');
      else validCode(body.accessCode);
      const letter = await access(id, '+shareHash +accessHash +accessSalt');
      if (letter.privacy === 'private') check(body.shareToken && matches(digest(body.shareToken), letter.shareHash), 'Invalid private link.', 403);
      else if (letter.privacy === 'code') check(body.accessCode && matches(await codeHash(body.accessCode, letter.accessSalt), letter.accessHash), 'Incorrect access code.', 403);
      else return readable(letter);
      // Re-read after asynchronous verification so privacy changes during scrypt invalidate the attempt.
      const latest = await access(id, '+shareHash +accessHash +accessSalt');
      check(latest.privacy === letter.privacy && latest.shareHash === letter.shareHash && latest.accessHash === letter.accessHash, 'Access settings changed. Try again.', 403);
      return readable(latest);
    },
    async manage(id, auth) { return managed(await authorize(id,auth)); },
    async edit(id, auth, body) {
      const letter = await authorize(id,auth); object(body, contentKeys);
      const data = content(body); await ensureMusic(data); letter.set(data); await letter.save(); return managed(letter);
    },
    async changePrivacy(id, auth, body) {
      const letter = await authorize(id,auth); object(body, privacyKeys);
      const shareToken = await applyPrivacy(letter,body); await letter.save(); return {letter: managed(letter), shareToken};
    },
    async regenerate(id, auth) {
      const letter = await authorize(id,auth);
      check(letter.privacy === 'private' && !letter.revoked, 'Only non-revoked private links can be regenerated.', 409);
      const shareToken = token(); letter.shareHash = digest(shareToken); await letter.save(); return {shareToken};
    },
    async revoke(id, auth) { const letter = await authorize(id,auth); letter.revoked = true; await letter.save(); return managed(letter); },
    async remove(id, auth) { const letter = await authorize(id,auth); await letter.deleteOne(); }
  };
}
