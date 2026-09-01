/* ui.js —— 渲染：卡片、词根视图、详情页、统计页、顶部提示、动画 */

import { overview } from './deck.js';
import { getOverview, getDaily7 } from './stats.js';

const $ = (id) => document.getElementById(id);

const els = {
  reviewHint: $('review-hint'),
  card: $('card'),
  cardBody: $('card').querySelector('.card-body'),
  emptyMsg: $('empty-msg'),
  detailOverlay: $('detail-overlay'),
  dWord: $('d-word'),
  dPhonetic: $('d-phonetic'),
  dMeaning: $('d-meaning'),
  dRoots: $('d-roots'),
  dEtymology: $('d-etymology'),
  dRootsSection: $('d-roots-section'),
  dRelatedSection: $('d-related-section'),
  dRelated: $('d-related'),
  dSynonymsSection: $('d-synonyms-section'),
  dSynonyms: $('d-synonyms'),
  dWikSection: $('d-wik-section'),
  dWikEtymology: $('d-wik-etymology'),
  dWikExamples: $('d-wik-examples'),
  dExamplesSection: $('d-examples-section'),
  dExamples: $('d-examples'),
  dUsageSection: $('d-usage-section'),
  dUsage: $('d-usage'),
  dCollocationsSection: $('d-collocations-section'),
  dCollocations: $('d-collocations'),
  statsOverlay: $('stats-overlay'),
  stGroups: $('st-groups'),
  stGraduated: $('st-graduated'),
  stLearning: $('st-learning'),
  stNew: $('st-new'),
  stDaily: $('st-daily'),
  rootOverlay: $('root-overlay'),
  rootTitle: $('root-title'),
  rootMeaning: $('root-meaning'),
  rootNote: $('root-note'),
  rootWords: $('root-words')
};

export function cardEl() { return els.card; }

// 顶部提示：待复习数量 + 下一批时间
export function renderTopbar(words) {
  const o = overview(words);
  let html = '';
  if (o.dueCount > 0) html += `待复习 <b>${o.dueCount}</b> 个`;
  else if (o.gradDueCount > 0) html += `毕业池待复习 <b>${o.gradDueCount}</b> 个`;
  else html += '暂无到期单词';
  if (o.nextDue) html += ` · 下一批 ${formatDue(o.nextDue)}`;
  els.reviewHint.innerHTML = html;
}

function formatDue(ts) {
  const now = new Date();
  const d = new Date(ts);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const thatDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((thatDay - today) / 86400000);
  if (diffDays <= 0) return `今天 ${hm}`;
  if (diffDays === 1) return `明天 ${hm}`;
  if (diffDays === 2) return `后天 ${hm}`;
  return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}

// 渲染卡片（从下方滑入）
export function renderCard(word) {
  els.cardBody.innerHTML = `<div class="word-text">${esc(word.word)}</div>`;
  els.card.classList.remove('flying-good', 'flying-again');
  els.card.style.display = '';
  els.emptyMsg.classList.add('hidden');
  els.card.style.transition = 'none';
  els.card.style.transform = 'translateY(46px)';
  els.card.style.opacity = '0';
  void els.card.offsetHeight;
  els.card.style.transition = 'transform .26s ease, opacity .26s ease';
  els.card.style.transform = 'translateY(0)';
  els.card.style.opacity = '1';
}

// 渲染回退卡片（从上方滑入，表示"返回上一个"）
export function renderCardBack(word) {
  els.cardBody.innerHTML = `<div class="word-text">${esc(word.word)}</div>`;
  els.card.classList.remove('flying-good', 'flying-again');
  els.card.style.display = '';
  els.emptyMsg.classList.add('hidden');
  els.card.style.transition = 'none';
  els.card.style.transform = 'translateY(-46px)';
  els.card.style.opacity = '0';
  void els.card.offsetHeight;
  els.card.style.transition = 'transform .26s ease, opacity .26s ease';
  els.card.style.transform = 'translateY(0)';
  els.card.style.opacity = '1';
}

export function renderEmpty(msg, btnText, onBtn) {
  els.card.style.display = 'none';
  els.emptyMsg.classList.remove('hidden');
  els.emptyMsg.innerHTML = `${esc(msg)}` + (btnText ? `<br><button type="button">${esc(btnText)}</button>` : '');
  if (btnText && onBtn) els.emptyMsg.querySelector('button').addEventListener('click', onBtn);
}

// 词根思维导图视图
export function showRoot(root, currentWord) {
  if (!root) {
    els.rootTitle.textContent = currentWord || '';
    els.rootMeaning.textContent = '该词暂无词根收录';
    els.rootNote.textContent = '';
    els.rootWords.innerHTML = '';
  } else {
    els.rootTitle.textContent = root.root;
    els.rootMeaning.textContent = root.meaning || '';
    els.rootNote.textContent = root.note || '';
    const cur = (currentWord || '').toLowerCase();
    els.rootWords.innerHTML = (root.words || []).map((w) => {
      const isCur = w.word.toLowerCase() === cur;
      return `<div class="rootword-chip${isCur ? ' current' : ''}">` +
        `<span class="rw">${esc(w.word)}</span>` +
        `<span class="rm">${esc(w.meaning || '')}</span></div>`;
    }).join('');
  }
  els.rootOverlay.classList.remove('hidden');
}

export function hideRoot() { els.rootOverlay.classList.add('hidden'); }

// 详情页
export function showDetail(word, wiki) {
  if (!word) return;
  els.dWord.textContent = word.word;
  els.dPhonetic.textContent = word.phonetic || '';
  els.dMeaning.textContent = word.meaning || '';

  // 关联词
  if (word.related && word.related.length) {
    els.dRelatedSection.classList.remove('hidden');
    els.dRelated.innerHTML = word.related
      .map((r) => `<div class="related-chip"><span class="rw">${esc(r.word)}</span><span class="rm">${esc(r.meaning || '')}</span></div>`)
      .join('');
  } else {
    els.dRelatedSection.classList.add('hidden');
  }

  // 近义词
  if (word.synonyms && word.synonyms.length) {
    els.dSynonymsSection.classList.remove('hidden');
    els.dSynonyms.innerHTML = word.synonyms
      .map((s) => `<div class="related-chip"><span class="rw">${esc(s.word)}</span><span class="rm">${esc(s.meaning || '')}</span></div>`)
      .join('');
  } else {
    els.dSynonymsSection.classList.add('hidden');
  }

  // wiktionary 词源 + 例句（英文）
  if (wiki && (wiki.etymology || (wiki.examples && wiki.examples.length))) {
    els.dWikSection.classList.remove('hidden');
    els.dWikEtymology.textContent = wiki.etymology || '';
    els.dWikExamples.innerHTML = (wiki.examples || []).map((e) => `<li>${esc(e)}</li>`).join('');
  } else {
    els.dWikSection.classList.add('hidden');
  }

  // 词根词缀（有内容才显示）
  const hasRoots = (word.roots && word.roots.length) || word.etymology;
  if (hasRoots) {
    els.dRootsSection.classList.remove('hidden');
    els.dRoots.innerHTML = (word.roots || [])
      .map((r) =>
        `<div class="root-chip"><span class="rp">${esc(r.part)}</span>` +
        `<span class="rm">${esc(r.meaning || '')}</span>` +
        `<span class="rt">${esc(r.type || '')}</span></div>`
      ).join('');
    els.dEtymology.textContent = word.etymology || '';
  } else {
    els.dRootsSection.classList.add('hidden');
  }

  if (word.examples && word.examples.length) {
    els.dExamplesSection.classList.remove('hidden');
    els.dExamples.innerHTML = word.examples
      .map((ex) => `<li><div class="en">${esc(ex.en)}</div><div class="zh">${esc(ex.zh || '')}</div></li>`)
      .join('');
  } else {
    els.dExamplesSection.classList.add('hidden');
  }

  if (word.usage) {
    els.dUsageSection.classList.remove('hidden');
    els.dUsage.textContent = word.usage;
  } else {
    els.dUsageSection.classList.add('hidden');
  }

  if (word.collocations && word.collocations.length) {
    els.dCollocationsSection.classList.remove('hidden');
    els.dCollocations.innerHTML = word.collocations.map((c) => `<li>${esc(c)}</li>`).join('');
  } else {
    els.dCollocationsSection.classList.add('hidden');
  }

  els.detailOverlay.classList.remove('hidden');
}

export function hideDetail() { els.detailOverlay.classList.add('hidden'); }

// 统计页
export function showStats(words) {
  const o = getOverview(words);
  els.stGroups.textContent = o.groupsDone;
  els.stGraduated.textContent = o.graduated;
  els.stLearning.textContent = o.learning;
  els.stNew.textContent = o.fresh;

  const daily = getDaily7();
  const max = Math.max(1, ...daily.map((d) => d.count));
  els.stDaily.innerHTML = daily
    .map((d) =>
      `<div class="daily-row">` +
      `<span class="d-label">${d.label}</span>` +
      `<div class="daily-track"><div class="d-bar" style="width:${Math.round((d.count / max) * 100)}%"></div></div>` +
      `<span class="d-count">${d.count}</span></div>`
    ).join('');

  els.statsOverlay.classList.remove('hidden');
}

export function hideStats() { els.statsOverlay.classList.add('hidden'); }

// 卡片飞出动画：up=上划(认识)、right=右划(不认识)
export function flyCard(dir, onDone) {
  const el = els.card;
  const w = window.innerWidth;
  const h = window.innerHeight;
  el.style.transition = 'transform .28s ease, opacity .28s ease';
  if (dir === 'up') {
    el.style.transform = `translateY(-${h}px) rotate(-6deg)`;
  } else {
    el.style.transform = `translateX(${w}px) rotate(16deg)`;
  }
  el.style.opacity = '0';
  setTimeout(() => { onDone && onDone(); }, 300);
}

// 详情页/词根视图：点任意处收起
els.detailOverlay.addEventListener('click', () => hideDetail());
els.rootOverlay.addEventListener('click', () => hideRoot());
els.statsOverlay.addEventListener('click', (e) => { if (e.target === els.statsOverlay) hideStats(); });

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}
