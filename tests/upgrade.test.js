import test from 'node:test';
import assert from 'node:assert/strict';
import Letter from '../models/Letter.js';
import {createApp} from '../app.js';
import {letterService} from '../services/letterService.js';
import {instant,wallTime,retentionMs} from '../public/js/time.js';
import {groups} from '../public/js/options.js';
import {sample,serve,memoryModel} from './fixture.js';

test('Manila conversion, impossible dates, DST gaps and DST folds',()=>{
  assert.equal(instant('2027-01-01T08:30','Asia/Manila'),'2027-01-01T00:30:00.000Z');
  assert.equal(wallTime('2027-01-01T00:30:00.000Z','Asia/Manila'),'2027-01-01T08:30');
  for(const [value,zone] of [['2027-02-29T08:00','UTC'],['2027-03-14T02:30','America/New_York'],['2027-11-07T01:30','America/New_York'],['2027-11-07T01:30','Unknown/Zone']]) assert.throws(()=>instant(value,zone));
});

test('TTL applies only to explicitly covered letter records',()=>{
  const index=Letter.schema.indexes().find(([keys])=>keys.cleanupAt===1);
  assert.equal(index[1].expireAfterSeconds,0);
  assert.deepEqual(index[1].partialFilterExpression,{retention:true});
  assert.equal(retentionMs,18_000_000);
  assert.equal(new Letter(sample).cleanupAt,undefined);
});

test('HTTP scheduling, gallery filtering, retention gating and upgraded navigation',async()=>{
  await serve(createApp({ready:()=>true,service:letterService(memoryModel(Letter))}),async base=>{
    async function call(path,expected,method='GET',body,key){
      const headers={'Content-Type':'application/json'};if(key)headers.Authorization=`Bearer ${key}`;
      const res=await fetch(`${base}/api/letters${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
      const data=await res.json();assert.equal(res.status,expected,JSON.stringify(data));return data;
    }
    const future=wallTime(Date.now()+7_200_000,'Asia/Manila');
    const selected=groups['Love and Romance'][0];
    const data={...sample,category:selected,retention:true,timezone:'Asia/Manila',publicationLocal:future};
    const letter=await call('',201,'POST',data);
    const path=`/${letter.letter.publicId}`;
    assert.equal(Date.parse(letter.letter.cleanupAt)-Date.parse(letter.letter.publishAt),retentionMs);
    await call(path,404);
    assert.equal((await call('/public',200)).letters.length,0);
    await call(`${path}/schedule`,403,'PATCH',{publicationLocal:null},'f'.repeat(64));
    await call(`${path}/schedule`,400,'PATCH',{publicationLocal:'2020-01-01T01:00'},letter.managementToken);
    await call('',400,'POST',{...data,expirationLocal:future});
    const moved=await call(`${path}/schedule`,200,'PATCH',{publicationLocal:wallTime(Date.now()+14_400_000,'Asia/Manila')},letter.managementToken);
    assert.ok(Date.parse(moved.publishAt)>Date.parse(letter.letter.publishAt));
    await call(`${path}/schedule`,200,'PATCH',{publicationLocal:null},letter.managementToken);
    assert.equal((await call(path,200)).category,selected);
    assert.equal((await call(`/public?q=Reader&category=${encodeURIComponent(selected)}&sort=alphabetical`,200)).letters.length,1);
    await call(`${path}/schedule`,409,'PATCH',{publicationLocal:future},letter.managementToken);
    for (const endpoint of ['/categories','/music-library','/my-letters','/scheduled','/favorites','/recent','/settings','/help']) assert.equal((await fetch(base+endpoint)).status,200);
  });
});

test('a letter is blocked at the deadline even before MongoDB deletes it',async()=>{
  const Model=memoryModel(Letter), service=letterService(Model);
  const {letter,managementToken}=await service.create({...sample,retention:true});
  const doc=await Model.findOne({publicId:letter.publicId}); doc.cleanupAt=new Date(Date.now()-1); await doc.save();
  await assert.rejects(service.get(letter.publicId),{status:410});
  await assert.rejects(service.manage(letter.publicId,`Bearer ${managementToken}`),{status:410});
  assert.equal((await service.gallery({})).letters.length,0);
});
