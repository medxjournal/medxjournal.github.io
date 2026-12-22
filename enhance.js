let selectedTopic = '';
const topicsFor = r => Object.entries(topicGroups).filter(([name, dois]) => dois.includes(r.doi)).map(([name]) => name);
function matchesTopic(r) { return !selectedTopic || (selectedTopic === '待分类' ? topicsFor(r).length === 0 : topicsFor(r).includes(selectedTopic)); }
function setupTopicUI() {
const form = document.querySelector('form'), row = document.createElement('div');
row.className = 'topic-filter'; row.setAttribute('aria-label', '主题分类');
const heading = document.createElement('span'); heading.className = 'topic-heading'; heading.textContent = '主题分类'; row.appendChild(heading);
const names = ['', ...Object.keys(topicGroups)]; if (papers.some(r => !topicsFor(r).length)) names.push('待分类');
names.forEach(name => { const b = document.createElement('button'); b.type = 'button'; b.dataset.topic = name; const count = name ? papers.filter(r => name === '待分类' ? !topicsFor(r).length : topicsFor(r).includes(name)).length : papers.length; b.textContent = (name || '全部主题') + ' ' + count; row.appendChild(b); });
function paint() { row.querySelectorAll('button').forEach(b => { const active = b.dataset.topic === selectedTopic; b.classList.toggle('topic-active', active); b.setAttribute('aria-pressed', String(active)); }); }
row.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; selectedTopic = b.dataset.topic; paint(); render(); });
form.addEventListener('reset', () => { selectedTopic = ''; paint(); }); form.appendChild(row); paint();
}
function recommendedCitation(r) {
const names = r.authors || []; const chosen = names.length > 6 ? names.slice(0, 3) : names;
const formatted = chosen.map(a => { const parts = a.split(','); const family = parts.shift().trim(); const given = parts.join(',').trim(); const initials = given.split(/[\s-]+/).filter(Boolean).map(s => s[0].toUpperCase()).join(''); return family + (initials ? ' ' + initials : ''); }).join(', ') + (names.length > 6 ? ', et al' : '');
let ref = (formatted ? formatted + '. ' : '') + (r.title || '').replace(/\.+$/, '') + '. Med-X.';
const year = (r.date || '').slice(0, 4); if (year) ref += ' ' + year;
if (r.vol) ref += ';' + r.vol + (r.issue ? '(' + r.issue + ')' : '') + (r.num ? ':' + r.num : ''); else if (r.num) ref += ';' + r.num;
ref += '.'; if (r.doi) ref += ' doi:' + r.doi; return ref;
}
function citationYear(r) { return /^\d{4}/.test(r.date || '') ? r.date.slice(0, 4) : ''; }
function citationDoi(r) { return r.doi ? 'https://doi.org/' + String(r.doi).replace(/^(https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '') : ''; }
function citationTitle(r) { const t = (r.title || '').trim(); return t && !/[.!?]$/.test(t) ? t + '.' : t; }
function authorParts(a) { const p = a.split(','); return [p.shift().trim(), p.join(',').trim()]; }
function apaAuthor(a) { const [family, given] = authorParts(a); const initials = given.split(/\s+/).filter(Boolean).map(part => part.split('-').map(x => x ? x[0].toUpperCase() + '.' : '').join('-')).join(' '); return family + (initials ? ', ' + initials : ''); }
function apaAuthors(names) {
  const a = names.map(apaAuthor);
  if (a.length > 20) return a.slice(0, 19).join(', ') + ', ... ' + a[a.length - 1];
  if (a.length === 1) return a[0];
  if (a.length === 2) return a.join(' & ');
  return a.length ? a.slice(0, -1).join(', ') + ', & ' + a[a.length - 1] : '';
}
function medxAuthor(a) { const [family, given] = authorParts(a); const initials = given.split(/[\s.-]+/).filter(Boolean).map(x => x[0].toUpperCase()).join(''); return family + (initials ? ' ' + initials : ''); }
function medxCitation(r) {
  const authors = (r.authors || []).map(medxAuthor).join(', ');
  let s = (authors ? authors + '. ' : '') + citationTitle(r) + ' Med-X.';
  const year = citationYear(r);
  if (year) s += ' ' + year;
  if (r.vol) s += ';' + r.vol + (r.issue ? '(' + r.issue + ')' : '') + (r.num ? ':' + r.num : '');
  else if (r.num) s += ';' + r.num;
  if (year || r.vol || r.num) s += '.';
  if (citationDoi(r)) s += ' ' + citationDoi(r);
  return s;
}
function renderApa(r, ref) {
  const authors = apaAuthors(r.authors || []), year = citationYear(r) || 'n.d.', title = citationTitle(r).replace(/^([a-z])/, m => m.toUpperCase()).replace(/(:\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  ref.replaceChildren();
  ref.append(document.createTextNode(authors ? authors + ' (' + year + '). ' + title + ' ' : title + ' (' + year + '). '));
  const journal = document.createElement('em'); journal.textContent = 'Med-X'; ref.append(journal);
  if (r.vol) { ref.append(document.createTextNode(', ')); const vol = document.createElement('em'); vol.textContent = r.vol; ref.append(vol); }
  if (r.issue && r.vol) ref.append(document.createTextNode('(' + r.issue + ')'));
  if (r.num) ref.append(document.createTextNode(', Article ' + r.num));
  ref.append(document.createTextNode('.' + (citationDoi(r) ? ' ' + citationDoi(r) : '')));
}
function showExtras(r, detailElement) {
  const body = detailElement.querySelector('.body'); if (!body) return;
  const before = body.querySelector('h4');
  const tags = document.createElement('div'); tags.className = 'topic-labels';
  const label = document.createElement('strong'); label.textContent = '所属主题：'; tags.appendChild(label);
  const topics = topicsFor(r); (topics.length ? topics : ['待分类']).forEach(name => { const chip = document.createElement('span'); chip.textContent = name; tags.appendChild(chip); });
  body.insertBefore(tags, before);
  const box = document.createElement('section'); box.className = 'citation-box';
  const heading = document.createElement('h4'); heading.textContent = '推荐引用格式';
  const controls = document.createElement('div'); controls.className = 'citation-styles';
  const ref = document.createElement('p'); ref.setAttribute('aria-live', 'polite');
  const status = document.createElement('small'); status.setAttribute('aria-live', 'polite');
  const styles = ['AMA', 'APA 7', 'Med-X 期刊'];
  const buttons = styles.map(style => { const b = document.createElement('button'); b.type = 'button'; b.textContent = style; b.addEventListener('click', () => selectStyle(style)); controls.appendChild(b); return b; });
  function selectStyle(style) {
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.textContent === style)));
    if (style === 'APA 7') renderApa(r, ref); else ref.textContent = style === 'AMA' ? recommendedCitation(r) : medxCitation(r);
    status.textContent = style === 'Med-X 期刊' ? '编号请按正文引用顺序添加；请核对原文。' : '请以原文和目标期刊要求为准。';
  }
  const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = '复制引用';
  copy.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({'text/plain': new Blob([ref.textContent], {type: 'text/plain'}), 'text/html': new Blob([ref.innerHTML], {type: 'text/html'})})]);
      else if (navigator.clipboard) await navigator.clipboard.writeText(ref.textContent);
      else throw new Error('clipboard unavailable');
      status.textContent = '已复制';
    } catch (err) {
      const area = document.createElement('textarea'); area.value = ref.textContent; document.body.appendChild(area); area.select(); const ok = document.execCommand('copy'); area.remove(); status.textContent = ok ? '已复制（纯文本）' : '请手动选择引用文本复制';
    }
  });
  box.append(heading, controls, ref, copy, status); body.insertBefore(box, before); selectStyle('AMA');
}
