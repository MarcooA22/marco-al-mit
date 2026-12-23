const $ = (id) => document.getElementById(id);
const status = $('live-status');
const route = $('route-done');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lastUpdateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Argentina/Buenos_Aires',
});
const routeLength = route.getTotalLength();

let lastSnapshot = null;
let shownProgress = 0;
let animationFrame;
let refreshing = false;
let toastTimer;

function readSnapshot(data) {
  if (data?.campaign !== 'marco-al-mit-2027') {
    throw new Error('Campaña incorrecta');
  }

  const { progressPercent, updatedAt } = data;
  if (!Number.isInteger(progressPercent) || progressPercent < 0 || progressPercent > 100) {
    throw new Error('Avance inválido');
  }
  if (updatedAt === null ? progressPercent !== 0 : (
    typeof updatedAt !== 'string' ||
    !/(?:Z|[+-]\d{2}:\d{2})$/.test(updatedAt) ||
    !Number.isFinite(Date.parse(updatedAt))
  )) {
    throw new Error('Fecha de actualización inválida');
  }

  return { progressPercent, updatedAt };
}

function position(percent) {
  const distance = routeLength * percent / 100;
  const point = route.getPointAtLength(distance);
  const before = route.getPointAtLength(Math.max(0, distance - 1));
  const after = route.getPointAtLength(Math.min(routeLength, distance + 1));
  const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;

  $('traveler').setAttribute('transform', `translate(${point.x} ${point.y})`);
  $('airplane').setAttribute('transform', `rotate(${angle * .35})`);
  route.setAttribute('stroke-dasharray', `${percent} ${100 - percent}`);
  route.style.visibility = percent === 0 ? 'hidden' : '';
  shownProgress = percent;
}

function moveTo(target) {
  cancelAnimationFrame(animationFrame);
  const from = shownProgress;
  if (reduceMotion.matches || from === target) {
    position(target);
    return;
  }

  const start = performance.now();
  function animate(now) {
    const elapsed = Math.min(1, (now - start) / 1000);
    position(from + (target - from) * (1 - (1 - elapsed) ** 3));
    if (elapsed < 1) animationFrame = requestAnimationFrame(animate);
  }
  animationFrame = requestAnimationFrame(animate);
}

function cutoffLabel(updatedAt) {
  return `Último corte: ${lastUpdateFormat.format(new Date(updatedAt))} (hora argentina).`;
}

function renderSnapshot(snapshot) {
  const { progressPercent, updatedAt } = snapshot;
  $('big-percent').textContent = `${progressPercent}%`;
  $('map').setAttribute('aria-label', `Ruta de Buenos Aires a Cambridge. Avance registrado: ${progressPercent} por ciento.`);
  moveTo(progressPercent);
  const note = updatedAt
    ? cutoffLabel(updatedAt)
    : 'Todavía no hay un corte de aportes confirmado.';
  if ($('updated').textContent !== note) $('updated').textContent = note;
}

function setStatus(state, label) {
  status.dataset.state = state;
  status.textContent = label;
  status.hidden = false;
}

async function refresh() {
  if (refreshing) return;
  refreshing = true;

  try {
    const response = await fetch(`data.json?corte=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('No se pudo consultar el avance');

    const snapshot = readSnapshot(await response.json());
    renderSnapshot(snapshot);
    lastSnapshot = snapshot;
    setStatus('current', 'En línea');
  } catch {
    setStatus('unavailable', 'Sin actualizar');
    const note = lastSnapshot?.updatedAt
      ? cutoffLabel(lastSnapshot.updatedAt)
      : 'No pudimos consultar el avance. Volvemos a intentar en un minuto.';
    if ($('updated').textContent !== note) $('updated').textContent = note;
  } finally {
    refreshing = false;
  }
}

function notify(message) {
  $('toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3200);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const copyButton = $('copy');
const shareButton = $('share');
copyButton.addEventListener('click', async () => {
  const alias = $('alias').textContent.trim();
  if (await copyText(alias)) {
    notify('Alias copiado.');
    return;
  }

  const range = document.createRange();
  range.selectNodeContents($('alias'));
  const selection = window.getSelection();
  if (selection) {
    selection.removeAllRanges();
    selection.addRange(range);
  }
  notify(`Podés copiar el alias manualmente: ${alias}`);
});

shareButton.addEventListener('click', async () => {
  const url = new URL('./', location.href).href;
  const text = 'Soy Marco Amado. Me aceptaron en Reality Hack at MIT. Acá podés conocer mi historia y acompañarme a hacer posible el viaje.';
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Marco al MIT', text, url });
      return;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
  }

  notify(await copyText(`${text}\n${url}`)
    ? 'Mensaje copiado para compartir.'
    : 'Podés compartir la dirección desde tu navegador.');
});

copyButton.hidden = false;
shareButton.hidden = false;
setStatus('loading', 'Consultando');
position(0);
refresh();
setInterval(refresh, 60000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refresh();
});
