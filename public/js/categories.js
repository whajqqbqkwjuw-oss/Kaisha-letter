import {$,element,status} from './main.js';
import {groups} from './options.js';
const query = $('#category-search'), select = $('#category-group'), results = $('#category-results');
for (const group of Object.keys(groups)) select.add(new Option(group,group));
function render() {
  const text = query.value.trim().toLowerCase();
  const sections = [];
  for (const [name,items] of Object.entries(groups)) {
    if (select.value && name !== select.value) continue;
    const matches = items.filter(item => `${item} ${name}`.toLowerCase().includes(text));
    if (!matches.length) continue;
    const panel = element('section',undefined,'panel'), links = element('div',undefined,'chips');
    for (const item of matches) {
      const link = element('a',item); link.href = `/create?${new URLSearchParams({category:item})}`; links.append(link);
    }
    panel.append(element('h2',name),links); sections.push(panel);
  }
  results.replaceChildren(...sections); status($('#status'),sections.length ? '' : 'No matching categories. Try a different phrase.');
}
query.addEventListener('input',render); select.addEventListener('change',render); render();
