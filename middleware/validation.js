import { identifier } from '../utils/validators.js';
import { requireThat } from '../utils/errors.js';
export function validateId(req, _res, next, id) { requireThat(identifier.test(id), 'Invalid letter identifier.'); next(); }
export function requireJSON(req, _res, next) { requireThat(req.is('application/json'), 'Use application/json.', 415); next(); }
