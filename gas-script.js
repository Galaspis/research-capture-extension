/**
 * Research Capture — Google Apps Script
 *
 * HOW TO DEPLOY:
 * 1. Go to script.google.com → New project
 * 2. Paste this entire file into the editor
 * 3. Click Deploy → New deployment
 * 4. Type: Web app
 * 5. Execute as: Me
 * 6. Who has access: Anyone
 * 7. Click Deploy → copy the Web App URL
 * 8. Paste that URL in the extension Settings page
 */

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const { spreadsheetId, sheetName, category, sourceUrl, timestamp, fields } = data;

    // Open the spreadsheet by ID (must be in your Google Drive)
    const ss = SpreadsheetApp.openById(spreadsheetId);

    // Get or create a tab named after the category (e.g. "Hotels")
    let sheet = ss.getSheetByName(sheetName);

    const fieldKeys   = Object.keys(fields);
    const fieldValues = Object.values(fields).map(v => v || '');
    const headers     = ['Timestamp', 'Source URL', ...fieldKeys];
    const rowData     = [timestamp, sourceUrl, ...fieldValues];

    if (!sheet) {
      // First time: create the sheet and write headers
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow(headers);

      // Style the header row
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#1d4ed8');
      headerRange.setFontColor('#ffffff');
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 150);  // Timestamp
      sheet.setColumnWidth(2, 200);  // Source URL
    }

    sheet.appendRow(rowData);

    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Test this function manually in the GAS editor to verify it works
function testDoPost() {
  const mockEvent = {
    postData: {
      contents: JSON.stringify({
        spreadsheetId: 'YOUR_SHEET_ID_HERE',
        sheetName: 'Hotels',
        category: 'Hotels',
        sourceUrl: 'https://example.com/hotel',
        timestamp: new Date().toLocaleString('en-GB'),
        fields: {
          name: 'Test Hotel',
          phone: '+972-50-1234567',
          email: 'info@testhotel.com',
          website: 'https://testhotel.com',
          address: '1 Test Street, Tel Aviv',
          stars: '4',
          rooms: '120',
          amenities: 'Pool, Gym, Spa',
          notes: 'Test entry'
        }
      })
    }
  };

  const result = doPost(mockEvent);
  Logger.log(result.getContent());
}
