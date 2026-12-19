import {$,element,api,status,fillChoices,fillZones,paper,shareBox,copy,formContent,formPrivacy,privacyUI,privacyLabels,ask,previewDialog} from './main.js';
import {choices} from './options.js';
import {preferences,read,write,draftKey,remember,dateLabel} from './storage.js';
import {musicPicker} from './music-picker.js';
import {instant} from './time.js';
const form = $('#wizard'), fields = [...form.querySelectorAll('fieldset')], notice = $('#status');
const e = form.elements, prefs = preferences(), draft = read(draftKey,{});
let index = 0, busy = false, picker, music = draft.music ?? prefs.music ?? '', draftTimer;
fillChoices(form); fillZones(form,draft.timezone || prefs.timezone);
for (const key of Object.keys(formContent(form))) {
  const value = draft[key] ?? prefs[key];
  if (typeof value === 'string' && (e[key].tagName !== 'SELECT' || choices[key].includes(value))) e[key].value = value;
}
const category = new URLSearchParams(location.search).get('category');
if (choices.category.includes(category)) e.category.value = category;
if (choices.privacy.includes(draft.privacy || prefs.privacy)) e.privacy.value = draft.privacy || prefs.privacy;
e.gallery.checked = draft.gallery === true;
e.retention.checked = draft.retention ?? prefs.retention;
e.expiresAt.value = typeof draft.expiresAt === 'string' ? draft.expiresAt : '';
e.publicationLocal.value = typeof draft.publicationLocal === 'string' ? draft.publicationLocal : '';
function saveDraft() {
  clearTimeout(draftTimer); draftTimer=undefined;
  return write(draftKey,{...formContent(form),privacy:e.privacy.value,gallery:e.gallery.checked,expiresAt:e.expiresAt.value,publicationLocal:e.publicationLocal.value,timezone:e.timezone.value,retention:e.retention.checked,music});
}
function queueDraft() { if (prefs.autosave) {clearTimeout(draftTimer);draftTimer=setTimeout(saveDraft,300);} }
function refresh() {
  $('#counter').textContent = `${e.message.value.length.toLocaleString()} / 12,000 characters`;
  privacyUI(form);
  const target = ['','#message-preview','#design-preview','','#final-preview'][index];
  if (!target) return;
  const node = $(target), data = formContent(form); paper(node,data);
  if (index === 2) node.prepend(element('div',`${data.envelope} envelope`,'envelope '+data.envelope.toLowerCase()));
  if (index === 4) node.append(element('p',`${privacyLabels[e.privacy.value]} · ${e.publicationLocal.value ? 'Scheduled publication' : 'Publish now'}`,'aside'));
}
function show(focus = false) {
  fields.forEach((field,i) => {field.hidden = field.disabled = i !== index;});
  $('#progress').textContent = `STEP ${index+1} OF 5`;
  $('#meter').value = index+1; $('#back').hidden = index===0;
  $('#next').textContent = index===4 ? 'Review and publish' : 'Continue →';
  if (index===3 && !picker) picker=musicPicker($('#tracks'),{selected:music,onSelect:id=>{music=id;queueDraft();}});
  refresh();
  if (focus) {const legend=$('legend',fields[index]);legend.tabIndex=-1;legend.focus();}
}
form.addEventListener('input',()=>{refresh();queueDraft();});
$('#save-draft').onclick=()=>{const ok=saveDraft();status(notice,ok?'Draft saved on this device.':'This browser blocked draft storage.',!ok);};
$('#preview-draft').onclick=()=>{picker?.stop();previewDialog(formContent(form));};
$('#back').onclick=()=>{if(!busy){picker?.stop();status(notice);index--;show(true);}};
form.addEventListener('submit',async event=>{
  event.preventDefault(); if(busy) return;
  for (const input of fields[index].querySelectorAll('[required]')) if(input.type!=='password' && !input.value.trim()) {status(notice,'Fill in the required fields.',true);input.focus();return;}
  status(notice);
  if(index<4){picker?.stop();index++;show(true);return;}
  busy=true; $('#next').disabled=$('#back').disabled=true;
  try {
    const privacy=formPrivacy(form), publicationLocal=e.publicationLocal.value || null;
    const scheduled=publicationLocal ? instant(publicationLocal,privacy.timezone) : null;
    if(scheduled && Date.parse(scheduled)<=Date.now()) throw new Error('Choose a future publication time.');
    if(privacy.expirationLocal && Date.parse(instant(privacy.expirationLocal,privacy.timezone))<=Math.max(Date.now(),scheduled?Date.parse(scheduled):0)) throw new Error('Expiration must be after publication.');
    const body={...formContent(form),...privacy,publicationLocal,retention:e.retention.checked,music:music||null};
    const timing = publicationLocal ? `${publicationLocal.replace('T',' ')} (${privacy.timezone})` : 'now';
    if(!await ask('Ready to seal your letter?',`Publication: ${timing}. ${body.retention?'This letter will be removed after five hours.':'This letter is not covered by automatic five-hour cleanup.'}`,scheduled?'Schedule letter':'Publish letter'))return;
    status(notice,'Sealing your letter…');
    const {letter,managementToken,shareToken}=await api('/letters',{method:'POST',body});
    clearTimeout(draftTimer);write(draftKey,undefined);remember(letter);
    e.accessCode.value='';form.hidden=true;$('#progress').hidden=$('#meter').hidden=true;
    $('#result').hidden=false;$('#key').value=managementToken;
    $('#manage-link').href=`/manage?id=${letter.publicId}`;
    shareBox($('#share'),letter.publicId,shareToken,letter.privacy);
    const headline=$('#result h2');headline.textContent=scheduled?'Your letter is scheduled.':'Your letter is sealed.';
    const dates = [scheduled && `Publishes ${dateLabel(letter.publishAt)}.`,letter.cleanupAt && `Cleanup deadline: ${dateLabel(letter.cleanupAt)}.`].filter(Boolean).join(' ');
    if(dates) headline.after(element('p',dates,'subtle'));
    headline.tabIndex=-1;headline.focus();
  } catch(error){status(notice,error.message,true);}
  finally {busy=false;$('#next').disabled=$('#back').disabled=false;}
});
$('#copy-key').onclick=()=>copy($('#key'),$('#copy-status'));
window.addEventListener('pagehide',()=>{if(draftTimer && !form.hidden)saveDraft();e.accessCode.value='';$('#key').value='';if(!$('#result').hidden)$('#share').replaceChildren();});
show();
