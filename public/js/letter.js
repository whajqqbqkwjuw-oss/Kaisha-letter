import { remember, read, forget } from './storage.js';
import {$,api,status,paper} from './main.js';
const open = $('#open'), unlock = $('#unlock'), notice = $('#status'), audio = $('#audio');
const id = new URLSearchParams(location.search).get('id');
const path = `/letters/${encodeURIComponent(id || '')}`;
const shareToken = location.hash.slice(1);
if (shareToken) history.replaceState(null,'',`${location.pathname}${location.search}`);
if (!/^[a-f0-9]{32}$/.test(id || '')) { open.disabled = true; status(notice,'This letter link is incomplete.',true); }
function favoriteControl(letter) {
  const button = $('#favorite'), feedback = $('#favorite-status');
  const saved = () => read('kaisha-favorites',[]).some(item => item.publicId === letter.publicId);
  function update() { button.textContent = saved() ? 'Remove from favorites' : 'Save to favorites'; }
  update(); button.hidden = false;
  button.onclick = () => {
    const old = saved();
    const ok = old ? forget(letter.publicId,'kaisha-favorites') : remember(letter,'kaisha-favorites');
    update(); status(feedback,ok ? (old ? 'Removed from favorites.' : 'Saved on this device.') : 'Could not update favorites.', !ok);
  };
}
async function reveal(letter) {
  open.classList.add(letter.envelope.toLowerCase(),'opening');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(resolve => setTimeout(resolve,280));
  open.hidden = unlock.hidden = true;
  const article = $('#letter'); paper(article,letter,true); article.hidden = false;
  article.tabIndex = -1; article.focus(); status(notice);
  if (letter.music) {
    $('#sound').hidden = false;
    $('#music-title').textContent = letter.track ? `♫ ${letter.track.title}` : 'The original soundtrack is no longer available.';
    audio.hidden = !letter.track;
    if (letter.track) audio.src = letter.track.url;
  }
}
open.addEventListener('click',async () => {
  open.disabled = true; status(notice,'Opening your letter…');
  try { const letter=await api(path);const snapshot={...letter,privacy:'public'};remember(snapshot,'kaisha-recent');await reveal(letter);favoriteControl(snapshot); }
  catch (err) {
    if (err.status === 401) {
      if (shareToken) {
        try { await reveal(await api(`${path}/access`,{method:'POST',body:{shareToken}})); return; }
        catch (failure) { status(notice,failure.message,true); }
      } else status(notice,'Use the full private link from the sender, or enter your access code below.');
      unlock.hidden = false; unlock.elements.accessCode.focus();
    } else status(notice,err.message,true);
  } finally { open.disabled = false; }
});
unlock.addEventListener('submit',async event => {
  event.preventDefault();
  const button = $('button',unlock); if (button.disabled) return; button.disabled = open.disabled = true; status(notice,'Verifying access…');
  try { await reveal(await api(`${path}/access`,{method:'POST',body:{accessCode:unlock.elements.accessCode.value}})); }
  catch (err) { status(notice,err.message,true); }
  finally { button.disabled = open.disabled = false; unlock.elements.accessCode.value = ''; }
});
audio.addEventListener('error',() => status($('#music-status'),'The soundtrack could not be played.',true));
window.addEventListener('pagehide',() => { audio.pause(); audio.removeAttribute('src'); audio.load(); unlock.elements.accessCode.value = ''; });
