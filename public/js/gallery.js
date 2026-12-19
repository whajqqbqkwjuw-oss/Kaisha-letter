import {sorts,choices} from './options.js';
import {$,api,card,status,fillChoices} from './main.js';
const form = $('#filters'), list = $('#letters'), notice = $('#status');
fillChoices(form);
for (const [value,label] of Object.entries(sorts)) form.elements.sort.add(new Option(label,value));
const params = new URLSearchParams(location.search);
form.elements.q.value = (params.get('q') || '').slice(0,100);
if (choices.category.includes(params.get('category'))) form.elements.category.value = params.get('category');
let page = 1, search = Object.fromEntries(new FormData(form)), sequence = 0;
async function load() {
  const generation = ++sequence;
  list.replaceChildren(); $('#pages').hidden = true; status(notice,'Loading letters…');
  try {
    const params = new URLSearchParams({...search,page});
    const data = await api(`/letters/public?${params}`);
    if (generation !== sequence) return;
    list.replaceChildren(...data.letters.map(card));
    status(notice,data.letters.length ? '' : 'No letters match this search.');
    $('#page-number').textContent = `Page ${page}`;
    $('#prev').disabled = page === 1; $('#next').disabled = !data.hasNext || page === 9999;
    $('#pages').hidden = page === 1 && !data.hasNext;
  } catch (err) { if (generation === sequence) status(notice,err.message,true); }
}
form.addEventListener('submit',event => { event.preventDefault(); search = Object.fromEntries(new FormData(form)); page = 1; load(); });
$('#prev').addEventListener('click',() => { page--; load(); });
$('#next').addEventListener('click',() => { page++; load(); });
load();
