/* Lead register template: the CSV download is made in the browser. No libraries, nothing is sent anywhere.
   toCsv() is what _qa/tool-tests.js runs in Node. */
(function (root) {
  'use strict';
  var COLUMNS = ['Date', 'Source', 'Company', 'Product', 'Quantity', 'City', 'Owner', 'Next action', 'Next action date', 'Status', 'Lost reason'];
  var EXAMPLE = [['2026-12-09', 'IndiaMART', 'Example buyer', 'HDPE granules', '5 tonnes', 'Faridabad', 'Sales 1', 'Call back with a quotation', '2026-12-10', 'Contacted', '']];
  var FILE = 'lead-register-template.csv';
  function cell(v) { v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  /* rows of cells to CSV text: CRLF line ends, the way Excel and Google Sheets expect */
  function toCsv(rows) { return rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n') + '\r\n'; }
  /* the file: a byte order mark so Excel reads it as UTF-8, the header row, then the example row */
  function file() { return String.fromCharCode(0xFEFF) + toCsv([COLUMNS].concat(EXAMPLE)); }

  var api = { COLUMNS: COLUMNS, EXAMPLE: EXAMPLE, FILE: FILE, cell: cell, toCsv: toCsv, file: file };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.svLeadRegister = api;

  var btn = document.getElementById('lrt-download');
  if (!btn) return;
  var tool = document.body.getAttribute('data-tool') || 'lead-register-template', counted = false;
  /* this tool has no inputs, so taking the template (a copy or a download) is what counts as using it */
  function used() { if (!counted && window.svTrack) { counted = true; window.svTrack('tool_used', { location: 'tool', tool_name: tool }); } }
  var copy = document.getElementById('lrt-copy'); if (copy) copy.addEventListener('click', used);
  btn.addEventListener('click', function () {
    var url = URL.createObjectURL(new Blob([file()], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = FILE; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    var note = document.getElementById('lrt-note'); if (note) note.textContent = 'Downloaded ' + FILE + '. Open it in Excel. In Google Sheets, use the import option in the file menu.';
    used();
  });
})(typeof window !== 'undefined' ? window : this);
