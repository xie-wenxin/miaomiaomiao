/* store.js —— 学习进度与统计的持久化（localStorage） */

const PROGRESS_KEY = 'vocab:progress';
const STATS_KEY = 'vocab:stats';

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

// 内存缓存（加快访问），每次修改后写回 localStorage
const progress = load(PROGRESS_KEY, {});
const stats = load(STATS_KEY, { groupsDone: 0, graduatedCount: 0, dailyLearned: {} });

function saveProgress() {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) {}
}
function saveStats() {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (e) {}
}

export function getProgress(word) {
  return progress[word] || null;
}

// 进度对象随学习变大（5500 词约 450KB），每次滑动全量序列化+写盘会累积卡顿。
// 这里用 debounce：滑动时只改内存，静置 400ms 后才落盘一次。
let saveTimer = null;
function scheduleSaveProgress() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveProgress();
  }, 400);
}

export function setProgress(word, p) {
  progress[word] = p;
  scheduleSaveProgress();
}

export function getStats() {
  return stats;
}

export function incrementGroups() {
  stats.groupsDone = (stats.groupsDone || 0) + 1;
  saveStats();
}

export function addGraduated() {
  stats.graduatedCount = (stats.graduatedCount || 0) + 1;
  saveStats();
}

export function subtractGraduated() {
  stats.graduatedCount = Math.max(0, (stats.graduatedCount || 0) - 1);
  saveStats();
}

// 每滑动一次（记住或没记清都算一次学习），记录到当日学习量
export function recordLearned() {
  const d = dateKey();
  stats.dailyLearned = stats.dailyLearned || {};
  stats.dailyLearned[d] = (stats.dailyLearned[d] || 0) + 1;
  saveStats();
}

function dateKey() {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

// 页面隐藏/卸载时强制落盘，避免 debounce 未触发的数据丢失
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    saveProgress();
    saveStats();
  });
}
