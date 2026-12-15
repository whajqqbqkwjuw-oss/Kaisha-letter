import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../app.js';
import {letterService} from '../services/letterService.js';
import Letter from '../models/Letter.js';
import {serve,sample,memoryModel} from './fixture.js';
function client(base) {
  return async (path, expected = 200, method = 'GET', body, key) => {
    const headers = key ? {Authorization:`Bearer ${key}`} : {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${base}/api${path}`,{method,headers,body:body === undefined ? undefined : JSON.stringify(body)});
    const data = res.status === 204 ? undefined : await res.json();
    assert.equal(res.status,expected,JSON.stringify(data));
    assert.equal(res.headers.get('cache-control'),'no-store');
    return data;
  };
}
test('HTTP letter lifecycle, authorization, privacy, gallery and rate limits',async () => {
  await serve(createApp({ready:()=>true,service:letterService(memoryModel(Letter))}),async base => {
    const call = client(base);
    await call('/health');
    await call('/letters',400,'POST',{...sample, title:{$ne:null}});
    const a = await call('/letters',201,'POST',sample), path = `/letters/${a.letter.publicId}`;
    const key = a.managementToken;
    assert.match(key,/^[a-f0-9]{64}$/);
    const publicLetter = await call(path);
    assert.equal(publicLetter.message,sample.message);
    for (const field of ['managementToken','managementHash','shareHash','accessHash','accessSalt','shareToken']) assert.ok(!(field in publicLetter));
    assert.equal((await call('/letters/public?q=%5B&category=Love')).letters.length,1);
    assert.equal((await call('/letters/public?category=Friendship')).letters.length,0);
    assert.equal((await call('/letters/public?page=2')).letters.length,0);
    await call(`${path}/manage`,401);
    await call(path,403,'PATCH',{title:'No'},'f'.repeat(64));
    assert.equal((await call(path,200,'PATCH',{title:'Edited'},key)).title,'Edited');
    const priv = await call(`${path}/privacy`,200,'PATCH',{privacy:'private',gallery:true},key);
    assert.equal(priv.letter.gallery,false);
    await call(path,401);
    assert.equal((await call('/letters/public')).letters.length,0);
    await call(`${path}/access`,200,'POST',{shareToken:priv.shareToken});
    const regenerated = await call(`${path}/regenerate-link`,200,'POST',undefined,key);
    await call(`${path}/access`,403,'POST',{shareToken:priv.shareToken});
    await call(`${path}/access`,200,'POST',{shareToken:regenerated.shareToken});
    await call(`${path}/privacy`,400,'PATCH',{privacy:'code'},key);
    await call(`${path}/privacy`,200,'PATCH',{privacy:'code',accessCode:'long-secret'},key);
    await call(`${path}/access`,403,'POST',{accessCode:'wrong-code'});
    await call(`${path}/access`,200,'POST',{accessCode:'long-secret'});
    const b = await call('/letters',201,'POST',{...sample,expiresAt:new Date(Date.now()+250).toISOString()});
    await call(`/letters/${b.letter.publicId}/manage`,403,'GET',undefined,key);
    await new Promise(resolve=>setTimeout(resolve,275));
    await call(`/letters/${b.letter.publicId}`,410);
    await call(`${path}/revoke`,200,'POST',undefined,key);
    await call(path,410);
    for (let i=0;i<5;i++) await call(`${path}/access`,410,'POST',{accessCode:'long-secret'});
    await call(`${path}/access`,429,'POST',{accessCode:'long-secret'});
    await call(path,204,'DELETE',undefined,key);
    await call(path,404);
  });
});
test('database unavailable, music catalog, static pages and asset isolation',async () => {
  await serve(createApp({ready:()=>false}),async base => {
    const call = client(base);
    assert.equal((await call('/health',503)).status,'database-unavailable');
    await call('/letters/public',503);
    const {tracks} = await call('/music');
    assert.ok(Array.isArray(tracks));
    await call(`/music/${'0'.repeat(64)}`,404);
    for (const path of ['/','/create','/gallery','/letter','/manage','/about']) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status,200); assert.match(await res.text(),/Kaisha Letter/);
      assert.ok(res.headers.get('content-security-policy'));
    }
    for (const path of ['/css/style.css','/js/create.js','/assets/letter.jpg']) assert.equal((await fetch(`${base}${path}`)).status,200);
    assert.equal((await fetch(`${base}/%6dusic/README.md`)).status,404);
  });
});
