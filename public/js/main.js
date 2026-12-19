import { preferences } from './storage.js';
import { wallTime, zones } from './time.js';
import {choices} from './options.js';
const appearance = preferences().appearance;
document.documentElement.dataset.appearance = appearance === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'lavender' : 'cream') : appearance;
export const $ = (selector, root = document) => root.querySelector(selector);
export function element(tag,text,cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export async function api(path, {method = 'GET', body, key} = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (key) headers.Authorization = `Bearer ${key}`;
  let response;
  try { response = await fetch(`/api${path}`, {method,headers,body: body === undefined ? undefined : JSON.stringify(body), cache:'no-store'}); }
  catch { throw new Error('Could not reach Kaisha Letter. Check your connection and try again.'); }
  if (response.status === 204) return;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error?.message || 'Request failed. Please try again.'), {status: response.status});
  return data;
}
export const privacyLabels = {public:'Public',private:'Private Link',code:'Access Code'};
export function fillChoices(root) {
  for (const [name,values] of Object.entries(choices)) {
    const select = $(`select[name=${name}]`,root);
    if (!select) continue;
    for (const value of values) select.add(new Option(privacyLabels[value] || value,value));
    if (select.hasAttribute('data-private-default')) select.value = 'private';
  }
}
export function status(node, message = '', error = false) { node.textContent = message; node.classList.toggle('error',error); }
export function letterURL(id, shareToken) {
  const url = new URL('/letter',location.origin);
  url.searchParams.set('id',id);
  if (shareToken) url.hash = shareToken;
  return url.href;
}
export function card(letter) {
  const link = element('a',undefined,'card'); link.href = letterURL(letter.publicId);
  link.append(element('div',letter.category,'eyebrow'),element('h3',letter.title),element('p',letter.description || `A letter for ${letter.recipient}.`),element('small',`From ${letter.sender} →`));
  return link;
}
export function paper(node,letter,animate = false) {
  const {theme,font,animation,alignment,background} = letter;
  node.className = ['paper',theme,font,alignment,background,animate ? animation : null].filter(Boolean).join(' ').toLowerCase();
  node.replaceChildren(element('p',`TO ${letter.recipient || 'YOUR RECIPIENT'}`,'eyebrow'),element('h2',letter.title || 'Untitled letter'),element('p',letter.message || 'Your message will appear here.','message'),element('p',`— ${letter.sender || 'Your name'}`));
}
export function shareBox(node, id, shareToken, privacy) {
  node.replaceChildren();
  if (privacy === 'private' && !shareToken) { node.textContent = 'Use your saved private link or regenerate it below.'; return; }
  const url = letterURL(id,shareToken);
  const label = element('label','Recipient link');
  const input = element('input'); input.readOnly = true; input.value = url; label.append(input);
  const button = element('button','Copy recipient link','secondary'); button.type = 'button';
  const feedback = element('p'); feedback.setAttribute('role','status');
  button.addEventListener('click',() => copy(input,feedback));
  const open = element('a','Open letter ↗','button secondary'); open.href = url; open.target = '_blank'; open.rel = 'noopener noreferrer';
  const actions = element('div',undefined,'actions'); actions.append(button,open);
  const share = element('button','Share','secondary'); share.type = 'button';
  share.addEventListener('click',async () => { if (navigator.share) { try { await navigator.share({title:'Kaisha Letter',url}); } catch (error) { if(error.name !== 'AbortError') await copy(input,feedback); } } else await copy(input,feedback); });
  actions.append(share);
  node.append(label,actions,feedback);
}
export async function copy(input,feedback) {
  try { await navigator.clipboard.writeText(input.value); status(feedback,'Copied.'); }
  catch { input.focus(); input.select(); status(feedback,'Select and copy the text manually.'); }
}
export function fillZones(form, selected = preferences().timezone) {
  const select = form.elements.timezone;
  if (!select) return;
  select.replaceChildren(...zones.map(zone=>new Option(zone,zone)));
  select.value = zones.includes(selected) ? selected : preferences().timezone;
}
export function localDate(value, zone = preferences().timezone) { return wallTime(value,zone); }
export function formPrivacy(form, originalExpiration) {
  const {privacy,gallery,accessCode,expiresAt,timezone} = form.elements;
  const result = {privacy:privacy.value,gallery:gallery.checked,timezone:timezone.value};
  if (originalExpiration === undefined || expiresAt.value !== localDate(originalExpiration,timezone.value)) result.expirationLocal = expiresAt.value || null;
  if (privacy.value === 'code' && accessCode.value) result.accessCode = accessCode.value;
  return result;
}
export function privacyUI(form, previous) {
  const {privacy,gallery,accessCode} = form.elements;
  gallery.disabled = privacy.value !== 'public';
  if (gallery.disabled) gallery.checked = false;
  const coded = privacy.value === 'code';
  accessCode.closest('label').hidden = !coded;
  accessCode.required = coded && previous !== 'code';
  if (!coded) accessCode.value = '';
}
export function formContent(form) {
  return Object.fromEntries(['sender','recipient','title','description','message','category','theme','font','animation','envelope','alignment','background'].map(key => [key,form.elements[key].value]));
}

const menu = $('.site-menu');
if (menu) {
  document.addEventListener('click',event => { if (menu.open && !menu.contains(event.target)) menu.open = false; });
  document.addEventListener('keydown',event => { if (event.key === 'Escape' && menu.open) { menu.open = false; $('summary',menu).focus(); } });
}
export function ask(title, message, label = 'Confirm') {
  return new Promise(resolve => {
    const dialog = element('dialog'), heading = element('h2',title);
    heading.id = 'confirm-heading'; dialog.setAttribute('aria-labelledby',heading.id);
    const form = element('form'); form.method = 'dialog';
    const actions = element('div',undefined,'actions');
    const cancel = element('button','Cancel','secondary'); cancel.value = 'cancel'; cancel.autofocus = true;
    const confirm = element('button',label); confirm.value = 'confirm';
    actions.append(cancel,confirm); form.append(heading,element('p',message),actions); dialog.append(form);
    document.body.append(dialog); dialog.addEventListener('close',() => { resolve(dialog.returnValue === 'confirm'); dialog.remove(); },{once:true});
    dialog.showModal();
  });
}
export function previewDialog(letter) {
  const dialog = element('dialog'); dialog.setAttribute('aria-label','Letter preview');
  const form = element('form'); form.method = 'dialog';
  form.append(element('button','Close preview','secondary'));
  const preview = element('article'); paper(preview,letter,true);
  dialog.append(form,preview); document.body.append(dialog);
  dialog.addEventListener('close',() => dialog.remove(),{once:true}); dialog.showModal();
}
