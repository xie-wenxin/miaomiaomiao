/* gesture.js —— 滑动手势识别：上/下/左/右划 + 点按
 *
 * 只负责识别方向并回调，动画与切换由上层处理。
 * 回调：onUp(上划) onDown(下划) onLeft(左划) onRight(右划) onTap(点按)
 */

const THRESHOLD = 55; // 判定为滑动的最小位移(px)
const TAP_MAX = 10;   // 判定为点按的最大位移(px)

export function attachGestures(el, { onTap, onUp, onDown, onLeft, onRight }) {
  let sx = 0, sy = 0, dx = 0, dy = 0;
  let tracking = false;

  function start(x, y) {
    sx = x; sy = y; dx = 0; dy = 0; tracking = true;
    el.classList.add('dragging');
  }

  function move(x, y) {
    if (!tracking) return;
    dx = x - sx; dy = y - sy;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.05}deg)`;
  }

  function end() {
    if (!tracking) return;
    tracking = false;
    el.classList.remove('dragging');
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (adx < TAP_MAX && ady < TAP_MAX) {
      el.style.transform = '';
      onTap && onTap();
      return;
    }
    if (ady > adx) {
      if (dy < -THRESHOLD) { onUp && onUp(dx, dy); return; }
      if (dy > THRESHOLD)  { onDown && onDown(dx, dy); return; }
    } else {
      if (dx > THRESHOLD)  { onRight && onRight(dx, dy); return; }
      if (dx < -THRESHOLD) { onLeft && onLeft(dx, dy); return; }
    }
    el.style.transform = '';
  }

  el.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    start(t.clientX, t.clientY);
  }, { passive: true });

  el.addEventListener('touchmove', (e) => {
    if (!tracking) return;
    const t = e.touches[0];
    move(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });

  el.addEventListener('touchend', end, { passive: true });
  el.addEventListener('touchcancel', () => { tracking = false; el.style.transform = ''; }, { passive: true });

  // 桌面鼠标支持（便于电脑测试）
  el.addEventListener('mousedown', (e) => start(e.clientX, e.clientY));
  window.addEventListener('mousemove', (e) => { if (tracking) move(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (tracking) end(); });
}
