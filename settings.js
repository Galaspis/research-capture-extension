document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  document.getElementById('btn-save').addEventListener('click', saveSettings);
  document.getElementById('btn-add-client').addEventListener('click', addClient);

  // Show / hide API key toggle
  document.getElementById('btn-toggle-key').addEventListener('click', () => {
    const input = document.getElementById('api-key');
    const btn   = document.getElementById('btn-toggle-key');
    if (input.type === 'password') {
      input.type = 'text';
      btn.textContent = '🙈';
      btn.title = 'Hide key';
    } else {
      input.type = 'password';
      btn.textContent = '👁';
      btn.title = 'Show key';
    }
  });
});

async function loadSettings() {
  const { claudeApiKey = '', gasUrl = '', clients = [] } =
    await chrome.storage.local.get(['claudeApiKey', 'gasUrl', 'clients']);

  document.getElementById('api-key').value = claudeApiKey;
  document.getElementById('gas-url').value = gasUrl;
  renderClients(clients);
}

function renderClients(clients) {
  const container = document.getElementById('clients-list');
  container.innerHTML = '';

  if (clients.length === 0) {
    container.innerHTML = '<p style="color:#9ca3af;font-size:13px;margin-bottom:12px;">No clients yet. Add one below.</p>';
    return;
  }

  clients.forEach((client, index) => {
    const card = document.createElement('div');
    card.className = 'client-card';
    card.innerHTML = `
      <div class="client-card-header">
        <span class="client-number">Client ${index + 1}</span>
        <button class="btn-delete" data-index="${index}">Delete</button>
      </div>
      <div class="client-fields">
        <div class="field-group">
          <label>Client Name</label>
          <input type="text" data-index="${index}" data-field="name"
                 value="${escapeAttr(client.name)}" placeholder="e.g. Acme Travel">
        </div>
        <div class="field-group">
          <label>Google Sheet ID</label>
          <input type="text" data-index="${index}" data-field="sheetId"
                 value="${escapeAttr(client.sheetId)}" placeholder="Paste Sheet ID here">
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  // Delete buttons
  container.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      const index = parseInt(btn.dataset.index);
      const { clients = [] } = await chrome.storage.local.get('clients');
      clients.splice(index, 1);
      await chrome.storage.local.set({ clients });
      renderClients(clients);
    });
  });
}

async function addClient() {
  const { clients = [] } = await chrome.storage.local.get('clients');
  clients.push({ id: Date.now().toString(), name: '', sheetId: '' });
  await chrome.storage.local.set({ clients });
  renderClients(clients);
}

async function saveSettings() {
  const claudeApiKey = document.getElementById('api-key').value.trim();
  const gasUrl       = document.getElementById('gas-url').value.trim();

  // Collect edits from client cards
  const { clients = [] } = await chrome.storage.local.get('clients');

  document.querySelectorAll('[data-index][data-field]').forEach(input => {
    const i = parseInt(input.dataset.index);
    const field = input.dataset.field;
    if (clients[i]) clients[i][field] = input.value.trim();
  });

  await chrome.storage.local.set({ claudeApiKey, gasUrl, clients });

  const el = document.getElementById('save-status');
  el.textContent = '✓ Saved!';
  el.className = 'save-status success';
  setTimeout(() => { el.textContent = ''; el.className = 'save-status'; }, 2500);
}

function escapeAttr(str = '') {
  return str.replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
