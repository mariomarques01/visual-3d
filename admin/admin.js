const repositoryName = 'mariomarques01/visual-3d';
const branch = { repositoryNameWithOwner: repositoryName, branchName: 'main' };
const connect = document.querySelector('#connect');
const upload = document.querySelector('#upload');
const dashboard = document.querySelector('#dashboard');
const list = document.querySelector('#publications');
const status = document.querySelector('#admin-status');
const tokenInput = document.querySelector('#token');
let token = '';
let head;
let catalog = [];
let busy = false;

function notify(message, error = false) {
  status.textContent = message;
  status.toggleAttribute('data-error', error);
}

async function request(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('Acesso recusado pelo GitHub. Confira o token e as permissões do repositório.');
  }
  const result = await response.json();
  if (!response.ok || result.errors?.length) {
    throw new Error(result.errors?.[0]?.message ?? result.message ?? 'Falha na comunicação com o GitHub.');
  }
  return result.data;
}

async function run(message, action) {
  if (busy) return;
  busy = true;
  const buttons = Array.from(document.querySelectorAll('button'));
  buttons.forEach(button => { button.disabled = true; });
  notify(message);
  try {
    await action();
  } catch (error) {
    notify(error.message, true);
  } finally {
    busy = false;
    buttons.forEach(button => { button.disabled = false; });
  }
}

function readFile(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsDataURL(blob);
  });
}

async function saveCatalog(next, headline, additions = []) {
  const contents = await readFile(new Blob([JSON.stringify(next, null, 2) + '\n']));
  const result = await request(`
    mutation Publish($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) { commit { oid } }
    }
  `, {
    input: {
      branch,
      expectedHeadOid: head,
      message: { headline },
      fileChanges: { additions: [...additions, { path: 'catalog.json', contents }] },
    },
  });
  head = result.createCommitOnBranch.commit.oid;
  catalog = next;
  renderList();
  notify('Alteração enviada. O GitHub Pages vai atualizar a vitrine automaticamente.');
}

function renderList() {
  list.replaceChildren();
  for (const model of catalog) {
    const form = document.createElement('form');
    form.className = 'model-form';
    form.innerHTML = `
      <label>Nome <input name="name" required maxlength="80"></label>
      <label>Categoria <input name="type" required maxlength="50"></label>
      <div class="admin-actions"><button class="admin-secondary" type="submit">Salvar edição</button>
      <button class="admin-secondary" type="button" data-toggle></button><span data-state></span></div>`;
    form.elements.name.value = model.name;
    form.elements.type.value = model.type;
    form.querySelector('[data-state]').textContent = model.published ? 'Publicado' : 'Oculto';
    const toggle = form.querySelector('[data-toggle]');
    toggle.textContent = model.published ? 'Ocultar da vitrine' : 'Republicar';
    function update(fields) {
      return catalog.map(entry => entry.id === model.id ? { ...entry, ...fields } : entry);
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const name = form.elements.name.value.trim();
      const type = form.elements.type.value.trim();
      if (!name || !type) return notify('Preencha o nome e a categoria.', true);
      if (name === model.name && type === model.type) return;
      run('Salvando edição…', () => saveCatalog(update({ name, type }), 'Atualiza ' + model.name));
    });
    toggle.addEventListener('click', () => {
      run('Atualizando visibilidade…', () =>
        saveCatalog(update({ published: !model.published }), (model.published ? 'Oculta ' : 'Republica ') + model.name));
    });
    list.append(form);
  }
}

connect.addEventListener('submit', event => {
  event.preventDefault();
  run('Conectando ao GitHub…', async () => {
    token = tokenInput.value.trim();
    tokenInput.value = '';
    try {
      const result = await request(`
        query {
          repository(owner: "mariomarques01", name: "visual-3d") {
            viewerPermission
            ref(qualifiedName: "refs/heads/main") {
              target { oid ... on Commit { file(path: "catalog.json") { object { ... on Blob { text } } } } }
            }
          }
        }
      `);
      if (!['WRITE', 'MAINTAIN', 'ADMIN'].includes(result.repository?.viewerPermission)) {
        throw new Error('O usuário do GitHub não tem acesso de escrita ao repositório.');
      }
      const target = result.repository.ref.target;
      catalog = JSON.parse(target.file.object.text);
      head = target.oid;
      renderList();
      connect.hidden = true;
      dashboard.hidden = false;
      notify('Conectado ao GitHub.');
    } catch (error) {
      token = '';
      throw error;
    }
  });
});

document.querySelector('#disconnect').addEventListener('click', () => {
  token = '';
  head = undefined;
  catalog = [];
  list.replaceChildren();
  upload.reset();
  dashboard.hidden = true;
  connect.hidden = false;
  notify('');
  tokenInput.focus();
});

async function thumbnail(model, file) {
  const { createViewer } = await import('../viewer.js');
  const stage = document.createElement('div');
  stage.className = 'admin-render';
  stage.setAttribute('aria-hidden', 'true');
  document.body.append(stage);
  const url = URL.createObjectURL(file);
  let viewer;
  try {
    viewer = await createViewer(stage, { ...model, file: url }, { interactive: false });
    const blob = await new Promise(resolve => viewer.canvas.toBlob(resolve, 'image/webp', .88));
    if (!blob) throw new Error('Não foi possível gerar uma miniatura.');
    return await readFile(blob);
  } finally {
    viewer?.dispose();
    URL.revokeObjectURL(url);
    stage.remove();
  }
}

upload.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(upload);
  const name = fields.get('name').trim();
  const type = fields.get('type').trim();
  const file = fields.get('file');
  if (!name || !type) return notify('Preencha o nome e a categoria.', true);
  if (!/\.stl$/i.test(file.name) || !file.size || file.size > 20_000_000) {
    return notify('Selecione um arquivo STL de até 20 MB.', true);
  }

  run('Preparando o modelo para publicação…', async () => {
    const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'modelo';
    const id = slug + '-' + crypto.randomUUID().slice(0, 8);
    const model = {
      id, name, type, format: 'STL', color: fields.get('color'),
      file: './models/' + id + '.stl', published: true,
    };
    const preview = await thumbnail(model, file);
    const contents = await readFile(file);
    notify('Enviando o modelo ao GitHub…');
    await saveCatalog([...catalog, model], 'Publica ' + name, [
      { path: model.file.slice(2), contents },
      { path: 'assets/' + id + '.webp', contents: preview },
    ]);
    upload.reset();
  });
});
