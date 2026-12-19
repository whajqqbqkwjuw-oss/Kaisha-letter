import {$,api,card,status} from './main.js';
const featured = $('#featured');
try {
  const {letters} = await api('/letters/public');
  featured.replaceChildren(...letters.slice(0,3).map(card));
  if (!letters.length) status(featured,'No public letters yet. You can be the first to share one.');
} catch { status(featured,'The letterbox is temporarily unavailable.',true); }
