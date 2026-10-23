# Research Capture — Chrome Extension

A Chrome extension (Manifest V3) that captures business research from any webpage into a Google Sheet, with optional AI extraction by Claude. Everything runs in the side panel; a small Google Apps Script writes the rows to your Sheet.

## Features

- Side panel UI that stays open while you browse
- **Read Page** grabs the whole page in one click: visible text (first 20,000 characters), title, URL, meta description, plus phone numbers and e-mail addresses found by regex
- Optional **AI extraction**: the captured text is sent to Claude, which fills the fields of the chosen category
- Four fixed categories, each with its own field set: Hotels, Restaurants, Suppliers, Other
- Several clients, each with its own Google Sheet; one tab per category is created automatically with a styled, frozen header row
- Works on any website

## Tech stack

- Chrome Extension (Manifest V3), vanilla JavaScript
- Google Apps Script web app (appends rows to Google Sheets)
- Anthropic Claude, model `claude-haiku-4-5-20251001`, called directly from the side panel (optional)

## Install the extension

1. Clone the repo
2. Open `chrome://extensions` in Chrome
3. Enable **Developer mode**, click **Load unpacked**
4. Select the project folder

## Deploy the Apps Script

1. Go to script.google.com and create a new project
2. Paste the contents of `gas-script.js` into the editor
3. Deploy → New deployment, type **Web app**
4. Execute as: **Me**; who has access: **Anyone**
5. Deploy and copy the Web App URL

The target spreadsheet must be in the Google Drive of the account that deployed the script.

## Configure

Open the extension's Settings page (options) and enter:

- the Apps Script Web App URL
- a Claude API key (optional, needed only for AI extraction; stored in `chrome.storage.local`)
- the list of clients: a name and the Google Sheet ID for each

## How it works

```
Click "Read Page" in the side panel
        ↓
A script injected into the tab returns title, URL, meta description,
page text (first 20,000 chars) and regex-found phones / e-mails
        ↓
Pick a category (Hotels / Restaurants / Suppliers / Other)
        ↓
Optional: "Extract with AI" sends the captured text to Claude,
which returns JSON that fills the category's form
        ↓
Review / edit the fields, pick a client, click Save
        ↓
fetch() posts the row to the Apps Script web app
        ↓
Apps Script opens the client's Sheet, creates the category tab
if needed (styled header) and appends the row
```

`background.js` only makes the toolbar icon open the side panel; all logic lives in `sidepanel.js`.

## Files

| File | Purpose |
|------|---------|
| `sidepanel.html/js` | Side panel UI: page capture, categories, AI extraction, save |
| `settings.html/js` | Settings page: API key, Apps Script URL, clients |
| `background.js` | Service worker that opens the side panel on click |
| `gas-script.js` | Google Apps Script code (deploy separately) |
| `manifest.json` | Extension manifest |
| `icons/` | Extension icons |
