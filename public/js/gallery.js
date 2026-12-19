import {$,api,card,status,fillChoices} from './main.js';
const form = $('#filters'), list = $('#letters'), notice = $('#status');
fillChoices(form);
let page = 1, search = {}, sequence = 0;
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
