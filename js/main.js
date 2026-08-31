/* main.js —— 入口：加载词库、编排手势/算法/UI */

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

async function init() {
  try {
    const resp = await fetch('./data/words.json');
    const data = await resp.json();
    words = data.words || [];
  } catch (e) {
    words = [];
    ui.renderEmpty('词库加载失败，请确认 data/words.json 存在');
    return;
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  attachGestures(ui.cardEl(), {
    onTap: () => ui.showDetail(currentWord()),
    onRemember: handleRemember,
    onForgot: handleForgot
  });

  document.getElementById('stats-btn').addEventListener('click', () => ui.showStats(words));
  document.getElementById('stats-close').addEventListener('click', () => ui.hideStats());
  document.getElementById('detail-close').addEventListener('click', () => ui.hideDetail());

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
  ui.flyCard('good', advance);
}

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
  ui.flyCard('again', advance);
}

init();
