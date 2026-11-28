/* Deucon: lead tracker link and silent visit counter, shared by every page.
   No em dash characters anywhere in this file.

   - DEUCON_ENDPOINT is the Deucon Leads Google Sheet web app (Apps Script > Deploy > Web app).
     The enquiry form posts to it, and each visit is counted in its "Visits" tab.
   - The counter is silent: nothing shows on the site while SHOW_VISITS is false.
     Gavin's plan: switch it to true once the count passes about 100.
   - No cookies and no personal data: one row per browser session, with the date and the page only. */
window.DEUCON_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyCJuUB5WJynNYaGxkfGpP0r_u0UHapSZA8bMl6qdeqVwSREUGgMk60lpme643ZSVTsOA/exec';
window.DEUCON_SHOW_VISITS = false;

(function () {
  var url = window.DEUCON_ENDPOINT;
  if (!url) return;

  // Count once per browser session, per page
  var key = 'deucon-visit:' + location.pathname;
  var counted = false;
  try { counted = sessionStorage.getItem(key) === '1'; sessionStorage.setItem(key, '1'); } catch (e) {}
  if (!counted) {
    var img = new Image();
    img.src = url + '?hit=1&page=' + encodeURIComponent(location.pathname) + '&t=' + Date.now();
  }

  // Show the total only once switched on
  if (!window.DEUCON_SHOW_VISITS) return;
  document.addEventListener('DOMContentLoaded', function () {
    var slots = document.querySelectorAll('[data-visits]');
    if (!slots.length) return;
    fetch(url + '?count=1').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || typeof d.visits !== 'number') return;
      var text = d.visits.toLocaleString('en-ZA') + ' visits';
      slots.forEach(function (el) { el.textContent = text; el.hidden = false; });
    }).catch(function () {});
  });
})();
