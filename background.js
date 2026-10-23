// Open side panel when user clicks the toolbar icon
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(err => console.error('setPanelBehavior:', err));
