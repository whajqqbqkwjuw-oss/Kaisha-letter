import {remember,forget,dateLabel} from './storage.js';
import {letterState} from './time.js';
import {$,api,status,fillChoices,shareBox,localDate,formContent,formPrivacy,privacyUI,fillZones,ask,previewDialog} from './main.js';
const login = $('#login'), editor = $('#editor'), edit = $('#edit'), settings = $('#privacy'), notice = $('#status');
const initial = new URLSearchParams(location.search).get('id');
if (/^[a-f0-9]{32}$/.test(initial || '')) login.elements.id.value = initial;
fillChoices(editor);
const schedule=$('#schedule'); fillZones(schedule); fillZones(settings);
const section = new URLSearchParams(location.search).get('section');
let key, id, letter, privateToken, busy = false, musicReady = false;
const path = () => `/letters/${id}`;
function timing() {
  if (!letter) return;
  const state = letterState(letter);
  $('#state').textContent = state;
  const deadline = letter.cleanupAt;
  const minutes = value => Math.max(0,Math.ceil((Date.parse(value)-Date.now())/60000));
  const remaining = deadline ? minutes(deadline) : 0;
  $('#cleanup').textContent = [letter.publishAt && `Publication: ${dateLabel(letter.publishAt)}${state === 'Scheduled' ? ` (${minutes(letter.publishAt)} min remaining)` : ''}.`,letter.expiresAt && `Recipient expiration: ${dateLabel(letter.expiresAt)}.`,deadline ? `Cleanup: ${dateLabel(deadline)} (${remaining} min remaining).` : 'Not covered by automatic cleanup.'].filter(Boolean).join(' ');
  schedule.hidden = state !== 'Scheduled';
}
function updateView() {
  timing(); remember(letter);
  $('#regenerate').hidden = letter.privacy !== 'private' || letter.revoked;
  $('#revoke').hidden = letter.revoked;
  shareBox($('#share'),id,privateToken,letter.privacy);
  if (!schedule.hidden) {
    schedule.elements.timezone.value=letter.timezone;
    schedule.elements.publicationLocal.value=localDate(letter.publishAt,letter.timezone);
  }
}
function setPrivacy() {
  settings.elements.privacy.value = letter.privacy;
  settings.elements.gallery.checked = letter.gallery;
  settings.elements.timezone.value = letter.timezone;
  settings.elements.expiresAt.value = localDate(letter.expiresAt,letter.timezone);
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
    for (const field of Object.keys(formContent(edit))) edit.elements[field].value = letter[field] || (field==='alignment'?'Left':field==='background'?'Plain':'');
    const select = edit.elements.music;
    select.replaceChildren(new Option('No Music','')); musicReady = false;
    try {
      const {tracks} = await api('/music');
      for (const track of tracks) select.add(new Option(track.title,track.id));
      musicReady = true;
    } catch { /* Editing other fields remains available. */ }
    if (letter.music && ![...select.options].some(option => option.value === letter.music)) select.add(new Option('Current soundtrack unavailable',letter.music));
    select.value = letter.music || ''; select.disabled = !musicReady;
    setPrivacy(); updateView(); login.hidden = true; editor.hidden = false;
    const target = {edit:'#edit',privacy:'#privacy',schedule:'#schedule',actions:'#regenerate',share:'#share'}[section];
    if (target && !$(target).hidden) $(target).scrollIntoView({block:'start'});
    if (section === 'preview') previewDialog(letter);
    status(notice,musicReady ? 'Letter loaded.' : 'Letter loaded. Music catalog unavailable.');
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
  $(`#${button}`).addEventListener('click',async event => {
    const control = event.currentTarget;
    if (busy || $('dialog[open]') || !await ask(control.textContent,message,control.textContent)) return;
    run(control,async () => {
      if (!action) { await api(path(),{method:'DELETE',key}); forget(id); close('Letter deleted.'); return; }
      const data = await api(`${path()}/${action}`,{method:'POST',key});
      if (data.shareToken) privateToken = data.shareToken;
      else letter = data;
      updateView(); status(notice,data.shareToken ? 'New private link created.' : 'Letter revoked.');
    });
  });
}
window.addEventListener('pagehide',() => close(''));

$('#preview-letter').onclick=()=>{if(letter)previewDialog({...letter,...formContent(edit)});};
async function saveSchedule(button, publicationLocal) {
  await run(button,async()=>{
    letter=await api(`${path()}/schedule`,{method:'PATCH',key,body:{publicationLocal,timezone:schedule.elements.timezone.value}});
    updateView();setPrivacy();status(notice,publicationLocal?'Schedule updated.':'Letter published.');
  });
}
schedule.onsubmit=event=>{event.preventDefault();saveSchedule($('button',schedule),schedule.elements.publicationLocal.value);};
$('#publish-now').onclick=async()=>{if(!busy && !$('dialog[open]') && await ask('Publish now?','The pending schedule will be canceled and recipients can open the letter now.','Publish now'))saveSchedule($('#publish-now'),null);};
const timer=setInterval(timing,15000);
window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
