import { HttpError } from '../utils/errors.js';
export function errorHandler(err, _req, res, next) {
  if (res.headersSent) return next(new Error('Response interrupted.'));
  let status = 500, message = 'Something went wrong. Please try again.';
  if (err instanceof HttpError) ({status,message} = err);
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request is too large.'; }
  else if (err.type === 'entity.parse.failed' || err instanceof URIError) { status = 400; message = 'Malformed request.'; }
  else if (err.status === 416) { status = 416; message = 'Requested audio range is unavailable.'; }
  else if (err.name === 'ValidationError') { status = 400; message = 'Invalid letter data.'; }
  else if (err.name === 'VersionError' || err.code === 11000) { status = 409; message = 'A conflict occurred. Reload and try again.'; }
  else if (/Mongo|Mongoose/.test(err.name || '')) { status = 503; message = 'Database temporarily unavailable.'; }
  if (status >= 500) console.error(`Kaisha Letter: request failed (${status}).`);
  res.status(status).json({error: {message}});
}
