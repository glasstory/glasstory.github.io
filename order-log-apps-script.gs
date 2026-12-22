// ============================================================
//  ORDERS BACKEND (free, runs in your own Google account)
//  - Saves every website order and printed-glass quote request in this Google Sheet
//  - Emails you each new order the moment it is placed
//  - Feeds the private orders page at  yoursite/#admin
//
//  SETUP (about 10 minutes, once):
//  1. Go to sheets.new  -> name the sheet "Glasstory Orders".
//  2. Extensions > Apps Script. Delete what is there, paste this whole file.
//  3. Change PIN and OWNER_EMAIL below. Click Save.
//  4. Deploy > New deployment > type "Web app".
//       Execute as: Me    Who has access: Anyone
//     Click Deploy, allow the permissions, copy the Web app URL.
//  5. Paste that URL into config.js -> sheetWebhook, and upload the site again.
//  If you later edit this script: Deploy > Manage deployments > Edit > Version: New version.
// ============================================================

var PIN = '4826';                       // CHANGE THIS. You type it once on the orders page.
var OWNER_EMAIL = 'you@example.com';    // CHANGE THIS. New orders are emailed here.

var HEAD = ['Received', 'Order ID', 'Type', 'Status', 'Name', 'Phone', 'Need by', 'Total', 'Advance', 'Details (JSON)'];

function sheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName('Orders') || ss.insertSheet('Orders');
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Website sends orders and status changes here
function doPost(e) {
  var o = JSON.parse(e.postData.contents);
  var sh = sheet_();

  if (o.action === 'status') {
    if (String(o.pin) !== PIN) return json_({ ok: false });
    var ids = sh.getRange(2, 2, Math.max(sh.getLastRow() - 1, 1), 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (ids[i][0] === o.id) { sh.getRange(i + 2, 4).setValue(o.status); break; }
    }
    return json_({ ok: true });
  }

  var c = o.customer || o.request || {};
  var type = o.type || 'keepsake';
  sh.appendRow([new Date(), o.id, type, 'New', c.name || '', "'" + (c.phone || ''), c.needby || '', o.total || '', o.advance || '', JSON.stringify(o)]);

  try {
    var subject = type === 'printed-glass'
      ? 'New printed glass quote request · ' + (c.name || '')
      : 'New order ' + o.id + ' · ' + (c.name || '') + ' · Rs ' + Math.round(o.total || 0) + ' · code ' + (o.check || '');
    var body = o.text || JSON.stringify(o.request || o, null, 2);
    MailApp.sendEmail(OWNER_EMAIL, subject, body + '\n\nThis copy came straight from the website. If the WhatsApp message shows a different total or check code, it was edited.');
  } catch (err) {}

  return json_({ ok: true });
}

// Orders page reads the list here (PIN protected)
function doGet(e) {
  if (!e.parameter || String(e.parameter.pin) !== PIN) return json_({ ok: false });
  var sh = sheet_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return json_({ ok: true, rows: [] });
  var v = sh.getRange(2, 1, n, HEAD.length).getValues();
  var rows = v.map(function (r) {
    var d = {}; try { d = JSON.parse(r[9]); } catch (err) {}
    return { received: r[0], id: r[1], type: r[2], status: r[3] || 'New', name: r[4], phone: String(r[5]), needby: r[6] instanceof Date ? Utilities.formatDate(r[6], 'Asia/Kolkata', 'yyyy-MM-dd') : r[6], total: r[7], advance: r[8], details: d };
  });
  return json_({ ok: true, rows: rows });
}
