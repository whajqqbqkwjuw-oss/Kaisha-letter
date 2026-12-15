import { choices } from '../public/js/options.js';
import { requireThat as check } from './errors.js';
export const limits = { sender: 80, recipient: 80, title: 120, description: 240, message: 12000 };
export const identifier = /^[a-f0-9]{32}$/;
export const secret = /^[a-f0-9]{64}$/;
export function object(value, keys) {
  check(value && typeof value === 'object' && !Array.isArray(value), 'Send a JSON object.');
  check(Object.keys(value).every(key => keys.includes(key)), 'Unexpected field.');
}
export function validCode(code) { check(typeof code === 'string' && code.length >= 8 && code.length <= 128, 'Access code must have 8–128 characters.'); return code; }
export const contentKeys = [...Object.keys(limits), 'category', 'theme', 'font', 'animation', 'envelope', 'music'];
export const privacyKeys = ['privacy', 'gallery', 'expiresAt', 'accessCode'];
export function content(body, full = false) {
  const result = {};
  for (const [key, max] of Object.entries(limits)) {
    if (!(key in body) && (!full || key === 'description')) continue;
    const value = body[key];
    check(typeof value === 'string' && value.length <= max && (key === 'description' || value.trim()), `${key} is required and must be at most ${max} characters.`);
    result[key] = value.trim();
  }
  for (const key of ['category','theme','font','animation','envelope']) {
    if (!(key in body) && !full) continue;
    check(choices[key].includes(body[key]), `Invalid ${key}.`); result[key] = body[key];
  }
  if ('music' in body) { check(body.music === null || (typeof body.music === 'string' && secret.test(body.music)), 'Invalid music selection.'); result.music = body.music; }
  return result;
}
export function privacy(body, current = {}) {
  const mode = 'privacy' in body ? body.privacy : current.privacy;
  check(choices.privacy.includes(mode), 'Invalid privacy mode.');
  if ('gallery' in body) check(typeof body.gallery === 'boolean', 'Gallery must be a boolean.');
  const result = { privacy: mode, gallery: mode === 'public' && ('gallery' in body ? body.gallery : !!current.gallery) };
  if ('expiresAt' in body) {
    const date = body.expiresAt === null ? null : new Date(typeof body.expiresAt === 'string' ? body.expiresAt : NaN);
    check(date === null || (Number.isFinite(+date) && +date > Date.now()), 'Expiration must be a future date or null.'); result.expiresAt = date;
  }
  if ('accessCode' in body) { check(mode === 'code', 'Access codes require Only One Person mode.'); validCode(body.accessCode); }
  if (mode === 'code' && current.privacy !== 'code') validCode(body.accessCode);
  return result;
}
export function galleryQuery(query) {
  object(query, ['q','category','page']);
  const { q = '', category = '', page = '1' } = query;
  check(typeof q === 'string' && q.length <= 100, 'Search must be at most 100 characters.');
  check(category === '' || choices.category.includes(category), 'Invalid category.');
  check(typeof page === 'string' && /^[1-9]\d{0,3}$/.test(page), 'Invalid page.');
  return { q: q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), category, page: Number(page) };
}
