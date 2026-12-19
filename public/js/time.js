export const defaultZone = 'Asia/Manila';
export const zones = [...new Set([defaultZone,'UTC',...Intl.supportedValuesOf('timeZone')])];
export const retentionMs = 18_000_000;
function formatter(zone) {
  return new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
}
export function wallTime(value, zone) {
  if (!value) return '';
  const parts = Object.fromEntries(formatter(zone).formatToParts(new Date(value)).map(({type,value})=>[type,value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
export function instant(value, zone) {
  if (!zones.includes(zone) || !/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(value)) throw new Error('Choose a valid date, time, and timezone.');
  const naive = Date.parse(`${value}:00Z`);
  if (!Number.isFinite(naive) || new Date(naive).toISOString().slice(0,16) !== value) throw new Error('Choose a valid date and time.');
  const candidates = new Set();
  for (const hours of [-36,0,36]) {
    const probe = naive + hours * 3600000;
    const offset = Date.parse(`${wallTime(probe,zone)}:00Z`) - probe;
    if (wallTime(naive-offset,zone) === value) candidates.add(naive-offset);
  }
  if (candidates.size !== 1) throw new Error('That time is skipped or repeated in this timezone. Choose another time.');
  return new Date([...candidates][0]).toISOString();
}
export function letterState(letter, now = Date.now()) {
  const due = value => value && +new Date(value) <= now;
  if (due(letter.cleanupAt)) return 'Expired';
  if (letter.revoked) return 'Revoked';
  if (due(letter.expiresAt)) return 'Expired';
  if (letter.publishAt && !due(letter.publishAt)) return 'Scheduled';
  return 'Published';
}
