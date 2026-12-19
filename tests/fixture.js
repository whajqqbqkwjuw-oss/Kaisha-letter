import {once} from 'node:events';
export async function serve(app, callback) {
  const server = app.listen(0,'127.0.0.1'); await once(server,'listening');
  try { return await callback(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise((resolve,reject) => server.close(err => err ? reject(err) : resolve())); }
}
export const sample = {sender:'Aldwin',recipient:'Reader',title:'A letter [for you]',message:'Hello!\n\n<em>Plain text</em>',description:'A thoughtful note.',category:'Love',theme:'Rose',font:'Serif',animation:'Float',envelope:'Blush',privacy:'public',gallery:true};
// Transport/service tests use in-process storage; Model validation still uses Mongoose.
export function memoryModel(RealModel) {
  const docs = new Map();
  function query(read) {
    let skip = 0, limit = Infinity;
    const chain = {select:()=>chain,sort:()=>chain,maxTimeMS:()=>chain,lean:()=>chain,skip:n=>{skip=n;return chain;},limit:n=>{limit=n;return chain;},then:(resolve,reject)=>Promise.resolve().then(()=>read(skip,limit)).then(resolve,reject)};
    return chain;
  }
  return class {
    constructor(data) {
      const doc = new RealModel(data);
      doc.save = async () => { await doc.validate(); doc.createdAt ??= new Date(); doc.updatedAt = new Date(); docs.set(doc.publicId,doc); return doc; };
      doc.deleteOne = async () => docs.delete(doc.publicId);
      return doc;
    }
    static findOne(filter) { return query(() => docs.get(filter.publicId)); }
    static find(filter) {
      return query((skip,limit) => [...docs.values()].filter(doc => doc.privacy === filter.privacy && doc.gallery === filter.gallery && doc.revoked === filter.revoked && (!doc.expiresAt || +doc.expiresAt > Date.now()) && (!filter.category || doc.category === filter.category) && (!filter.$and || filter.$and[0].$or.some(item => Object.entries(item).some(([key,regex]) => regex.test(doc[key] || ''))))).slice(skip,skip+limit));
    }
  };
}
