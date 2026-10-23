// ── Category definitions ──────────────────────────────────────────────────
const CATEGORIES = {
  hotel: {
    label: 'Hotels',
    fields: [
      { key: 'name',      label: 'Hotel Name',  type: 'text' },
      { key: 'phone',     label: 'Phone',        type: 'text' },
      { key: 'email',     label: 'Email',        type: 'email' },
      { key: 'website',   label: 'Website',      type: 'url' },
      { key: 'address',   label: 'Address',      type: 'text' },
      { key: 'stars',     label: 'Stars',        type: 'text' },
      { key: 'rooms',     label: 'No. of Rooms', type: 'text' },
      { key: 'amenities', label: 'Amenities',    type: 'text' },
      { key: 'notes',     label: 'Notes',        type: 'textarea' },
    ]
  },
  restaurant: {
    label: 'Restaurants',
    fields: [
      { key: 'name',     label: 'Restaurant Name', type: 'text' },
      { key: 'phone',    label: 'Phone',           type: 'text' },
      { key: 'email',    label: 'Email',           type: 'email' },
      { key: 'website',  label: 'Website',         type: 'url' },
      { key: 'address',  label: 'Address',         type: 'text' },
      { key: 'cuisine',  label: 'Cuisine Type',    type: 'text' },
      { key: 'capacity', label: 'Capacity',        type: 'text' },
      { key: 'notes',    label: 'Notes',           type: 'textarea' },
    ]
  },
  supplier: {
    label: 'Suppliers',
    fields: [
      { key: 'name',           label: 'Business Name',   type: 'text' },
      { key: 'contact_person', label: 'Contact Person',  type: 'text' },
      { key: 'phone',          label: 'Phone',           type: 'text' },
      { key: 'email',          label: 'Email',           type: 'email' },
      { key: 'website',        label: 'Website',         type: 'url' },
      { key: 'product',        label: 'Product / Service', type: 'text' },
      { key: 'notes',          label: 'Notes',           type: 'textarea' },
    ]
  },
  other: {
    label: 'Other',
    fields: [
      { key: 'name',    label: 'Name',    type: 'text' },
      { key: 'phone',   label: 'Phone',   type: 'text' },
      { key: 'email',   label: 'Email',   type: 'email' },
      { key: 'website', label: 'Website', type: 'url' },
      { key: 'address', label: 'Address', type: 'text' },
      { key: 'notes',   label: 'Notes',   type: 'textarea' },
    ]
  }
};

// ── State ─────────────────────────────────────────────────────────────────
let pageContent = null;
let currentCategory = 'hotel';

// ── DOM refs ──────────────────────────────────────────────────────────────
const categorySelect  = document.getElementById('category');
const clientSelect    = document.getElementById('client');
const pageInfoEl      = document.getElementById('page-info');
const fieldsArea      = document.getElementById('fields-area');
const statusEl        = document.getElementById('status');
const btnRead         = document.getElementById('btn-read');
const btnExtract      = document.getElementById('btn-extract');
const btnSave         = document.getElementById('btn-save');
const btnSettings     = document.getElementById('btn-settings');
const btnClear        = document.getElementById('btn-clear');

// ── Init ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  renderFields(currentCategory);
  await loadClients();

  categorySelect.addEventListener('change', () => {
    currentCategory = categorySelect.value;
    renderFields(currentCategory);
    pageContent = null;  // reset so AI can't use stale content for new category
  });

  btnRead.addEventListener('click', readPage);
  btnExtract.addEventListener('click', extractWithAI);
  btnSave.addEventListener('click', saveToSheet);
  btnClear.addEventListener('click', clearFields);
  btnSettings.addEventListener('click', () => chrome.runtime.openOptionsPage());
});

// ── Load clients into dropdown ────────────────────────────────────────────
async function loadClients() {
  const { clients = [] } = await chrome.storage.local.get('clients');
  clientSelect.innerHTML = '<option value="">— Select client —</option>';

  clients.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    clientSelect.appendChild(opt);
  });
}

// ── Render form fields based on category ─────────────────────────────────
function renderFields(category) {
  const config = CATEGORIES[category];
  fieldsArea.innerHTML = '';

  config.fields.forEach(field => {
    const group = document.createElement('div');
    group.className = 'field-group';

    const label = document.createElement('label');
    label.setAttribute('for', `f-${field.key}`);
    label.textContent = field.label;

    let input;
    if (field.type === 'textarea') {
      input = document.createElement('textarea');
      input.rows = 3;
    } else {
      input = document.createElement('input');
      input.type = field.type;
    }
    input.id = `f-${field.key}`;
    input.dataset.key = field.key;
    input.placeholder = field.label + '...';

    group.appendChild(label);
    group.appendChild(input);
    fieldsArea.appendChild(group);
  });
}

function getFieldValues() {
  const values = {};
  fieldsArea.querySelectorAll('[data-key]').forEach(el => {
    values[el.dataset.key] = el.value.trim();
  });
  return values;
}

function setFieldValues(data) {
  fieldsArea.querySelectorAll('[data-key]').forEach(el => {
    const val = data[el.dataset.key];
    if (val !== undefined && val !== null && val !== '') {
      el.value = val;
    }
  });
}

function clearFields() {
  fieldsArea.querySelectorAll('[data-key]').forEach(el => el.value = '');
  pageContent = null;
  pageInfoEl.innerHTML = '<div class="page-info-empty">Click "Read Page" to capture the current tab</div>';
  btnExtract.disabled = true;
  setStatus('');
}

// ── Read current page ─────────────────────────────────────────────────────
async function readPage() {
  setStatus('Reading page...', 'loading');
  btnRead.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id) {
      setStatus('No active tab found.', 'error');
      return;
    }

    // Inject a function directly — no separate content script file needed
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const clone = document.documentElement.cloneNode(true);
        clone.querySelectorAll('script, style, noscript, svg, path').forEach(el => el.remove());
        const text = (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').trim();

        const phones = [
          ...new Set(
            (text.match(/[\+\d][\d\s\-\(\)\.]{6,15}\d/g) || []).map(p => p.trim())
          )
        ].slice(0, 8);

        const emails = [
          ...new Set(text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g) || [])
        ].slice(0, 5);

        return {
          url:   window.location.href,
          title: document.title,
          text:  text.substring(0, 20000),
          phones,
          emails,
          meta:  document.querySelector('meta[name="description"]')?.content || ''
        };
      }
    });

    pageContent = results[0].result;

    // Update page info bar
    pageInfoEl.innerHTML = `
      <div class="page-info-title" title="${escapeHtml(pageContent.title)}">${escapeHtml(pageContent.title)}</div>
      <div class="page-info-url" title="${escapeHtml(pageContent.url)}">${escapeHtml(pageContent.url)}</div>
    `;

    // Auto-fill quick-win fields if empty
    const emailField = document.getElementById('f-email');
    const phoneField = document.getElementById('f-phone');
    const websiteField = document.getElementById('f-website');

    if (emailField && !emailField.value && pageContent.emails.length > 0) {
      emailField.value = pageContent.emails[0];
    }
    if (phoneField && !phoneField.value && pageContent.phones.length > 0) {
      phoneField.value = pageContent.phones[0];
    }
    if (websiteField && !websiteField.value) {
      try { websiteField.value = new URL(pageContent.url).origin; } catch (_) {}
    }

    // Enable AI button if API key is set
    const { claudeApiKey } = await chrome.storage.local.get('claudeApiKey');
    if (claudeApiKey) btnExtract.disabled = false;

    setStatus(`✓ Page read — ${pageContent.text.length.toLocaleString()} chars captured`, 'success');

  } catch (err) {
    if (err.message?.includes('Cannot access') || err.message?.includes('chrome://')) {
      setStatus('Cannot read this page type (restricted URL).', 'error');
    } else {
      setStatus('Error: ' + err.message, 'error');
    }
  } finally {
    btnRead.disabled = false;
  }
}

// ── Extract with Claude AI ────────────────────────────────────────────────
async function extractWithAI() {
  if (!pageContent) {
    setStatus('Click "Read Page" first.', 'error');
    return;
  }

  const { claudeApiKey } = await chrome.storage.local.get('claudeApiKey');
  if (!claudeApiKey) {
    setStatus('Add your Claude API key in Settings.', 'error');
    return;
  }

  setStatus('Asking Claude to extract fields...', 'loading');
  btnExtract.disabled = true;

  try {
    const category = CATEGORIES[currentCategory];
    const fieldList = category.fields.map(f => `- ${f.key}: ${f.label}`).join('\n');

    const prompt = `You are a research assistant. Extract business information from this webpage content.

Category: ${category.label}

Fields to extract:
${fieldList}

Page URL: ${pageContent.url}
Page title: ${pageContent.title}
Meta description: ${pageContent.meta}

Page text:
${pageContent.text.substring(0, 12000)}

Return ONLY a JSON object with the field keys above. Use empty string for any field not found. No markdown, no explanation — just the JSON object.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': claudeApiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error?.message || `API error ${response.status}`);
    }

    const result = await response.json();
    const rawText = result.content[0].text;

    // Handle JSON wrapped in markdown code blocks
    let jsonText = rawText;
    const mdMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (mdMatch) {
      jsonText = mdMatch[1];
    } else {
      const objMatch = rawText.match(/\{[\s\S]*\}/);
      if (objMatch) jsonText = objMatch[0];
    }

    const extracted = JSON.parse(jsonText.trim());
    setFieldValues(extracted);
    setStatus('✓ Fields filled by AI — review and edit as needed', 'success');

  } catch (err) {
    setStatus('AI error: ' + err.message, 'error');
  } finally {
    btnExtract.disabled = false;
  }
}

// ── Save to Google Sheet ──────────────────────────────────────────────────
async function saveToSheet() {
  const clientId = clientSelect.value;
  if (!clientId) {
    setStatus('Select a client first.', 'error');
    return;
  }

  const { clients = [], gasUrl } = await chrome.storage.local.get(['clients', 'gasUrl']);
  const client = clients.find(c => c.id === clientId);

  if (!client?.sheetId) {
    setStatus('Client has no Sheet ID — check Settings.', 'error');
    return;
  }
  if (!gasUrl) {
    setStatus('Google Apps Script URL missing — check Settings.', 'error');
    return;
  }

  const fields = getFieldValues();
  if (!fields.name) {
    setStatus('Name field is required before saving.', 'error');
    return;
  }

  setStatus('Saving to Google Sheet...', 'loading');
  btnSave.disabled = true;

  try {
    const payload = {
      spreadsheetId: client.sheetId,
      sheetName: CATEGORIES[currentCategory].label,
      category: CATEGORIES[currentCategory].label,
      sourceUrl: pageContent?.url || '',
      timestamp: new Date().toLocaleString('en-GB'),
      fields
    };

    const response = await fetch(gasUrl, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.success) {
      setStatus('✓ Saved to Google Sheets!', 'success');
    } else {
      throw new Error(result.error || 'Unknown error from sheet');
    }

  } catch (err) {
    setStatus('Save failed: ' + err.message, 'error');
  } finally {
    btnSave.disabled = false;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────
function setStatus(message, type = '') {
  statusEl.textContent = message;
  statusEl.className = 'status ' + type;
  if (type === 'success') {
    setTimeout(() => {
      if (statusEl.textContent === message) statusEl.textContent = '';
    }, 4000);
  }
}

function escapeHtml(str = '') {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
