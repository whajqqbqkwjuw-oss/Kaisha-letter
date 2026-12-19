import test from 'node:test';
import assert from 'node:assert/strict';
import {createConnection} from 'mongoose';
import Letter from '../models/Letter.js';
import {letterService} from '../services/letterService.js';
import {token} from '../utils/crypto.js';
import {sample} from './fixture.js';

test('live MongoDB: indexes, persistence, privacy transitions and deletion', {skip: !process.env.TEST_MONGODB_URI},async () => {
  const connection = createConnection(process.env.TEST_MONGODB_URI,{dbName:`kaisha_test_${token(8)}`,serverSelectionTimeoutMS:5000});
  try {
    await connection.asPromise();
    const model = connection.model('Letter',Letter.schema);
    await model.init();
    const ttl = (await model.collection.indexes()).find(index=>index.key.cleanupAt===1);
    assert.equal(ttl.expireAfterSeconds,0);
    assert.deepEqual(ttl.partialFilterExpression,{retention:true});
    const service = letterService(model);
    const {letter,managementToken} = await service.create({...sample,privacy:'code',accessCode:'long-code'});
    const id = letter.publicId;
    assert.equal((await service.unlock(id,{accessCode:'long-code'})).title,sample.title);
    const stored = await model.findOne({publicId:id}).select('+accessHash +managementHash');
    assert.notEqual(stored.accessHash,'long-code'); assert.notEqual(stored.managementHash,managementToken);
    const {shareToken} = await service.changePrivacy(id,managementToken,{privacy:'private'});
    assert.equal((await service.unlock(id,{shareToken})).publicId,id);
    await service.changePrivacy(id,managementToken,{privacy:'public',gallery:true});
    assert.equal((await service.gallery({})).letters.length,1);
    await service.remove(id,managementToken);
    assert.equal(await model.countDocuments(),0);
  } catch { assert.fail('Live MongoDB integration failed. Verify test database permissions and connectivity.'); }
  finally { try { if (connection.readyState === 1) await connection.dropDatabase(); } finally { await connection.close(); } }
});
