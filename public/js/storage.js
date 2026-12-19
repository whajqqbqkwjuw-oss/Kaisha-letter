import { defaultZone, zones } from './time.js';
export const draftKey = 'kaisha-draft-v1';
export const defaults = {appearance:'cream',theme:'Rose',font:'Serif',envelope:'Blush',music:'',privacy:'private',timezone:defaultZone,clock:'24',autosave:true,retention:true};
export function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function write(key, value) {
  try { if (value === undefined) localStorage.removeItem(key); else localStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; }
}
export function preferences() {
  const value = {...defaults,...read('kaisha-settings',{})};
  if (!zones.includes(value.timezone)) value.timezone = defaultZone;
  return value;
}
export function remember(letter, key = 'kaisha-owned') {
  const item = {};
  for (const field of ['publicId','title','sender','recipient','category','description','createdAt','updatedAt','publishAt','expiresAt','cleanupAt','privacy','revoked']) item[field] = letter[field];
  const items = read(key,[]);
  return write(key,[item,...items.filter(old => old.publicId !== item.publicId)].slice(0,150));
}
export const forget = (id, key = 'kaisha-owned') => write(key,read(key,[]).filter(item => item.publicId !== id));
export function dateLabel(value) {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short',timeZone:preferences().timezone,hour12:preferences().clock==='12'}).format(new Date(value));
}
