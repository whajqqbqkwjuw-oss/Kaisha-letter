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
    let skip = 0, limit = Infinity, order = {};
    const chain = {select:()=>chain,sort:value=>{order=value;return chain;},maxTimeMS:()=>chain,lean:()=>chain,skip:n=>{skip=n;return chain;},limit:n=>{limit=n;return chain;},then:(resolve,reject)=>Promise.resolve().then(()=>read(skip,limit,order)).then(resolve,reject)};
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
      function match(doc, query) {
        return Object.entries(query).every(([key,value])=>{
          if (key==='$and') return value.every(part=>match(doc,part));
          if (key==='$or') return value.some(part=>match(doc,part));
          if (value instanceof RegExp) return value.test(doc[key]||'');
          if (value && '$gt' in Object(value)) return doc[key] != null && doc[key]>value.$gt;
          if (value && '$lte' in Object(value)) return doc[key] != null && doc[key]<=value.$lte;
          return value===null ? doc[key]==null : doc[key]===value;
        });
      }
      return query((skip,limit,order) => [...docs.values()].filter(doc=>match(doc,filter)).sort((a,b)=>{
        for (const [key,direction] of Object.entries(order)) {if(a[key]>b[key])return direction;if(a[key]<b[key])return -direction;}
        return 0;
      }).slice(skip,skip+limit));
    }
  };
}
