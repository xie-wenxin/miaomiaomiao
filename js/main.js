/* main.js —— 入口：加载词库/词根词典/wiktionary，编排手势/算法/UI */

import * as store from './store.js';
import * as scheduler from './scheduler.js';
import { buildGroup, buildGradGroup } from './deck.js';
import { attachGestures } from './gesture.js';
import * as ui from './ui.js';

let words = [];
let group = [];
let idx = 0;
let mode = 'normal'; // normal | grad
let busy = false;
let rootIndex = new Map(); // word -> {root, meaning, note, words}
let wikiMap = new Map();   // word -> {etymology, examples, glosses}

async function init() {
  try {
    const resp = await fetch('./data/words.json');
    words = (await resp.json()).words || [];
  } catch (e) {
    ui.renderEmpty('词库加载失败，请确认 data/words.json 存在');
    return;
  }

  // 词根词典（可选，缺失则左划提示无词根）
  try {
    const r = await fetch('./data/roots.json');
    const roots = await r.json();
    for (const node of roots) {
      for (const w of node.words || []) {
        rootIndex.set(w.word.toLowerCase(), node);
      }
    }
  } catch (e) { /* 忽略 */ }

  // wiktionary 词源/例句（可选）
  try {
    const w = await fetch('./data/wiktionary.json');
    const data = await w.json();
    for (const [word, info] of Object.entries(data)) {
      wikiMap.set(word, info);
    }
  } catch (e) { /* 忽略 */ }

  applyDailyTheme();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  attachGestures(ui.cardEl(), {
    onTap: () => showDetail(),
    onUp: handleRemember,   // 上划 = 认识
    onDown: handleBack,     // 下划 = 回退看上一个
    onLeft: handleRoot,     // 左划 = 词根思维导图
    onRight: handleForgot   // 右划 = 不认识
  });

  document.getElementById('stats-btn').addEventListener('click', () => ui.showStats(words));
  document.getElementById('stats-close').addEventListener('click', () => ui.hideStats());

  const poolBtn = document.getElementById('pool-btn');
  poolBtn.addEventListener('click', () => {
    mode = mode === 'normal' ? 'grad' : 'normal';
    poolBtn.textContent = mode === 'normal' ? '毕业池' : '返回';
    refresh();
  });

  refresh();
}

function currentWord() {
  return group[idx] || null;
}

function refresh() {
  group = mode === 'normal' ? buildGroup(words) : buildGradGroup(words);
  idx = 0;
  ui.renderTopbar(words);
  if (group.length === 0) {
    if (mode === 'grad') {
      ui.renderEmpty('毕业池暂无需要复习的词');
    } else {
      ui.renderEmpty('今天没有需要复习的单词了');
    }
  } else {
    ui.renderCard(group[0]);
  }
}

// 上划/右划后推进到下一个
function advance() {
  idx++;
  if (idx >= group.length) {
    if (mode === 'normal') store.incrementGroups();
    refresh();
  } else {
    ui.renderCard(group[idx]);
  }
  busy = false;
}

// 下划：纯回退浏览（零标记），最远到组起点
function handleBack() {
  if (busy) return;
  if (idx <= 0) return;
  busy = true;
  idx--;
  ui.renderCardBack(group[idx]);
  busy = false;
}

// 上划 = 认识
function handleRemember() {
  if (busy || !group[idx]) return;
  busy = true;
  const w = group[idx];
  const p = store.getProgress(w.word) || scheduler.initProgress();
  if (mode === 'grad') {
    scheduler.rememberGrad(p);
  } else {
    const r = scheduler.remember(p);
    if (r.graduated) store.addGraduated();
  }
  store.setProgress(w.word, p);
  store.recordLearned();
  ui.flyCard('up', advance);
}

// 右划 = 不认识
function handleForgot() {
  if (busy || !group[idx]) return;
  busy = true;
  const w = group[idx];
  const p = store.getProgress(w.word) || scheduler.initProgress();
  if (mode === 'grad') {
    scheduler.forgotGrad(p);
    store.subtractGraduated();
  } else {
    scheduler.forgot(p);
  }
  store.setProgress(w.word, p);
  store.recordLearned();
  ui.flyCard('right', advance);
}

// 左划 = 词根思维导图
function handleRoot() {
  const w = currentWord();
  if (!w) return;
  const root = rootIndex.get(w.word.toLowerCase());
  ui.showRoot(root, w.word);
}

// 点按 = 详情
function showDetail() {
  const w = currentWord();
  if (!w) return;
  const wiki = wikiMap.get(w.word.toLowerCase()) || null;
  ui.showDetail(w, wiki);
}

// 按天伪随机选一套配色（6 色，日期哈希，无规律）
function applyDailyTheme() {
  const themes = ['pink', 'yellow', 'green', 'purple', 'blue', 'white'];
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  document.documentElement.setAttribute('data-theme', themes[h % themes.length]);
}

init();
