const name = 'encore-circuit.cast';

/** 投屏另开一块同一浏览器的窗口，与控台各用一份页面和状态。 */
export function openCast() {
  const popup = globalThis.open?.('./cast.html', name, 'popup,width=1200,height=760');
  if (popup) {
    try { popup.focus(); } catch { /* 被拦截时退回新标签页。 */ }
    return popup;
  }
  const link = document.createElement('a');
  link.href = './cast.html';
  link.target = '_blank';
  link.rel = 'noopener';
  link.click();
  return null;
}
