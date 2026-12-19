import express from 'express';
import {fileURLToPath} from 'node:url';
import {security} from './config/security.js';
import {databaseReady} from './config/database.js';
import {letterService} from './services/letterService.js';
import {letterRoutes} from './routes/letters.js';
import musicRoutes from './routes/music.js';
import {apiLimit} from './middleware/rateLimiter.js';
import {errorHandler} from './middleware/errorHandler.js';
import {HttpError} from './utils/errors.js';
const root = fileURLToPath(new URL('./public/',import.meta.url));
export function createApp({service = letterService(), ready = databaseReady, production = false, trustProxy = 0} = {}) {
  const app = express();
  app.disable('x-powered-by'); app.set('trust proxy',trustProxy);
  app.use(security(production));
  app.use('/api', (_req,res,next) => { res.set('Cache-Control','no-store'); next(); }, apiLimit, express.json({limit:'96kb'}));
  app.get('/api/health', (_req,res) => { const ok = ready(); res.status(ok ? 200 : 503).json({status: ok ? 'ok' : 'database-unavailable'}); });
  app.use('/api/music', musicRoutes);
  app.use('/api/letters', (_req,_res,next) => ready() ? next() : next(new HttpError(503,'Database temporarily unavailable.')), letterRoutes(service));
  app.use('/api', () => { throw new HttpError(404,'API route not found.'); });
  for (const folder of ['assets','css','js']) app.use(`/${folder}`,express.static(`${root}${folder}`,{redirect:false}));
  for (const page of ['index','create','letter','gallery','about','manage','categories','music-library','my-letters','scheduled','favorites','recent','settings','help']) {
    app.get([page === 'index' ? '/' : `/${page}`, `/${page}.html`], (_req,res) => {
      res.set('Cache-Control','no-cache').sendFile(`${root}${page}.html`);
    });
  }
  app.use((_req,res) => res.status(404).send('Page not found.'));
  app.use(errorHandler);
  return app;
}
