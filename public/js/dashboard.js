import {$,element,letterURL,privacyLabels,status,ask,shareBox} from './main.js';
import {read,write,remember,forget,dateLabel,draftKey} from './storage.js';
import {letterState} from './time.js';
import {sorts} from './options.js';
const root = $('#dashboard'), fixed = root.dataset.mode;
const filters = element('div',undefined,'dashboard-tools'), result = element('div',undefined,'grid dashboard-grid');
const feedback = element('p'); feedback.setAttribute('role','status');
const pagination = element('div',undefined,'actions'); let page=1;
function field(title,input) {const label=element('label',title);label.append(input);filters.append(label);return input;}
const tab = field('Show',element('select'));
for(const mode of ['All Letters','Published','Drafts','Scheduled','Expired','Revoked','Favorites','Recently Created','Recently Viewed']) tab.add(new Option(mode,mode));
if(fixed){tab.value=fixed;tab.closest('label').hidden=true;}
const search = field('Search this device',element('input')); search.type='search';
const sort = field('Sort by',element('select'));
for(const [value,label] of Object.entries(sorts)) sort.add(new Option(label,value));
const help = element('p','This device’s list is a local index, not an account. Open Manage Letters with your saved key to refresh a record or make changes.','intro');
root.append(help,filters,feedback,result,pagination);
function link(label,url) {const a=element('a',label,'button secondary');a.href=url;return a;}
function button(text,fn) {const control=element('button',text,'secondary');control.onclick=fn;return control;}
function meta(letter) {
  const list=element('dl',undefined,'meta');
  for(const [term,value] of [['To',letter.recipient],['Category',letter.category],['Created',dateLabel(letter.createdAt)],['Publication',dateLabel(letter.publishAt||letter.createdAt)],['Expiration',dateLabel(letter.expiresAt||letter.cleanupAt)],['Privacy',privacyLabels[letter.privacy]]]) if(value)list.append(element('dt',term),element('dd',value));
  return list;
}
function display(letter, owned, favorite) {
  const node=element('article',undefined,'card'), state=letterState(letter);
  const actions=element('div',undefined,'actions');
  const manage=section=>`/manage?${new URLSearchParams({id:letter.publicId,section})}`;
  node.append(element('span',owned?state:'Saved on this device','badge'),element('h3',letter.title),meta(letter));
  if (state==='Published' && letter.privacy!=='private') actions.append(link('View',letterURL(letter.publicId)));
  if (owned) {
    actions.append(link('Edit',manage('edit')),link('Preview',manage('preview')),link('Change privacy',manage('privacy')));
    if(state==='Scheduled')actions.append(link('Reschedule',manage('schedule')));
    actions.append(link('Revoke or delete',manage('actions')));
  }
  if (owned && letter.privacy!=='private' && (state==='Published'||state==='Scheduled')) {
    const share=element('div'); share.hidden=true;
    actions.append(button('Link and sharing',()=>{share.hidden=!share.hidden;if(!share.hidden)shareBox(share,letter.publicId,undefined,letter.privacy);}));
    node.append(share);
  } else if(owned && letter.privacy==='private') actions.append(link('Manage private link',manage('share')));
  actions.append(button(favorite?'Remove favorite':'Favorite',()=>{
    const ok=favorite?forget(letter.publicId,'kaisha-favorites'):remember(letter,'kaisha-favorites');
    if(ok)render();else status(feedback,'This browser blocked storage.',true);
  }));
  node.append(actions); return node;
}
const timestamp=(letter,key)=>Date.parse(letter[key] || '') || 0;
function compare(a,b) {
  switch(sort.value){
    case 'alphabetical': return a.title.localeCompare(b.title);
    case 'oldest':return timestamp(a,'createdAt')-timestamp(b,'createdAt');
    case 'updated':return timestamp(b,'updatedAt')-timestamp(a,'updatedAt');
    case 'scheduled':return timestamp(b,'publishAt')-timestamp(a,'publishAt');
    case 'expiration':return (timestamp(b,'expiresAt')||timestamp(b,'cleanupAt'))-(timestamp(a,'expiresAt')||timestamp(a,'cleanupAt'));
    default:return timestamp(b,'createdAt')-timestamp(a,'createdAt');
  }
}
function render() {
  pagination.replaceChildren();status(feedback);
  const owned=read('kaisha-owned',[]), favorites=read('kaisha-favorites',[]), recent=read('kaisha-recent',[]), draft=read(draftKey,null);
  const ownMap=new Map(owned.map(item=>[item.publicId,item]));
  const searchValue=search.value.trim().toLowerCase();
  const matches=letter=>['title','recipient','sender','category','description'].some(field=>String(letter[field]||'').toLowerCase().includes(searchValue));
  const mode=tab.value;
  let items= mode==='Favorites'?favorites : mode==='Recently Viewed'?recent : mode==='Drafts'?[] : owned;
  items=items.map(item=>ownMap.get(item.publicId)||item).filter(matches);
  if(['Published','Scheduled','Expired','Revoked'].includes(mode)) items=items.filter(item=>letterState(item)===mode);
  if(mode!=='Recently Viewed'||sort.value!=='newest')items.sort(compare);
  if(mode==='Recently Created')items=items.slice(0,9);
  const showDraft=Boolean(draft && matches(draft) && ['All Letters','Drafts'].includes(mode));
  const last=Math.max(1,Math.ceil(items.length/8));page=Math.min(page,last);
  const cards=items.slice((page-1)*8,page*8).map(item=>display(item,ownMap.has(item.publicId),favorites.some(f=>f.publicId===item.publicId)));
  if(showDraft && page===1) {
    const node=element('article',undefined,'card');
    node.append(element('span','Local draft','badge'),element('h3',draft.title||'Untitled letter'),link('Continue writing','/create'),button('Delete draft',async()=>{
      if(await ask('Delete local draft?','This clears the unpublished draft from this browser.','Delete draft')){if(write(draftKey,undefined))render();else status(feedback,'Could not clear local storage.',true);}
    }));cards.unshift(node);
  }
  result.replaceChildren(...cards);
  if(!cards.length)status(feedback,'No letters match this view yet.');
  if(last>1){const prev=button('Previous',()=>{page--;render();}),next=button('Next',()=>{page++;render();});prev.disabled=page===1;next.disabled=page===last;pagination.append(prev,element('span',`Page ${page} of ${last}`),next);}
}
tab.onchange=sort.onchange=search.oninput=()=>{page=1;render();};
window.addEventListener('pageshow',render);render();
