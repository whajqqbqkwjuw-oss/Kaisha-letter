import { rateLimit } from 'express-rate-limit';
const limiter = (limit, windowMs) => rateLimit({limit, windowMs, standardHeaders: 'draft-8', legacyHeaders: false, message: {error: {message: 'Too many requests. Please try again later.'}}});
export const apiLimit = limiter(240, 60000);
export const createLimit = limiter(12, 600000);
export const accessLimit = limiter(10, 600000);
export const manageLimit = limiter(45, 600000);
