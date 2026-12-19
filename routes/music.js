import { Router } from 'express';
import { catalog, publicTrack, findTrack } from '../services/musicService.js';
import { secret } from '../utils/validators.js';
import { HttpError, requireThat } from '../utils/errors.js';
const router = Router();
router.get('/', async (_, res) => res.json({tracks: (await catalog()).map(track => ({...publicTrack(track),collection:track.collection,format:track.format}))}));
router.get('/:id', async (req, res, next) => {
  requireThat(secret.test(req.params.id), 'Invalid track identifier.');
  const track = await findTrack(req.params.id);
  requireThat(track, 'Music is unavailable.', 404);
  res.type(track.type).sendFile(track.path, {cacheControl: false}, err => {
    if (err && !res.headersSent) next(err.status === 404 ? new HttpError(404, 'Music is unavailable.') : err);
    else if (err) next(err);
  });
});
export default router;
