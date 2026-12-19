export function letterController(service) {
  const withId = (method, ...args) => async (req,res) => res.json(await service[method](req.params.id,...args.map(arg => arg(req))));
  const auth = req => req.get('Authorization');
  const body = req => req.body;
  return {
    create: async (req,res) => res.status(201).json(await service.create(req.body)),
    gallery: async (req,res) => res.json(await service.gallery(req.query)),
    get: withId('get'), unlock: withId('unlock',body), manage: withId('manage',auth),
    edit: withId('edit',auth,body), changePrivacy: withId('changePrivacy',auth,body),
    reschedule: withId('reschedule',auth,body),
    regenerate: withId('regenerate',auth), revoke: withId('revoke',auth),
    remove: async (req,res) => { await service.remove(req.params.id,auth(req)); res.sendStatus(204); }
  };
}
