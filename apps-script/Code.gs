/*  REPO COPY of the Apps Script that runs behind the Deucon Leads sheet
 *  (Sheet > Extensions > Apps Script). Keep this file in step with the script
 *  whenever it changes. The real email addresses are NOT stored here because this
 *  repo is public: ALERT_EMAIL_ADDRESS, REPLY_TO_EMAIL_ADDRESS and GAVIN_EMAIL
 *  are placeholders. Keep the real ones in Apps Script only.
 */
/*******************************************************************
 *  DEUCON LEAD TRACKER (Google Apps Script)
 *
 *  >>> BEFORE THE DEMO: type Gavin's email address on the line
 *  >>> marked GAVIN_EMAIL below, then click Save (the disk icon).
 *  >>> No need to redeploy after changing an email address.
 *
 *  Every enquiry from the website form is added as a new row in
 *  this sheet, an email alert goes to everyone listed below, and the
 *  visitor gets an automatic "we received your enquiry" reply.
 *  Website visits are counted silently in the "Visits" tab.
 *
 *  Rule: no em dash characters anywhere in this file.
 *******************************************************************/

// ================== EMAIL SETTINGS (edit here) ==================
const MY_EMAIL    = 'ALERT_EMAIL_ADDRESS';
const GAVIN_EMAIL = '';   // <-- TYPE GAVIN'S EMAIL HERE, e.g. 'admin@deucon.co.za'

// Replies to the automatic acknowledgement go to this address.
const REPLY_TO_EMAIL = 'REPLY_TO_EMAIL_ADDRESS';
// ================================================================

// Name of the tab that counts website visits
const VISITS_SHEET = 'Visits';


// Name of the tab that holds the leads
const SHEET_NAME = 'Leads';

// Status options for the dropdown in the Status column
const STATUSES = ['New', 'Contacted', 'Site visit', 'Quoted', 'Won', 'Lost'];

// Column order (must match the header row)
const HEADERS = ['Received', 'Name', 'Company', 'Email', 'Phone', 'Service',
                 'Project details', 'Source page', 'Status', 'Notes'];

// Column numbers used below
const PHONE_COL = 5;


/**
 * Receives the website form. Runs every time someone clicks "Send enquiry".
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = (e && e.parameter) || {};

    // Spam trap: real visitors never fill in the hidden "website" field
    if (p.website) return reply_({ ok: true });

    const lead = {
      name:    clean_(p.name, 120),
      company: clean_(p.company, 120),
      email:   clean_(p.email, 160),
      phone:   cleanPhone_(p.phone),
      service: clean_(p.service, 80),
      message: clean_(p.message, 3000),
      page:    clean_(p.page, 300)
    };
    if (!lead.name || !lead.email) return reply_({ ok: false, error: 'Missing name or email' });

    addLeadRow_(lead, '');

    notify_(lead);
    acknowledge_(lead);
    return reply_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}


/**
 * GET requests:
 *  ?hit=1&page=/...  counts one website visit (sent silently by assets/visits.js)
 *  ?count=1          returns {"visits": N} so the site can show the total once switched on
 *  (no parameters)   lets you check the web app link works: open it in a browser
 */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.hit) {
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      getVisitsSheet_().appendRow([new Date(), clean_(p.page, 200)]);
    } finally {
      lock.releaseLock();
    }
    return ContentService.createTextOutput('ok');
  }
  if (p.count) {
    const sheet = getVisitsSheet_();
    return reply_({ visits: Math.max(0, sheet.getLastRow() - 1) });
  }
  return ContentService.createTextOutput('Deucon lead tracker is running.');
}


/**
 * RUN ONCE after pasting this script: Run > setup.
 * Formats the sheet: header row, Status dropdown, colours, column widths.
 */
function setup() {
  const sheet = getSheet_();

  // Header row
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setFontColor('#efe7d8').setBackground('#671204')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 34);
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(2);

  // Column widths
  const widths = [140, 160, 160, 210, 130, 200, 360, 200, 120, 260];
  widths.forEach((w, i) => sheet.setColumnWidth(i + 1, w));

  const rows = sheet.getMaxRows() - 1;

  // Formats
  sheet.getRange(2, 1, rows, 1).setNumberFormat('d mmm yyyy, hh:mm');
  sheet.getRange(2, PHONE_COL, rows, 1).setNumberFormat('@');   // phone as text, so a leading 0 is kept
  sheet.getRange(2, 7, rows, 1).setWrap(true);
  sheet.getRange(2, 10, rows, 1).setWrap(true);
  sheet.getRange(2, 1, rows, HEADERS.length).setVerticalAlignment('top');

  // Status dropdown
  const statusRange = sheet.getRange(2, 9, rows, 1);
  statusRange.setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build()
  );

  // Status colours (whole row is tinted by status)
  const dataRange = sheet.getRange(2, 1, rows, HEADERS.length);
  const colours = {
    'New':        '#f3dcd6',
    'Contacted':  '#dbe9fb',
    'Site visit': '#e7defa',
    'Quoted':     '#fff6c2',
    'Won':        '#d6f2dc',
    'Lost':       '#e6e8eb'
  };
  const rules = Object.keys(colours).map(status =>
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$I2="' + status + '"')
      .setBackground(colours[status])
      .setRanges([dataRange])
      .build()
  );
  sheet.setConditionalFormatRules(rules);

  SpreadsheetApp.getActive().toast('Deucon lead tracker is set up.', 'Done', 5);
}


/**
 * OPTIONAL: Run > sendTestLead to add a sample row and send a test email.
 * Delete the test row afterwards.
 */
function sendTestLead() {
  const lead = {
    name: 'Test Lead', company: 'Example (Pty) Ltd', email: MY_EMAIL, phone: '0821234567',
    service: 'Building services design', message: 'This is a test enquiry from the lead tracker script.',
    page: 'Script test'
  };
  addLeadRow_(lead, 'Delete this test row');
  notify_(lead);
}


// ------------------------- helpers -------------------------

// Adds one lead as a new row. The phone number is written as text so a leading 0 is never dropped.
function addLeadRow_(lead, notes) {
  const sheet = getSheet_();
  sheet.appendRow([
    new Date(), lead.name, lead.company, lead.email, '',
    lead.service, lead.message, lead.page,
    'New', notes
  ]);
  sheet.getRange(sheet.getLastRow(), PHONE_COL).setNumberFormat('@').setValue(lead.phone);
}

// Phone numbers: keep only digits and the usual separators (the cell is text, so it is never read as a formula).
function cleanPhone_(value) {
  return String(value || '').replace(/[^0-9+()\-. ]/g, '').trim().slice(0, 40);
}

function getVisitsSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(VISITS_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(VISITS_SHEET);
    sheet.getRange(1, 1, 1, 2).setValues([['Visited', 'Page']])
      .setFontWeight('bold').setFontColor('#efe7d8').setBackground('#671204');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 160);
    sheet.setColumnWidth(2, 360);
    sheet.getRange('A:A').setNumberFormat('d mmm yyyy, hh:mm');
  }
  return sheet;
}

// Automatic acknowledgement to the person who sent the enquiry.
// Note: it is sent from the Google account that deployed this script; replies go to REPLY_TO_EMAIL.
function acknowledge_(lead) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return;
  const first = String(lead.name || '').split(' ')[0];
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const text = [
    'Hi ' + first + ',',
    '',
    'Thank you for your enquiry about ' + (lead.service || 'your project') + '. We have received it, ' +
      'and Gavin Meyer will be in touch within one working day.',
    '',
    'If anything is urgent, simply reply to this email.',
    '',
    'Deucon (Pty) Ltd',
    'Electrical Engineering Consultants',
    'Aimed Vision'
  ].join('\n');
  const html =
    '<div style="font-family:Arial,sans-serif;max-width:560px;color:#1c1a19">' +
    '<div style="height:4px;background:#671204;margin:0 0 16px"></div>' +
    '<p>Hi ' + esc(first) + ',</p>' +
    '<p>Thank you for your enquiry about <b>' + esc(lead.service || 'your project') + '</b>. We have received it, ' +
    'and Gavin Meyer will be in touch within one working day.</p>' +
    '<p>If anything is urgent, simply reply to this email.</p>' +
    '<p style="margin-top:24px;color:#6e6e6e">Deucon (Pty) Ltd<br>Electrical Engineering Consultants<br>' +
    '<span style="letter-spacing:.2em;font-size:11px">AIMED VISION</span></p></div>';
  MailApp.sendEmail(lead.email, 'We have received your enquiry | Deucon', text,
    { name: 'Deucon', replyTo: REPLY_TO_EMAIL, htmlBody: html });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];   // first tab, renamed to "Leads"
    sheet.setName(SHEET_NAME);
  }
  return sheet;
}

// Trims, limits length, and stops text being treated as a spreadsheet formula
function clean_(value, maxLength) {
  let v = String(value || '').trim().slice(0, maxLength);
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return v;
}

function notify_(lead) {
  const to = [MY_EMAIL, GAVIN_EMAIL].filter(Boolean).join(',');
  if (!to) return;

  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const row = (label, value) =>
    '<tr><td style="padding:6px 12px;color:#6e6e6e;vertical-align:top">' + label +
    '</td><td style="padding:6px 12px;color:#1c1a19">' + esc(value).replace(/\n/g, '<br>') + '</td></tr>';

  const html =
    '<div style="font-family:Arial,sans-serif;max-width:600px">' +
    '<div style="height:4px;background:#671204;margin:0 0 16px"></div><h2 style="color:#671204;margin:0 0 4px">New website enquiry</h2>' +
    '<p style="color:#6e6e6e;margin:0 0 16px">Reply to this email to respond to ' + esc(lead.name) + ' directly.</p>' +
    '<table style="border-collapse:collapse;border:1px solid #e2dbcf;width:100%">' +
    row('Name', lead.name) + row('Company', lead.company) + row('Email', lead.email) +
    row('Phone number', lead.phone) + row('Service', lead.service) + row('Project details', lead.message) +
    row('Page', lead.page) +
    '</table>' +
    '<p style="margin-top:16px"><a href="' + SpreadsheetApp.getActive().getUrl() +
    '" style="color:#671204;font-weight:bold">Open the Deucon Leads sheet</a></p></div>';

  const options = { name: 'Deucon Website', htmlBody: html };
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) options.replyTo = lead.email;

  MailApp.sendEmail(to, 'New Deucon enquiry: ' + (lead.service || 'General') + ' (' + lead.name + ')',
    'New enquiry from ' + lead.name + ' (' + lead.email + '). Open the Deucon Leads sheet for details.', options);
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
