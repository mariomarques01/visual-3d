import { createViewer } from './viewer.js';

const iconPaths = {
  github: '<path d="M9 19c-4.3 1.3-4.3-2.2-6-2.7m12 5.7v-3.4c0-1 .1-1.4-.5-2 2.8-.3 5.7-1.4 5.7-6.3A5 5 0 0 0 19 6.8c.1-.3.6-1.6-.2-3.3 0 0-1.1-.4-3.5 1.3a12 12 0 0 0-6.5 0C6.4 3.1 5.3 3.5 5.3 3.5c-.8 1.7-.3 3-.2 3.3a5 5 0 0 0-1.3 3.5c0 4.9 2.9 6 5.7 6.3-.5.5-.6 1-.6 2V22"/>',
  diagonal: '<path d="M6 18 18 6M8 6h10v10"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  rotate: '<path d="M3 12a9 9 0 1 1 2.5 6.3M3 12V6m0 6h6"/>',
  reset: '<path d="M8 5H5v3m11-3h3v3M5 16v3h3m11-3v3h-3"/><circle cx="12" cy="12" r="2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
}

function button(name, label, action) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'icon-button';
  element.title = label;
  element.setAttribute('aria-label', label);
  element.innerHTML = icon(name, 17);
  element.addEventListener('click', action);
  return element;
}

function viewerControls(container, viewer) {
  const spin = button('rotate', 'Girar automaticamente', () => {
    const active = spin.getAttribute('aria-pressed') === 'true';
    spin.setAttribute('aria-pressed', String(!active));
    viewer.rotate(!active);
  });
  spin.setAttribute('aria-pressed', 'false');
  container.prepend(spin, button('reset', 'Restaurar posição e zoom', () => viewer.reset()));
}

const dialog = document.querySelector('#viewer-dialog');
const dialogStage = document.querySelector('#dialog-stage');
const dialogControls = document.querySelector('#dialog-controls');
const close = document.querySelector('#close-viewer');
let viewer;
let loadId = 0;

async function openModel(model) {
  const id = ++loadId;
  document.querySelector('#viewer-title').textContent = model.name;
  document.querySelector('#viewer-type').textContent = model.type + ' / ' + model.format;
  dialogStage.innerHTML = '<div class="stage-status" role="status">Carregando modelo…</div>';
  dialog.showModal();

  // Each load owns its stage, even if the dialog closes while the model loads.
  const stage = dialogStage.cloneNode(false);
  stage.removeAttribute('id');
  try {
    const next = await createViewer(stage, model);
    if (!dialog.open || id !== loadId) {
      next.dispose();
      return;
    }
    viewer = next;
    dialogStage.replaceChildren(stage);
    viewerControls(dialogControls, viewer);
  } catch {
    if (!dialog.open || id !== loadId) return;
    const fallback = document.createElement('img');
    fallback.src = model.preview || './assets/forma.svg';
    if (!model.preview) fallback.classList.add('model-placeholder');
    fallback.alt = 'Renderização de ' + model.name;
    fallback.className = 'dialog-fallback';
    const message = document.createElement('p');
    message.className = 'dialog-error';
    message.setAttribute('role', 'status');
    message.textContent = 'Não foi possível abrir a visualização interativa.';
    dialogStage.replaceChildren(fallback, message);
  }
}

close.innerHTML = icon('close');
close.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  loadId++;
  viewer?.dispose();
  viewer = undefined;
  dialogStage.replaceChildren();
  dialogControls.replaceChildren();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

document.querySelector('#github-link').innerHTML = icon('github');
document.querySelector('#feature-icon').innerHTML = icon('expand', 16);
async function loadCatalog() {
  const response = await fetch(new URL('./catalog.json', import.meta.url), { cache: 'no-cache' });
  if (!response.ok) throw new Error('Catálogo indisponível');
  return (await response.json()).filter(model => model.published)
    .sort((left, right) => Number(right.featured) - Number(left.featured));
}

let previewQueue = Promise.resolve();
const pendingPreviews = new WeakMap();
const previewObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const image = entry.target;
    const model = pendingPreviews.get(image);
    previewObserver.unobserve(image);
    pendingPreviews.delete(image);
    previewQueue = previewQueue.then(() => renderPreview(image, model)).catch(() => {});
  }
});

async function renderPreview(image, model) {
  const stage = document.createElement('div');
  stage.className = 'thumbnail-render';
  stage.setAttribute('aria-hidden', 'true');
  document.body.append(stage);
  let viewer;
  try {
    viewer = await createViewer(stage, model, { interactive: false });
    image.src = viewer.canvas.toDataURL('image/webp', .85);
    image.classList.remove('model-placeholder');
  } finally {
    viewer?.dispose();
    stage.remove();
  }
}

function showCollection(models) {
  if (models.length < 2) return;
  document.querySelector('#colecao').hidden = false;
  document.querySelector('#collection-nav').hidden = false;
  document.querySelector('#model-count').textContent = models.length + ' modelos';
  const cards = document.querySelector('#cards');
  for (const model of models) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.setAttribute('aria-label', 'Visualizar ' + model.name + ' em 3D');
    card.innerHTML = `
      <span class="card-art"><img alt="" width="600" height="450"><span class="card-format"></span></span>
      <span class="card-meta"><span><span class="card-name"></span><span class="card-type"></span></span><span class="card-arrow">${icon('diagonal', 16)}</span></span>`;
    const image = card.querySelector('img');
    image.src = model.preview || './assets/forma.svg';
    if (!model.preview) {
      image.classList.add('model-placeholder');
      pendingPreviews.set(image, model);
      previewObserver.observe(image);
    }
    card.querySelector('.card-format').textContent = model.format;
    card.querySelector('.card-name').textContent = model.name;
    card.querySelector('.card-type').textContent = model.type;
    card.addEventListener('click', () => openModel(model));
    cards.append(card);
  }
}

const viewFeature = document.querySelector('#open-feature');
viewFeature.disabled = true;
loadCatalog().then(models => {
  const featured = models[0];
  if (!featured) {
    document.querySelector('.hero p').textContent = 'A vitrine ainda não tem modelos publicados.';
    document.querySelector('.hero-view').hidden = true;
    viewFeature.hidden = true;
    return;
  }
  showCollection(models);
  document.querySelector('.hero p').textContent = 'Veja ' + featured.name + ' em 3D. Gire a peça e aproxime para descobrir os detalhes.';
  document.querySelector('#hero-model-name').textContent = featured.name;
  document.querySelector('.hero-view').setAttribute('aria-label', featured.name + ', modelo em destaque');
  const stage = document.querySelector('#hero-stage');
  const preview = stage.querySelector('img');
  document.querySelector('#hero-format').textContent = featured.format;
  preview.src = featured.preview || './assets/forma.svg';
  preview.classList.toggle('model-placeholder', !featured.preview);
  preview.alt = 'Renderização de ' + featured.name;
  viewFeature.disabled = false;
  viewFeature.addEventListener('click', () => openModel(featured));
  const controls = document.querySelector('#hero-controls');
  controls.append(button('expand', 'Abrir visualizador', () => openModel(featured)));
  return createViewer(stage, featured).then(hero => viewerControls(controls, hero));
}).catch(() => {
  document.querySelector('#hero-hint').textContent = 'Prévia do modelo';
});

window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
