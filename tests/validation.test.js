import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {content,privacy,galleryQuery,validCode} from '../utils/validators.js';
import {connectDatabase,validateUri} from '../config/database.js';
import {token,digest,matches,codeHash} from '../utils/crypto.js';
import {catalog,publicTrack} from '../services/musicService.js';
test('strict input validation and literal gallery searches',()=>{
  assert.throws(()=>content({message:'   '}));
  assert.throws(()=>content({theme:['Rose']}));
  assert.throws(()=>content({music:'../song.mp3'}));
  assert.throws(()=>privacy({privacy:'code',accessCode:'short'}));
  assert.throws(()=>privacy({privacy:'public',expiresAt:new Date(0).toISOString()}));
  assert.throws(()=>galleryQuery({q:{$ne:null}}));
  assert.throws(()=>galleryQuery({page:'0'}));
  assert.equal(galleryQuery({q:'.*['}).q,'\\.\\*\\[');
  assert.equal(validCode('long code'),'long code');
});
test('credentials are random, salted and compared by digest',async()=>{
  assert.notEqual(token(),token());
  const hash = digest(token()); assert.ok(matches(hash,hash)); assert.ok(!matches(hash,digest(token())));
  assert.notEqual(await codeHash('same-code',token(16)),await codeHash('same-code',token(16)));
});
test('database config rejects missing and malformed URI',async()=>{
  await assert.rejects(connectDatabase(''),/MONGODB_URI/);
  assert.throws(()=>validateUri('https://example.com'),/MONGODB_URI/);
});
test('catalog discovers approved files, ignores hidden/unsafe files and symlinks',async()=>{
  const root = await mkdtemp(join(tmpdir(),'kaisha-'));
  try {
    await mkdir(join(root,'custom'));
    for (const file of ['romantic-piano.MP3','custom/special_song.ogg','custom/quiet.wav','.hidden.mp3','a%.mp3','README.md']) await writeFile(join(root,file),'fixture');
    await symlink(join(root,'romantic-piano.MP3'),join(root,'link.mp3'));
    const tracks = await catalog(root);
    assert.deepEqual(tracks.map(t=>t.title),['Quiet','Romantic Piano','Special Song']);
    assert.deepEqual(Object.keys(publicTrack(tracks[0])),['id','title','url']);
    assert.deepEqual(await catalog(join(root,'missing')),[]);
  } finally { await rm(root,{recursive:true,force:true}); }
});
