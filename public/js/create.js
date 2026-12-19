import {$,element,api,status,fillChoices,paper,shareBox,copy,formContent,formPrivacy,privacyUI,privacyLabels} from './main.js';
const form = $('#wizard'), fields = [...form.querySelectorAll('fieldset')], notice = $('#status');
const e = form.elements, draftName = 'kaisha-draft-v1';
const audio = new Audio(); audio.preload = 'none';
let index = 0, busy = false, music = null, tracks = [], musicLoading = false, musicLoaded = false, previewVersion = 0;
fillChoices(form);
try {
  const draft = JSON.parse(localStorage.getItem(draftName));
  for (const key of Object.keys(formContent(form))) if (typeof draft?.[key] === 'string') {
    if (e[key].tagName !== 'SELECT' || [...e[key].options].some(option => option.value === draft[key])) e[key].value = draft[key];
  }
  if (privacyLabels[draft?.privacy]) e.privacy.value = draft.privacy;
  e.gallery.checked = draft?.gallery === true;
  if (typeof draft?.expiresAt === 'string') e.expiresAt.value = draft.expiresAt;
  if (typeof draft?.music === 'string') music = draft.music;
} catch { /* Storage may be blocked. */ }
function saveDraft() {
  try { localStorage.setItem(draftName,JSON.stringify({...formContent(form),privacy:e.privacy.value,gallery:e.gallery.checked,expiresAt:e.expiresAt.value,music})); } catch { /* Continue without a draft. */ }
}
function stopAudio() { previewVersion++; audio.pause(); audio.removeAttribute('src'); audio.load(); }
function refresh() {
  $('#counter').textContent = `${e.message.value.length.toLocaleString()} / 12,000 characters`;
  privacyUI(form);
  const preview = ['','#message-preview','#design-preview','','#final-preview'][index];
  if (preview) {
    const node = $(preview); const data = formContent(form); paper(node,data,index===2);
    if (index === 2) {
      const envelope = element('div',`♥  ${data.envelope} envelope`,'envelope '+data.envelope.toLowerCase());
      node.prepend(envelope);
    }
    if (index === 4) node.append(element('p',`${privacyLabels[e.privacy.value]} · ${tracks.find(t => t.id === music)?.title || 'No Music'}`,'aside'));
  }
}
function show(focus = false) {
  fields.forEach((field,i) => { field.hidden = field.disabled = i !== index; });
  $('#progress').textContent = `STEP ${index + 1} OF 5`;
  $('#meter').value = index + 1;
  $('#back').hidden = index === 0;
  $('#next').textContent = index === 4 ? 'Publish letter' : 'Continue →';
  if (index === 3 && !musicLoaded && !musicLoading) loadMusic();
  refresh(); if (focus) { const legend = $('legend',fields[index]); legend.tabIndex = -1; legend.focus(); }
}
async function loadMusic() {
  musicLoading = true;
  const target = $('#tracks'), feedback = $('#track-status');
  status(feedback,'Loading tracks…'); target.replaceChildren();
  try {
    ({tracks} = await api('/music'));
    if (!tracks.some(track => track.id === music)) music = null;
    $('input[value=""]',fields[3]).checked = !music;
    for (const track of tracks) {
      const row = element('div',undefined,'track');
      const label = element('label',undefined,'check');
      const radio = element('input'); Object.assign(radio,{type:'radio', name:'track', value:track.id, checked:track.id===music});
      label.append(radio,document.createTextNode(track.title));
      const preview = element('button','Preview','secondary'); preview.type = 'button'; preview.setAttribute('aria-label',`Preview ${track.title}`);
      const pause = element('button','Pause','secondary'); pause.type = 'button'; pause.setAttribute('aria-label',`Pause ${track.title}`);
      preview.addEventListener('click',async () => {
        stopAudio(); const version = previewVersion; audio.src = track.url;
        try { await audio.play(); if (version === previewVersion) status(feedback,`Playing ${track.title}`); }
        catch { if (version === previewVersion) status(feedback,'Track could not be played.',true); }
      });
      pause.addEventListener('click',() => { if (audio.getAttribute('src') === track.url) { previewVersion++; audio.pause(); status(feedback,`Paused ${track.title}`); } });
      row.append(label,preview,pause); target.append(row);
    }
    status(feedback,tracks.length ? `${tracks.length} tracks available.` : 'No tracks have been added yet. You can continue without music.');
    musicLoaded = true; saveDraft(); if (index === 4) refresh();
  } catch {
    music = null; $('input[value=""]',fields[3]).checked = true;
    status(feedback,'Could not load tracks. You can continue without music.',true);
    const retry = element('button','Retry music catalog','secondary'); retry.type = 'button'; retry.addEventListener('click',loadMusic); target.append(retry);
  } finally { musicLoading = false; }
}
form.addEventListener('input',event => {
  if (event.target.name === 'track') music = event.target.value || null;
  saveDraft(); refresh();
});
$('#back').addEventListener('click',() => { if (!busy) { stopAudio(); status(notice); index--; show(true); } });
form.addEventListener('submit',async event => {
  event.preventDefault(); if (busy) return;
  const current = fields[index];
  for (const input of current.querySelectorAll('[required]')) {
    if (input.type !== 'password' && !input.value.trim()) { status(notice,'Fill in the required fields.',true); input.focus(); return; }
  }
  status(notice);
  if (index < 4) { if (index === 3 && musicLoading) { status(notice,'Wait for the music catalog to finish loading.'); return; } stopAudio(); index++; show(true); return; }
  if (e.expiresAt.value && +new Date(e.expiresAt.value) <= Date.now()) { status(notice,'Choose a future expiration.',true); return; }
  busy = true; $('#next').disabled = $('#back').disabled = true; status(notice,'Publishing your letter…');
  try {
    const {letter,managementToken,shareToken} = await api('/letters',{method:'POST',body:{...formContent(form),...formPrivacy(form),music}});
    try { localStorage.removeItem(draftName); } catch { /* Storage may be blocked. */ }
    e.accessCode.value = ''; form.hidden = true; $('#progress').hidden = $('#meter').hidden = true;
    $('#result').hidden = false; $('#key').value = managementToken;
    $('#manage-link').href = `/manage?id=${letter.publicId}`;
    shareBox($('#share'),letter.publicId,shareToken,letter.privacy);
    const headline = $('#result h2'); headline.tabIndex = -1; headline.focus();
  } catch (err) { status(notice,err.message,true); }
  finally { busy = false; $('#next').disabled = $('#back').disabled = false; }
});
$('#copy-key').addEventListener('click',() => copy($('#key'),$('#copy-status')));
window.addEventListener('pagehide',stopAudio);
window.addEventListener('pagehide',() => { e.accessCode.value = ''; $('#key').value = ''; if (!$('#result').hidden) $('#share').replaceChildren(); });
show();
