(function () {
  'use strict';
  var form = document.getElementById('booking-form');
  if (!form) return;
  var name = document.getElementById('bname');
  var service = document.getElementById('bservice');
  var day = document.getElementById('bday');
  var status = document.getElementById('bstatus');
  var prefill = document.getElementById('prefill');
  var params = new URLSearchParams(location.search);
  var svc = params.get('service');
  if (svc && ['safety', 'light', 'review'].indexOf(svc) !== -1) {
    service.value = svc;
    prefill.textContent = document.documentElement.lang === 'en'
      ? 'Service preselected from the link you followed: ' + service.options[service.selectedIndex].textContent + '.'
      : 'تم اختيار الخدمة تلقائيًا من الرابط الذي فتحته: ' + service.options[service.selectedIndex].textContent + '.';
  }
  function isEn() { return document.documentElement.lang === 'en'; }
  function setErr(input, errEl, message) {
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errEl.textContent = message;
      errEl.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      errEl.textContent = '';
      errEl.hidden = true;
    }
  }
  function validate() {
    var firstBad = null;
    var nameMsg = '';
    if (!name.value.trim()) nameMsg = isEn() ? '✕ Enter your name so we know who to contact.' : '✕ أدخل اسمك حتى نعرف بمن نتصل.';
    setErr(name, document.getElementById('bname-err'), nameMsg);
    if (nameMsg) firstBad = firstBad || name;
    var dayMsg = '';
    if (!day.value) dayMsg = isEn() ? '✕ Choose a preferred day.' : '✕ اختر اليوم المفضل.';
    setErr(day, document.getElementById('bday-err'), dayMsg);
    if (dayMsg) firstBad = firstBad || day;
    return firstBad;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = validate();
    if (firstBad) {
      status.textContent = '';
      firstBad.focus();
      return;
    }
    var when = day.value + ' · ' + form.querySelector('input[name="time"]:checked').value;
    status.textContent = isEn()
      ? 'Demo only: your request was validated locally (' + when + ') and nothing was sent or saved.'
      : 'عرض تجريبي فقط: تم التحقق من طلبك محليًا (' + when + ') ولم يُرسل أو يُحفظ أي شيء.';
    // Inputs are preserved on error; on success the demo keeps them too so the user can edit.
  });
  name.addEventListener('input', function () { if (name.getAttribute('aria-invalid') === 'true') validate(); });
  day.addEventListener('input', function () { if (day.getAttribute('aria-invalid') === 'true') validate(); });
})();
