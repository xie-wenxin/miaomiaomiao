/* deck.js —— 组/队列构建：30 词一组，新旧混合，复习优先 */

import { getProgress } from './store.js';

export const GROUP_SIZE = 30;

// 构建一组日常学习词（到期复习词优先 + 新词补满 30）
export function buildGroup(words) {
  const now = Date.now();
  const reviews = [];
  const news = [];
  for (const w of words) {
    const p = getProgress(w.word);
    if (!p || p.status === 'new') {
      news.push(w);
    } else if (p.status === 'learning' && p.due <= now) {
      reviews.push(w);
    }
    // graduated 词不进日常组，进毕业池
  }
  reviews.sort((a, b) => getProgress(a.word).due - getProgress(b.word).due);
  return reviews.concat(news).slice(0, GROUP_SIZE);
}

// 毕业池：到期的毕业词
export function buildGradGroup(words) {
  const now = Date.now();
  const due = words.filter((w) => {
    const p = getProgress(w.word);
    return p && p.status === 'graduated' && p.due <= now;
  });
  due.sort((a, b) => getProgress(a.word).due - getProgress(b.word).due);
  return due;
}

// 顶部提示所需统计
export function overview(words) {
  const now = Date.now();
  let dueCount = 0;      // 日常待复习（learning 且到期）
  let gradDueCount = 0;  // 毕业池待复习
  let learningCount = 0; // 学习中未到期
  let newCount = 0;      // 未学
  let nextDue = 0;       // 最近一个未来到期时间
  for (const w of words) {
    const p = getProgress(w.word);
    if (!p || p.status === 'new') {
      newCount++;
      continue;
    }
    if (p.status === 'learning') {
      learningCount++;
      if (p.due <= now) dueCount++;
      else if (!nextDue || p.due < nextDue) nextDue = p.due;
    } else if (p.status === 'graduated') {
      if (p.due <= now) gradDueCount++;
      else if (!nextDue || p.due < nextDue) nextDue = p.due;
    }
  }
  return { dueCount, gradDueCount, learningCount, newCount, nextDue };
}
