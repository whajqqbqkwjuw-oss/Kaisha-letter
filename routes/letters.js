import {Router} from 'express';
import {letterController} from '../controllers/letterController.js';
import {requireJSON, validateId} from '../middleware/validation.js';
import {createLimit,accessLimit,manageLimit} from '../middleware/rateLimiter.js';
export function letterRoutes(service) {
  const router = Router(), c = letterController(service);
  router.param('id',validateId);
  router.post('/',createLimit,requireJSON,c.create);
  router.get('/public',c.gallery);
  router.get('/:id',c.get);
  router.post('/:id/access',accessLimit,requireJSON,c.unlock);
  router.get('/:id/manage',manageLimit,c.manage);
  router.patch('/:id',manageLimit,requireJSON,c.edit);
  router.patch('/:id/privacy',manageLimit,requireJSON,c.changePrivacy);
  router.patch('/:id/schedule',manageLimit,requireJSON,c.reschedule);
  router.post('/:id/regenerate-link',manageLimit,c.regenerate);
  router.post('/:id/revoke',manageLimit,c.revoke);
  router.delete('/:id',manageLimit,c.remove);
  return router;
}
