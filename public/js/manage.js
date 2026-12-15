import {$,api,status,fillChoices,shareBox,localDate,formContent,formPrivacy,privacyUI} from './main.js';
const login = $('#login'), editor = $('#editor'), edit = $('#edit'), settings = $('#privacy'), notice = $('#status');
const initial = new URLSearchParams(location.search).get('id');
if (/^[a-f0-9]{32}$/.test(initial || '')) login.elements.id.value = initial;
fillChoices(editor);
let key, id, letter, privateToken, busy = false, musicReady = false;
const path = () => `/letters/${id}`;
function updateView() {
  $('#state').textContent = letter.revoked ? 'Revoked — recipients can no longer open this letter.' : letter.expiresAt && +new Date(letter.expiresAt) <= Date.now() ? 'Expired' : 'Active';
  $('#regenerate').hidden = letter.privacy !== 'private' || letter.revoked;
  $('#revoke').hidden = letter.revoked;
  shareBox($('#share'),id,privateToken,letter.privacy);
}
function setPrivacy() {
  settings.elements.privacy.value = letter.privacy;
  settings.elements.gallery.checked = letter.gallery;
  settings.elements.expiresAt.value = localDate(letter.expiresAt);
  settings.elements.accessCode.value = '';
  privacyUI(settings,letter.privacy);
}
function close(message = 'Management key cleared.') {
  key = id = letter = privateToken = undefined; editor.hidden = true; login.hidden = false;
  edit.reset(); settings.reset(); login.elements.key.value = ''; $('#share').replaceChildren(); status(notice,message);
}
async function run(button, operation) {
  if (busy) return;
  busy = true; button.disabled = true; status(notice,'Working…');
  try { await operation(); } catch (err) { status(notice,err.message,true); }
  finally { busy = false; button.disabled = false; }
}
login.addEventListener('submit',event => {
  event.preventDefault();
  run($('button',login),async () => {
    const input = login.elements.key, entered = input.value; input.value = '';
    const enteredId = login.elements.id.value;
    const loaded = await api(`/letters/${enteredId}/manage`,{key:entered});
    key = entered; id = enteredId; letter = loaded;
    for (const field of Object.keys(formContent(edit))) edit.elements[field].value = letter[field] || '';
    const select = edit.elements.music;
    select.replaceChildren(new Option('No Music','')); musicReady = false;
    try {
      const {tracks} = await api('/music');
      for (const track of tracks) select.add(new Option(track.title,track.id));
      musicReady = true;
    } catch { /* Editing other fields remains available. */ }
    if (letter.music && ![...select.options].some(option => option.value === letter.music)) select.add(new Option('Current soundtrack unavailable',letter.music));
    select.value = letter.music || ''; select.disabled = !musicReady;
    setPrivacy(); updateView(); login.hidden = true; editor.hidden = false; status(notice,musicReady ? 'Letter loaded.' : 'Letter loaded. Music catalog unavailable.');
  });
});
$('#lock').addEventListener('click',() => { if (!busy) close(); });
settings.elements.privacy.addEventListener('change',() => privacyUI(settings,letter?.privacy));
edit.addEventListener('submit',event => {
  event.preventDefault();
  run($('button',edit),async () => {
    const body = formContent(edit), music = edit.elements.music.value || null;
    if (musicReady && music !== letter.music) body.music = music;
    letter = await api(path(),{method:'PATCH',body,key}); updateView(); status(notice,'Letter changes saved.');
  });
});
settings.addEventListener('submit',event => {
  event.preventDefault();
  run($('button',settings),async () => {
    const body = formPrivacy(settings,letter.expiresAt);
    const data = await api(`${path()}/privacy`,{method:'PATCH',body,key});
    letter = data.letter;
    if (letter.privacy !== 'private') privateToken = undefined;
    else if (data.shareToken) privateToken = data.shareToken;
    setPrivacy(); updateView(); status(notice,'Privacy settings saved.');
  });
});
for (const [button, action, message] of [['regenerate','regenerate-link','Regenerate the link? The old link will stop working.'],['revoke','revoke','Revoke this letter permanently?'],['delete','','Delete this letter permanently?']]) {
  $(`#${button}`).addEventListener('click',event => {
    if (busy || !window.confirm(message)) return;
    run(event.currentTarget,async () => {
      if (!action) { await api(path(),{method:'DELETE',key}); close('Letter deleted.'); return; }
      const data = await api(`${path()}/${action}`,{method:'POST',key});
      if (data.shareToken) privateToken = data.shareToken;
      else letter = data;
      updateView(); status(notice,data.shareToken ? 'New private link created.' : 'Letter revoked.');
    });
  });
}
window.addEventListener('pagehide',() => close(''));
