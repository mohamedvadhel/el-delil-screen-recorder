import { broadTouch } from './palm';
// Certains navigateurs n’envoient pas le clic qui suit un tracé tactile.
// Un appui bref active le bouton au relâchement. Garder le défilement de la barre,
// les clics clavier et les actions des technologies d’assistance.
export function taps(node: HTMLElement, writing: () => boolean) {
  let start: { button: HTMLButtonElement; id: number; x: number; y: number } | undefined;
  let last = 0;
  let blocked: number | undefined;
  function down(e: PointerEvent) {
    start = undefined;
    if (blocked === e.pointerId) blocked = undefined;
    if (broadTouch(e) || (writing() && e.pointerType === 'touch')) {
      blocked = e.pointerId;
      return;
    }
    if (e.pointerType === 'mouse') {
      last = 0;
      return;
    }
    const button = e.target instanceof Element && e.target.closest('button');
    if (button && e.isPrimary && e.button === 0 && !button.disabled)
      start = { button, id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function cancel() {
    start = undefined;
  }
  function up(e: PointerEvent) {
    if (blocked === e.pointerId || broadTouch(e)) {
      blocked = undefined;
      last = performance.now();
      cancel();
      return;
    }
    const press = start;
    cancel();
    if (
      !press ||
      e.pointerId !== press.id ||
      Math.hypot(press.x - e.clientX, press.y - e.clientY) > 12 ||
      !press.button.contains(document.elementFromPoint(e.clientX, e.clientY))
    )
      return;
    last = performance.now();
    press.button.click();
  }
  function click(e: MouseEvent) {
    if (e.isTrusted && e.detail && last && performance.now() - last < 600) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  node.addEventListener('pointerdown', down);
  node.addEventListener('pointercancel', cancel);
  node.addEventListener('pointerup', up);
  node.addEventListener('click', click, true);
  return {
    destroy() {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointercancel', cancel);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('click', click, true);
    }
  };
}
