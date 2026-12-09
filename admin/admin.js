const list = document.querySelector('#publications');
const editor = 'https://github.com/mariomarques01/visual-3d/new/main';

function saveOnGitHub(model, fields) {
  const revision = Date.now();
  const metadata = {
    path: model.path,
    revision,
    name: model.name,
    type: model.type,
    published: model.published,
    ...fields,
  };
  const filename = '_data/publicacoes/' + revision + '-' + crypto.randomUUID().slice(0, 8) + '.json';
  const target = new URL(editor);
  target.searchParams.set('filename', filename);
  target.searchParams.set('value', JSON.stringify(metadata, null, 2) + '\n');
  location.assign(target);
}

function renderModel(model) {
  const form = document.createElement('form');
  form.className = 'model-form';
  form.innerHTML = `
    <label>Nome <input name="name" required maxlength="80"></label>
    <label>Categoria <input name="type" required maxlength="50"></label>
    <div class="admin-actions">
      <button class="admin-secondary" type="submit">Salvar edição no GitHub ↗</button>
      <button class="admin-secondary" type="button" data-toggle></button>
      <span data-state></span>
    </div>`;
  const name = form.elements.namedItem('name');
  const type = form.elements.namedItem('type');
  name.value = model.name;
  type.value = model.type;
  form.querySelector('[data-state]').textContent = model.published ? 'Publicado' : 'Oculto';
  const toggle = form.querySelector('[data-toggle]');
  toggle.textContent = model.published ? 'Ocultar no GitHub ↗' : 'Republicar no GitHub ↗';
  toggle.addEventListener('click', () => saveOnGitHub(model, { published: !model.published }));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = { name: name.value.trim(), type: type.value.trim() };
    if (!fields.name || !fields.type) return;
    saveOnGitHub(model, fields);
  });
  return form;
}

try {
  const response = await fetch('../catalog.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error();
  const catalog = await response.json();
  list.replaceChildren(...catalog.map(renderModel));
  if (!catalog.length) list.textContent = 'Nenhum modelo cadastrado.';
} catch {
  list.textContent = 'Não foi possível carregar os modelos. Atualize a página para tentar novamente.';
}

window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
