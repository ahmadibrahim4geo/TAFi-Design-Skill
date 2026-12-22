(function () {
  'use strict';
  const payload = window.TAFI_PATTERNS;
  const patterns = payload.patterns || [];
  const $ = (s, r = document) => r.querySelector(s);
  const cardsEl = $('#cards');
  const qEl = $('#q'), axisEl = $('#axis'), taskEl = $('#task'), dataEl = $('#data');
  const statusEl = $('#status'), emptyEl = $('#empty'), resetEl = $('#reset');
  const chipsEl = $('#axis-chips'), viewFullEl = $('#view-full'), viewBriefEl = $('#view-brief');
  const zoomEl = $('#zoom'), zoomStage = $('#zoom-stage'), zoomTitle = $('#zoom-title'), zoomClose = $('#zoom-close');
  let brief = false;

  const AXIS_NAMES = { 1: 'التكوين والمدارس البصرية', 2: 'ترتيب الانتباه', 3: 'الشبكات والمسافات', 4: 'الخطوط', 5: 'اللون', 6: 'المكوّنات والتنقل', 7: 'الصور والبيانات', 8: 'الحركة والعمق' };
  const TASK_GROUPS = {
    find: ['lookup', 'search', 'find', 'discover', 'browse', 'scan', 'view', 'inspect'],
    compare: ['compare', 'choose', 'procure', 'review', 'evaluate'],
    buy: ['buy', 'add', 'save', 'update', 'confirm', 'submit', 'checkout', 'cancel', 'delete', 'archive'],
    read: ['read', 'study', 'learn', 'recite', 'edit', 'analyze', 'report', 'code', 'verify', 'explain', 'present'],
    form: ['fill', 'configure', 'book', 'validate', 'submit', 'input', 'trip'],
    monitor: ['monitor', 'triage', 'respond', 'escalate', 'assign', 'decide', 'track', 'report'],
    navigate: ['navigate', 'return', 'open', 'overlay', 'organize', 'manage', 'view', 'rotate'],
    author: ['edit', 'reorder', 'rank', 'sort', 'preview', 'rotate', 'save', 'update', 'add']
  };

  // User-language hints (including colloquial Arabic and mixed English) → pattern ids.
  const HINTS = [
    { re: /(فاضي|فوقاني|هيرو|بانر|مقدمه|hero|banner)/, ids: ['axis1-whitespace-structure', 'axis3-reserved-space', 'axis5-contrast-over-image', 'axis1-focal-point'] },
    { re: /(مش عارف|تايه|مبهم|مش واضح|لخبطه|مشتت|وضوح|confus)/, ids: ['axis2-single-primary-action', 'axis4-type-scale', 'axis2-status-first-rows', 'axis6-command-search'] },
    { re: /(موبايل|جوال|هاتف|تجاوب|ما يمشي|mobile|responsive)/, ids: ['axis2-density-mode', 'axis6-table-vs-cards', 'axis7-safe-crop', 'axis6-filters-query-summary'] },
    { re: /(عربي|مختلط|انجليزي|ثنائي|ترجمه|rtl|bilingual|arabic)/, ids: ['axis4-arabic-latin-pairing', 'axis4-numerals-context', 'axis4-line-height-arabic', 'axis4-emphasis-without-italics'] },
    { re: /(فاتوره|فاتورة|اسعار|أسعار|عمله|عملة|سعر|price|invoice|ارقام|أرقام)/, ids: ['axis4-numerals-context', 'axis7-units-sources', 'axis7-chart-or-table', 'axis5-accent-restraint'] },
    { re: /(متاخر|متأخر|طلبات|شحنه|شحنة|تتبع|order|late|dashboard|لوحه|لوحة)/, ids: ['axis2-data-over-decoration', 'axis2-status-first-rows', 'axis3-density-mode', 'axis7-units-sources'] },
    { re: /(زحمه|زحمة|كثافه|كثافة|بطيء|بطي|تقيل|performance|slow)/, ids: ['axis3-density-mode', 'axis8-state-change-motion', 'axis8-reduced-motion', 'axis2-progressive-disclosure'] },
    { re: /(سله|سلة|اضافه|إضافة|cart|checkout|دفع)/, ids: ['axis2-single-primary-action', 'axis8-state-change-motion', 'axis2-evidence-before-cta', 'axis5-state-contrast'] },
    { re: /(صوره|صورة|صور|قص|معرض|قبل وبعد|مبتوره|مبتورة|image|crop)/, ids: ['axis7-safe-crop', 'axis7-image-comparison', 'axis7-alt-fallback', 'axis5-contrast-over-image'] },
    { re: /(حركه|حركة|انتقال|تحريك|animat|motion|transition)/, ids: ['axis8-state-change-motion', 'axis8-reduced-motion', 'axis8-focus-continuity', 'axis8-3d-purpose'] },
    { re: /(مقارنه|مقارنة|موردين|عروض|مواصفات|compare|spec|جدول)/, ids: ['axis6-table-vs-cards', 'axis7-chart-or-table', 'axis1-swiss-grid', 'axis2-evidence-before-cta'] },
    { re: /(قرايه|قراءة|مقال|بحث|تحقيق|read|article|docs)/, ids: ['axis3-measure', 'axis4-type-scale', 'axis4-line-height-arabic', 'axis1-editorial-asymmetry'] },
    { re: /(بحث|ابحث|رقم|كود|sku|search|lookup)/, ids: ['axis6-command-search', 'axis6-filters-query-summary', 'axis2-evidence-before-cta', 'axis2-progressive-disclosure'] },
    { re: /(كود|امر|أمر|نسخ|برمجه|برمجة|code|copy)/, ids: ['axis4-arabic-latin-pairing', 'axis6-command-search', 'axis8-focus-continuity', 'axis7-alt-fallback'] },
    { re: /(متحف|معرض|قطعه|قطعة|ثقافي|فن|museum|exhibition)/, ids: ['axis1-focal-point', 'axis1-editorial-asymmetry', 'axis6-breadcrumb-context', 'axis7-alt-fallback'] },
    { re: /(وضع ليلي|داكن|ظلام|dark|theme)/, ids: ['axis5-dark-elevation', 'axis5-semantic-color-roles', 'axis8-depth-layers', 'axis5-state-contrast'] }
  ];

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  const STOP = new Set('من في على الى عن مع او و ثم ان انه هذا هذه ذلك التي الذي ما لا هل كيف لماذا ليش ايش ايه عايز عايزه ابغي اريد ابي حاب حابه فيه فيها عندي شكلها كده دي ده اللي حابب ياريت ممكن علشان عشان بس مش مو ازاي عامل عامله صفحه الصفحه موقع حاجه حاجات يكون تكون لو كمان بعد قبل كل بعض غير زي the a an to for of and or in on with is are it this that i want need make page site'.split(' '));

  // Build searchable text per pattern once.
  for (const p of patterns) {
    p._hay = norm([p.title_ar, p.title_en, ...(p.synonyms || []), ...(p.tags || []), p.principle, p.example && p.example.content, ...(p.cautions || []), ...p.alternatives.map(a => a.name)].join(' '));
  }
  const byId = Object.fromEntries(patterns.map(p => [p.id, p]));

  // Axis select
  for (let a = 1; a <= 8; a++) {
    const o = document.createElement('option'); o.value = String(a); o.textContent = `${a}. ${AXIS_NAMES[a]}`; axisEl.appendChild(o);
  }
  const srcIds = new Set(); patterns.forEach(p => p.source_ids.forEach(id => srcIds.add(id)));
  $('#stat-total').textContent = String(patterns.length).padStart(2, '0');
  $('#stat-pairs').textContent = String(patterns.length);
  $('#stat-sources').textContent = String(srcIds.size);

  // Quick axis chips (browse by axis without opening the select)
  const AXIS_SHORT = ['التكوين', 'الانتباه', 'الشبكات', 'الخطوط', 'اللون', 'المكوّنات', 'الصور والبيانات', 'الحركة'];
  const chipButtons = [];
  function addChip(value, label, title) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'axis-chip'; b.dataset.axis = value; b.textContent = label;
    if (title) b.title = title; else b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', String(value === axisEl.value));
    b.addEventListener('click', () => { axisEl.value = value; apply(); });
    chipsEl.appendChild(b); chipButtons.push(b);
  }
  addChip('', 'الكل', 'كل المحاور');
  for (let a = 1; a <= 8; a++) addChip(String(a), `${a} ${AXIS_SHORT[a - 1]}`, `${a}. ${AXIS_NAMES[a]}`);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  const TYPE_AR = { standard: 'معيار/دليل', 'user-study': 'دراسة مستخدمين', 'observed-example': 'مثال مرصود', 'author-judgment': 'حكم خبير', experiment: 'تجربة' };

  function cardHtml(p) {
    const syn = (p.synonyms || []).slice(0, 4).map(s => `<li>${esc(s)}</li>`).join('');
    const alts = p.alternatives.map(a => `<li><b>${esc(a.name)}</b> — ${esc(a.when)}</li>`).join('');
    const impl = p.implementation.map(x => `<li>${esc(x)}</li>`).join('');
    const cautions = (p.cautions || []).map(x => `<li>${esc(x)}</li>`).join('');
    const conds = p.selection_conditions.map(x => `<li>${esc(x)}</li>`).join('');
    const srcs = p.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> <span class="badge-type">${esc(TYPE_AR[s.type] || s.type)}</span> · ${esc(s.checked_on)}${s.retrieval_status === 'verified_via_web' ? ' · تحقق عبر الويب' : s.http_status === 0 ? ' · تعذّر الفتح المباشر' : ''}</li>`).join('');
    return `
    <article class="card" id="${esc(p.id)}" data-id="${esc(p.id)}" aria-labelledby="t-${esc(p.id)}">
      <div class="card-head">
        <div class="card-meta"><span class="axis-badge">المحور ${p.axis} · ${esc(p.axis_ar)}</span><span class="card-id">${esc(p.id)}</span></div>
        <h2 id="t-${esc(p.id)}">${esc(p.title_ar)}</h2>
        <span class="en" lang="en" dir="ltr">${esc(p.title_en)}</span>
        <ul class="synonyms" aria-label="مرادفات">${syn}</ul>
        <p class="principle">${esc(p.principle)}</p>
      </div>
      <div class="card-body">
        <div class="compare" role="group" aria-label="مقارنة أصلية">
          <figure class="demo good"><figcaption>✓ المثال المقترح</figcaption><iframe title="مثال: ${esc(p.title_ar)}" sandbox="allow-scripts" loading="lazy" srcdoc="${esc(p.example.preview_html)}"></iframe><button type="button" class="zoom-btn" data-zoom="good" data-id="${esc(p.id)}" aria-label="تكبير المثال المقترح: ${esc(p.title_ar)}">تكبير المعاينة</button></figure>
          <figure class="demo bad"><figcaption>✕ الحالة المضادة</figcaption><iframe title="حالة مضادة: ${esc(p.title_ar)}" sandbox="allow-scripts" loading="lazy" srcdoc="${esc(p.example.counter_html)}"></iframe><button type="button" class="zoom-btn" data-zoom="bad" data-id="${esc(p.id)}" aria-label="تكبير الحالة المضادة: ${esc(p.title_ar)}">تكبير المعاينة</button></figure>
        </div>
        <p class="demo-note"><b>العامل المتغيّر:</b> ${esc(p.example.changed_factor)} — ${esc(p.example.note)}</p>
        <div class="facts">
          <div class="fact"><h3>متى ينفع؟</h3><ul>${conds}</ul></div>
          <div class="fact warn"><h3>متى يفشل / تحذير</h3><ul>${cautions}</ul></div>
        </div>
        <details class="more">
          <summary>القرار التنفيذي والبدائل والدليل والمصادر</summary>
          <h3>كيف تطبّقه</h3><ul>${impl}</ul>
          <h3>بدائل بحسب السياق</h3><ul>${alts}</ul>
          <h3>الدليل</h3>
          <p><b>سلوكي:</b> ${esc(p.evidence.behavioral)}<br><b>بصري:</b> ${esc(p.evidence.visual)}<br><b>تاريخ الفحص:</b> ${esc(p.evidence.checked_on)}</p>
          <h3>المصادر (${p.sources.length})</h3>
          <ul class="src-list">${srcs}</ul>
        </details>
      </div>
    </article>`;
  }

  function apply() {
    const q = norm(qEl.value);
    const tokens = q.split(' ').filter(t => t.length > 1 && !STOP.has(t));
    const axis = axisEl.value, task = taskEl.value, data = dataEl.value;
    let hintIds = new Set();
    if (tokens.length) {
      for (const h of HINTS) if (h.re.test(qEl.value) || h.re.test(q)) h.ids.forEach(id => hintIds.add(id));
    }
    const visible = [];
    for (const p of patterns) {
      if (axis && String(p.axis) !== axis) continue;
      if (data && !p.use_characteristics.density.includes(data)) continue;
      if (task) {
        const group = TASK_GROUPS[task] || [];
        if (!p.use_characteristics.actions.some(a => group.includes(a))) continue;
      }
      if (tokens.length) {
        const direct = tokens.every(t => p._hay.includes(t));
        const hinted = hintIds.has(p.id) || [...hintIds].some(id => byId[id] && byId[id].axis === p.axis);
        if (!direct && !hinted) continue;
        // If query has direct matches, still allow hint matches in other axes only when cue phrase matched.
        if (!direct && hintIds.size === 0) continue;
      }
      visible.push(p);
    }
    // Sort: exact token matches first, then by axis/id.
    if (tokens.length) {
      visible.sort((a, b) => {
        const sa = tokens.filter(t => a._hay.includes(t)).length, sb = tokens.filter(t => b._hay.includes(t)).length;
        return sb - sa || a.axis - b.axis || a.id.localeCompare(b.id);
      });
    }
    cardsEl.innerHTML = visible.map(cardHtml).join('');
    cardsEl.classList.toggle('brief', brief);
    viewFullEl.setAttribute('aria-pressed', String(!brief));
    viewBriefEl.setAttribute('aria-pressed', String(brief));
    for (const b of chipButtons) b.setAttribute('aria-pressed', String(b.dataset.axis === axis));
    statusEl.textContent = `عرض ${visible.length} من ${patterns.length} بطاقة${q ? ' · البحث: «' + qEl.value.trim() + '»' : ''}`;
    emptyEl.hidden = visible.length !== 0;
    const url = new URL(location.href);
    const params = new URLSearchParams();
    if (qEl.value.trim()) params.set('q', qEl.value.trim());
    if (axis) params.set('axis', axis);
    if (task) params.set('task', task);
    if (data) params.set('data', data);
    if (brief) params.set('view', 'brief');
    history.replaceState(null, '', params.toString() ? '?' + params.toString() : location.pathname);
  }

  let t;
  qEl.addEventListener('input', () => { clearTimeout(t); t = setTimeout(apply, 120); });
  axisEl.addEventListener('change', apply); taskEl.addEventListener('change', apply); dataEl.addEventListener('change', apply);
  resetEl.addEventListener('click', () => { qEl.value = ''; axisEl.value = ''; taskEl.value = ''; dataEl.value = ''; apply(); qEl.focus(); });
  viewFullEl.addEventListener('click', () => { brief = false; apply(); });
  viewBriefEl.addEventListener('click', () => { brief = true; apply(); });

  // Enlarge one preview in a modal dialog; iframes are created on open and removed on close
  // so the card grid keeps exactly two sandboxed preview documents per card at rest.
  let zoomTrigger = null;
  function openZoom(btn) {
    const p = byId[btn.dataset.id];
    if (!p || !zoomEl) return;
    const good = btn.dataset.zoom === 'good';
    zoomTrigger = btn;
    const html = good ? p.example.preview_html : p.example.counter_html;
    zoomTitle.textContent = (good ? 'المثال المقترح: ' : 'الحالة المضادة: ') + p.title_ar;
    zoomStage.innerHTML = '';
    const fig = document.createElement('figure');
    fig.className = 'demo ' + (good ? 'good' : 'bad');
    const cap = document.createElement('figcaption');
    cap.textContent = good ? '✓ المثال المقترح' : '✕ الحالة المضادة';
    const ifr = document.createElement('iframe');
    ifr.setAttribute('sandbox', 'allow-scripts');
    ifr.setAttribute('title', (good ? 'مثال مكبّر: ' : 'حالة مضادة مكبّرة: ') + p.title_ar);
    ifr.setAttribute('srcdoc', html);
    fig.appendChild(cap); fig.appendChild(ifr);
    zoomStage.appendChild(fig);
    const note = document.createElement('p'); note.className = 'demo-note';
    note.textContent = `العامل المتغيّر: ${p.example.changed_factor} — ${p.example.note}`;
    zoomStage.appendChild(note);
    zoomEl.showModal();
    zoomClose.focus();
  }
  cardsEl.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.zoom-btn'); if (b) openZoom(b); });
  zoomClose.addEventListener('click', () => zoomEl.close());
  zoomEl.addEventListener('click', (e) => { if (e.target === zoomEl) zoomEl.close(); });
  zoomEl.addEventListener('close', () => { zoomStage.innerHTML = ''; if (zoomTrigger && document.body.contains(zoomTrigger)) zoomTrigger.focus(); zoomTrigger = null; });
  document.addEventListener('keydown', (e) => {
    if (zoomEl.open) return;
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); qEl.focus(); }
    if (e.key === 'Escape' && document.activeElement === qEl && qEl.value) { qEl.value = ''; apply(); }
  });

  // Restore filters from URL
  const params = new URLSearchParams(location.search);
  if (params.get('q')) qEl.value = params.get('q');
  if (params.get('axis')) axisEl.value = params.get('axis');
  if (params.get('task')) taskEl.value = params.get('task');
  if (params.get('data')) dataEl.value = params.get('data');
  brief = params.get('view') === 'brief';
  apply();
})();
