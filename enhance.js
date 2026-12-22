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
function showExtras(r, detailElement) {
const body = detailElement.querySelector('.body'); if (!body) return; const before = body.querySelector('h4');
const tags = document.createElement('div'); tags.className = 'topic-labels'; const label = document.createElement('strong'); label.textContent = '所属主题：'; tags.appendChild(label);
const topics = topicsFor(r); (topics.length ? topics : ['待分类']).forEach(name => { const chip = document.createElement('span'); chip.textContent = name; tags.appendChild(chip); }); body.insertBefore(tags, before);
const box = document.createElement('section'); box.className = 'citation-box'; const heading = document.createElement('h4'); heading.textContent = '推荐引用格式 · AMA'; const ref = document.createElement('p'); ref.textContent = recommendedCitation(r); const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = '复制引用'; const status = document.createElement('small'); status.setAttribute('aria-live', 'polite'); status.textContent = '请以原文和目标期刊要求为准';
copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(ref.textContent); status.textContent = '已复制'; } catch (err) { const area = document.createElement('textarea'); area.value = ref.textContent; document.body.appendChild(area); area.select(); const ok = document.execCommand('copy'); area.remove(); status.textContent = ok ? '已复制' : '请手动选择引用文本复制'; } });
box.append(heading, ref, copy, status); body.insertBefore(box, before);
}
