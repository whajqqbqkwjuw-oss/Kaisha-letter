import {$,api,ask,fillChoices,fillZones,status} from './main.js';
import {preferences,write,draftKey} from './storage.js';
const form = $('#settings'), e = form.elements, prefs = preferences();
fillChoices(form); fillZones(form);
for (const key of Object.keys(prefs)) if (e[key]?.type === 'checkbox') e[key].checked = prefs[key]; else if(e[key]) e[key].value = prefs[key];
try {
  const {tracks} = await api('/music');
  for (const track of tracks) e.music.add(new Option(track.title,track.id));
} catch { status($('#status'),'Music catalog unavailable; other settings can still be saved.',true); }
if (prefs.music && ![...e.music.options].some(option=>option.value===prefs.music)) e.music.add(new Option('Current track unavailable',prefs.music));
e.music.value = prefs.music;
form.onsubmit = event => {
  event.preventDefault();
  const settings = Object.fromEntries(Object.keys(prefs).filter(key=>e[key]).map(key=>[key,e[key].type==='checkbox'?e[key].checked:e[key].value]));
  const ok = write('kaisha-settings',settings);
  if (ok) document.documentElement.dataset.appearance = settings.appearance === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches?'lavender':'cream') : settings.appearance;
  status($('#status'),ok?'Settings saved on this device.':'This browser blocked storage.',!ok);
};
$('#clear-local').onclick = async () => {
  if (await ask('Clear local activity?', 'This removes your draft and recently viewed list from this browser. Published letters and favorites are not affected.', 'Clear local activity')) {
    const ok = write(draftKey,undefined) && write('kaisha-recent',undefined);
    status($('#status'),ok?'Local activity cleared.':'This browser blocked storage.',!ok);
  }
};
