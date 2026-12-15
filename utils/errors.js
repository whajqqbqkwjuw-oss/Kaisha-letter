export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function requireThat(ok, message, status = 400) { if (!ok) throw new HttpError(status, message); }
