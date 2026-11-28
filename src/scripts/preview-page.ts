/**
 * Preview page interactions that need no WebGL: the depth gauge driven by scroll
 * and the parts list that highlights a point on the photo.
 */

const MAX_DEPTH_M = 15;

export function initPreviewPage(root: HTMLElement): void {
  initDepthGauge(root);
  initPartsPicker(root);
}

function initDepthGauge(root: HTMLElement): void {
  const output = root.querySelector<HTMLOutputElement>('[data-depth]');
  if (!output) return;

  const unit = output.dataset.unit ?? 'm';
  const format = new Intl.NumberFormat(document.documentElement.lang || 'ru', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const update = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    root.style.setProperty('--depth', progress.toFixed(4));
    output.textContent = `${format.format(progress * MAX_DEPTH_M)} ${unit}`;
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initPartsPicker(root: HTMLElement): void {
  const buttons = root.querySelectorAll<HTMLButtonElement>('button[data-part]');
  const dots = root.querySelectorAll<HTMLElement>('.preview-dot[data-part]');
  if (!buttons.length) return;

  const pick = (name: string | undefined) => {
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.part === name)));
    dots.forEach((dot) => dot.classList.toggle('is-on', dot.dataset.part === name));
  };

  buttons.forEach((button) => {
    const select = () => pick(button.dataset.part);
    button.addEventListener('click', select);
    button.addEventListener('mouseenter', select);
    button.addEventListener('focus', select);
  });
}
