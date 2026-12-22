(function () {
  'use strict';
  var q = document.getElementById('gq');
  var topic = document.getElementById('gtopic');
  var reset = document.getElementById('greset');
  var list = document.getElementById('glist');
  var status = document.getElementById('gstatus');
  var empty = document.getElementById('gempty');
  if (!q) return;
  var items = Array.prototype.slice.call(list.querySelectorAll('.result-item'));
  function isEn() { return document.documentElement.lang === 'en'; }
  function apply() {
    var term = (q.value || '').trim().toLowerCase();
    var t = topic.value;
    var shown = 0;
    items.forEach(function (item) {
      var okTopic = !t || item.dataset.topic === t;
      var okTerm = !term || item.dataset.search.indexOf(term) !== -1;
      var show = okTopic && okTerm;
      item.hidden = !show;
      if (show) shown++;
    });
    empty.hidden = shown !== 0;
    status.textContent = isEn()
      ? shown + ' of ' + items.length + ' guides shown'
      : shown + ' من ' + items.length + ' أدلة معروضة';
  }
  q.addEventListener('input', apply);
  topic.addEventListener('change', apply);
  reset.addEventListener('click', function () { q.value = ''; topic.value = ''; apply(); q.focus(); });
  apply();
})();
