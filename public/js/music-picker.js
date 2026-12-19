import {$,element,api,status} from './main.js';
let catalog;
export function trackCatalog() { return catalog ??= api('/music').then(data=>data.tracks).catch(error=>{catalog=undefined;throw error;}); }
export function musicPicker(container, {selected = '', onSelect} = {}) {
  const audio = new Audio(); audio.preload = 'none';
  let tracks = [], active, version = 0, chosen = selected;
  const toolbar = element('div',undefined,'music-toolbar');
  function field(text, input) {const label = element('label',text); label.append(input); toolbar.append(label); return input;}
  const query = field('Search music',element('input')); query.type = 'search';
  const category = field('Collection',element('select'));
  for (const [title,value] of [['All tracks',''],['Main library','main'],['Custom collection','custom']]) category.add(new Option(title,value));
  const volume = field('Preview volume',element('input')); Object.assign(volume,{type:'range',min:'0',max:'1',step:'.05',value:'0.8'}); audio.volume = .8;
  const selection = element('p'), notice = element('p'), list = element('div'); notice.setAttribute('role','status');
  const remove = element('button','No Music','secondary'); remove.type = 'button';
  const retry = element('button','Retry catalog','secondary'); retry.type = 'button'; retry.hidden = true;
  container.replaceChildren(toolbar,selection,remove,notice,retry,list);
  function stop() { version++; active = undefined; audio.pause(); audio.removeAttribute('src'); audio.load(); }
  function choose(id) { chosen = id; onSelect?.(id); render(); }
  function render() {
    selection.textContent = `Selected: ${tracks.find(track=>track.id===chosen)?.title || (chosen ? 'Unavailable track' : 'No Music')}`;
    remove.disabled = !chosen;
    const matches = tracks.filter(track => (!category.value || track.collection === category.value) && track.title.toLowerCase().includes(query.value.trim().toLowerCase()));
    list.replaceChildren(...matches.map(track => {
      const row = element('article',undefined,'track-row'), info = element('div');
      info.append(element('strong',track.title),element('p',`${track.format || 'Audio'} · ${track.collection === 'custom' ? 'Custom collection' : 'Main library'}`,'subtle'));
      const actions = element('div',undefined,'track-actions');
      const play = element('button','Play','secondary'), pause = element('button','Pause','secondary'), select = element('button',chosen===track.id?'Selected':'Select','secondary');
      for (const button of [play,pause,select]) button.type = 'button';
      play.setAttribute('aria-label',`Play ${track.title}`); pause.setAttribute('aria-label',`Pause ${track.title}`); select.disabled = chosen===track.id;
      play.onclick = async () => {
        if (active !== track.id) { stop(); active=track.id; audio.src=track.url; }
        const attempt = ++version;
        try { await audio.play(); if (attempt===version) status(notice,`Playing ${track.title}.`); }
        catch { if (attempt===version) status(notice,'Track could not be played.',true); }
      };
      pause.onclick = () => { if (active===track.id) { version++; audio.pause(); status(notice,`Paused ${track.title}.`); } };
      select.onclick = () => choose(track.id);
      actions.append(play,pause,select); row.append(info,actions); return row;
    }));
    if (!matches.length && tracks.length) list.append(element('p','No matching tracks.','subtle'));
  }
  async function load() {
    retry.hidden = true; status(notice,'Loading music…');
    try { tracks = await trackCatalog(); status(notice,tracks.length ? '' : 'No tracks have been added. You can continue without music.'); }
    catch { status(notice,'The music catalog is unavailable.',true); retry.hidden = false; }
    render(); return tracks;
  }
  retry.onclick = load; remove.onclick = () => { stop(); choose(''); status(notice,'Music removed.'); };
  query.oninput = category.onchange = render; volume.oninput = () => {audio.volume = Number(volume.value);};
  audio.addEventListener('ended',()=>status(notice,'Preview finished.'));
  window.addEventListener('pagehide',stop);
  return {ready:load(),stop};
}
