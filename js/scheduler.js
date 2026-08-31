/* scheduler.js —— 真实时间遗忘曲线（简化 SM-2）
 *
 * 规则（可按需调整常量）：
 * - 下划（记住）：连续记住次数 rep+1
 *   - rep=1 → 1 天后复习
 *   - rep=2 → 3 天后复习
 *   - rep=3 → 毕业（进毕业池）
 * - 右划（没记清）：rep 清零，打回 1 天后，连续计数重新开始
 * - 毕业池：毕业词再用更长间隔复习（7/15/30/60 天），忘了则退回普通池
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const INTERVALS = [1, 3, 7];   // 普通流程记住后的间隔（天）
const GRADUATE_AT = 3;         // 连续记住几次毕业
const GRAD_INTERVALS = [7, 15, 30, 60]; // 毕业池复习间隔（天）

export function initProgress() {
  return { rep: 0, status: 'new', due: 0, lapses: 0, gradRep: 0 };
}

// 下划 = 记住了
export function remember(p) {
  p.rep = (p.rep || 0) + 1;
  if (p.rep >= GRADUATE_AT) {
    p.status = 'graduated';
    p.gradRep = 1; // 毕业后第一次复习已安排（7 天后）
    p.due = Date.now() + GRAD_INTERVALS[0] * DAY_MS;
    return { graduated: true };
  }
  p.status = 'learning';
  p.due = Date.now() + INTERVALS[p.rep - 1] * DAY_MS;
  return { graduated: false };
}

// 右划 = 没记清
export function forgot(p) {
  p.rep = 0;
  p.lapses = (p.lapses || 0) + 1;
  p.status = 'learning';
  p.due = Date.now() + INTERVALS[0] * DAY_MS;
  return { graduated: false };
}

// 毕业池里：下划 = 记得（间隔继续拉长）
export function rememberGrad(p) {
  p.gradRep = (p.gradRep || 0) + 1;
  const idx = Math.min(p.gradRep - 1, GRAD_INTERVALS.length - 1);
  p.status = 'graduated';
  p.due = Date.now() + GRAD_INTERVALS[idx] * DAY_MS;
  return { graduated: true };
}

// 毕业池里：右划 = 忘了 → 退回普通池重新开始
export function forgotGrad(p) {
  p.rep = 0;
  p.gradRep = 0;
  p.lapses = (p.lapses || 0) + 1;
  p.status = 'learning';
  p.due = Date.now() + INTERVALS[0] * DAY_MS;
  return { graduated: false };
}
