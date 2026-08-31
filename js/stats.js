/* stats.js —— 统计计算（纯函数，供统计页渲染） */

import { getProgress, getStats } from './store.js';

export function getOverview(words) {
  let graduated = 0;
  let learning = 0;
  let fresh = 0;
  for (const w of words) {
    const p = getProgress(w.word);
    if (!p || p.status === 'new') fresh++;
    else if (p.status === 'graduated') graduated++;
    else learning++;
  }
  return {
    groupsDone: getStats().groupsDone || 0,
    graduated,
    learning,
    fresh
  };
}

export function getDaily7() {
  const daily = getStats().dailyLearned || {};
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    const label = i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`;
    out.push({ label, count: daily[key] || 0 });
  }
  return out;
}

function dateKey(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
