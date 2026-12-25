#!/usr/bin/env node
// TAFi lightweight knowledge retrieval. No dependencies, works offline with Node 18+.
// Usage:
//   node scripts/retrieve.mjs --text "وصف المهمة بلغة المستخدم" [--limit 3] [--json]
//   node scripts/retrieve.mjs --journey path/to/journey.json [--limit 3] [--json]
//   node scripts/retrieve.mjs --validate-case path/to/case.json
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
function arg(name, def) { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] ?? true) : def; }
const has = (name) => args.includes('--' + name);

// -------- validation mode --------
if (has('validate-case')) {
  const file = arg('validate-case');
  let c;
  try { c = JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')); } catch (e) { console.error('FAIL: cannot parse case JSON:', e.message); process.exit(1); }
  const errors = [];
  if (!c.source || !c.source.type || !c.source.origin || !c.source.checked_on || !c.source.license) errors.push('missing source {type, origin, checked_on, license}');
  if (!Array.isArray(c.evidence) || c.evidence.length === 0 || c.evidence.every(e => typeof e === 'string' && e.trim() === '')) errors.push('missing evidence');
  if (!c.outcome || !c.lesson) errors.push('missing outcome or lesson');
  if (/تحسن|أفضل|improved|better/i.test(JSON.stringify(c.outcome || '')) && (!Array.isArray(c.evidence) || c.evidence.length === 0)) errors.push('claims improvement without evidence');
  if (errors.length) { console.error('REJECTED:', errors.join('; ')); process.exit(1); }
  console.log('ACCEPTED:', c.id || '(no id)', '- source and evidence present');
  process.exit(0);
}

// -------- retrieval --------
function normalize(s) {
  return String(s || '').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // diacritics/tatweel
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
}
const STOP = new Set('من في على الى عن مع او و ثم ان انه هذا هذه ذلك التي الذي ما لا هل كيف لماذا ليش ايش ايه عايز عايزه ابغي اريد ابي حاب حابه فيه فيها عندي شكلها كده دي ده اللي حابب ياريت ممكن علشان عشان بس مش مو ازاي عامل عامله صفحه الصفحه موقع حاجه حاجات يكون تكون لو كمان بعد قبل كل بعض غير زي please the a an to for of and or in on with is are it this that i want need make my me page site app'.split(' '));

// Dialect / colloquial / cross-domain cues mapped to open characteristics and tags.
const CUES = [
  // "أعلى الصفحة فاضي" is two signals: emptiness (whitespace/focal structure) and the top slot (hero/landing).
  { re: /(فاضي|فاضيه|فراغ|خالي|empty)/, tags: ['whitespace', 'focal', 'فراغ', 'مساحة'], prop: {}, why: 'يشير إلى فراغ أو خلل في تكوين الصفحة (فراغ بنيوي أو مساحة ضائعة)' },
  { re: /(فوقاني|هيرو|بانر|مقدمه|واجهه|hero|banner)/, tags: ['hero', 'landing', 'banner'], prop: { content: ['hero', 'landing section', 'brand story'] }, why: 'يشير إلى المقدمة/البانر أو أعلى الصفحة' },
  { re: /(?:^|\s)نص(?:\s|$)|كلام|كتابه|مقروء|واضح|باين|readab|legib|text over|text on/i, tags: ['contrast', 'scrim', 'typography'], prop: {}, why: 'يشير إلى وضوح النص/قراءته' },
  { re: /(مش عارف|تايه|مافيش وضوح|مبهم|مش واضح|لخبطه|مشتت|confus)/, tags: ['cta', 'hierarchy', 'hierarchy', 'title', 'status'], prop: {}, why: 'يشير إلى غياب الهرمية أو الإجراء التالي' },
  { re: /(زحمه|مزدحم|كثييير|كثافه|تقيل|بطيي?ء|performance|slow|تفاعل)/, tags: ['density', 'compact', 'table', 'performance', 'motion'], prop: { density: ['high'] }, why: 'يشير إلى الكثافة أو سرعة التفاعل' },
  { re: /(موبايل|جوال|هاتف|شاشه صغيره|mobile|responsive|تجاوب|ما يمشي)/, tags: ['mobile', 'responsive', 'table', 'crop', 'filter'], prop: { devices: ['mobile'] }, why: 'يشير إلى قيد جهاز الهاتف أو التجاوب' },
  { re: /(عربي|rtl|مختلط|انجليزي|ثنائي|ترجمه|bilingual|arabic)/, tags: ['arabic', 'rtl', 'bilingual', 'numerals', 'pairing', 'line-height'], prop: {}, why: 'يشير إلى العربية/الاتجاه/المحتوى المختلط' },
  { re: /(سعر|اسعار|فاتوره|تكلفه|عمله|خصم|price|invoice|checkout|سله|دفع|شراء|اشتري)/, tags: ['price', 'invoice', 'checkout', 'numerals', 'compare', 'cta', 'evidence'], prop: { actions: ['buy', 'checkout', 'compare'], content: ['invoice', 'comparison', 'price table'] }, why: 'يشير إلى قرار شراء/سعر/فاتورة' },
  { re: /(طلب|طلبات|متاخر|تاخير|شحن|توصيل|شحنه|تتبع|order|track|late)/, tags: ['orders', 'status', 'alert', 'monitor', 'table', 'evidence'], prop: { actions: ['triage', 'monitor', 'track', 'lookup'], content: ['orders', 'alerts', 'logistics'] }, why: 'يشير إلى متابعة طلب/شحنة أو فرز عناصر متأخرة' },
  { re: /(جدول|مقارنه|قارن|مواصفات|مورد|موردين|عروض|compare|spec|supplier)/, tags: ['compare', 'table', 'specification', 'swiss', 'chart'], prop: { actions: ['compare', 'choose', 'review'], content: ['specifications', 'supplier offers', 'comparison'] }, why: 'يشير إلى مقارنة دقيقة/جدول مواصفات' },
  { re: /(صوره|صور|قص|معرض|قبل وبعد|خريطه|رسم|مخطط|chart|image|crop)/, tags: ['image', 'crop', 'compare', 'chart', 'alt', 'scrim', 'caption'], prop: { content: ['image', 'figure', 'chart'] }, why: 'يشير إلى الصور/المخططات/القص' },
  { re: /(حركه|انتقال|تحريك|animat|motion|transition|تفاعل|hover)/, tags: ['motion', 'animation', 'focus', 'feedback', 'reduced', 'dialog'], prop: {}, why: 'يشير إلى الحركة/الانتقال/التركيز' },
  { re: /(قراءه|قراءة|طويل|ملل|مقال|تحقيق|دراسه|توثيق|ابحاث|بحث علمي|ورقه بحث|read|article|report|docs)/, tags: ['read', 'article', 'documentation', 'measure', 'type-scale', 'table'], prop: { actions: ['read', 'study'], content: ['article', 'report', 'documentation'] }, why: 'يشير إلى القراءة أو المحتوى الطويل' },
  { re: /(حجز|موعد|عياده|ميعاد|booking|appointment|clinic)/, tags: ['cta', 'form', 'proximity', 'alert', 'status'], prop: { actions: ['book', 'confirm'], content: ['booking', 'form'] }, why: 'يشير إلى رحلة حجز/تأكيد' },
  { re: /(متحف|معرض|قطعه اثريه|ثقافي|فن|museum|exhibition|art)/, tags: ['discover', 'focal', 'editorial', 'image', 'breadcrumb', 'whitespace'], prop: { actions: ['discover', 'view', 'browse'], content: ['artwork', 'exhibition'] }, why: 'يشير إلى اكتشاف بصري/ثقافي' },
  { re: /(لوحه|اداره|موظف|فريق|مهام|مخزون|جرد|dashboard|admin|inventory|ops)/, tags: ['dashboard', 'table', 'density', 'compact', 'status', 'triage', 'elevation'], prop: { actions: ['triage', 'monitor', 'manage'], content: ['orders', 'inventory', 'work queue'] }, why: 'يشير إلى لوحة عمل/إدارة' },
  { re: /(وضع ليلي|داكن|ظلام|dark|theme|ليل)/, tags: ['dark', 'elevation', 'semantic', 'color'], prop: {}, why: 'يشير إلى سمة داكنة/ألوان' },
  { re: /(تنبيه|تنبيهات|حساس|مصنع|مراقبه|قديم|متاخر البيانات|alert|sensor|monitor)/, tags: ['alert', 'status', 'monitor', 'provenance', 'meta', 'units'], prop: { actions: ['monitor', 'triage'], content: ['alerts', 'sensor reading'] }, why: 'يشير إلى مراقبة/تنبيهات وبيانات متغيرة' },
  { re: /(بحث|ابحث|رقم|كود|sku|lookup|search|command)/, tags: ['search', 'lookup', 'sku', 'command-search', 'evidence'], prop: { actions: ['search', 'lookup'] }, why: 'يشير إلى بحث برقم/رمز' },
  { re: /(فلتر|فلترة|مرشح|تصفيه|filter)/, tags: ['filter', 'search', 'filters', 'progressive'], prop: { actions: ['filter', 'search'] }, why: 'يشير إلى التصفية' },
  { re: /(نموذج|حقول|ادخال|form|input|خطا|error|validation)/, tags: ['form', 'focus', 'error', 'proximity', 'validation', 'contrast'], prop: { content: ['form'] }, why: 'يشير إلى نموذج/إدخال/أخطاء' },
  { re: /(رساله الخطا|رسالة خطأ|موضع الخطا|مكان الخطا|بعيد عن الحقل|error message|validation message|field error)/, tags: ['error-message', 'validation-message', 'aria-describedby', 'proximity', 'error', 'form'], prop: { content: ['form', 'feedback'] }, why: 'يشير إلى موضع رسالة الخطأ وربطها بالحقل المسبب' },
  { re: /(سله|اضافه|cart|add)/, tags: ['cart', 'feedback', 'motion', 'cta', 'evidence'], prop: { actions: ['add', 'buy'] }, why: 'يشير إلى إضافة/سلة' },
  { re: /(طباعه|خط|عنوان|نص|typography|font|heading)/, tags: ['type-scale', 'pairing', 'numerals', 'line-height', 'emphasis', 'caption', 'typography'], prop: {}, why: 'يشير إلى الخط/الطباعة' },
  { re: /(لون|الوان|اخضر|احمر|ازرق|اصفر|تباين|contrast|color|palette)/, tags: ['color', 'semantic', 'accent', 'contrast', 'scrim', 'focus', 'لون', 'الوان'], prop: {}, why: 'يشير إلى اللون/التباين' },
  // "أوامر" in "البحث بالأوامر" is command-search, not code; keep this cue for code snippets and copy actions only.
  { re: /(كود|نسخ|برمجه|api|developer|code|copy)/, tags: ['code', 'bilingual', 'pairing', 'documentation', 'tabs'], prop: { content: ['documentation'] }, why: 'يشير إلى كود/أمر داخل واجهة' },
  { re: /(كامل الشاشه|عرض الشاشه|مساحات فاضيه|فراغ جانبي|محشور|في النص|في المنتصف|نصف الشاشه|split.?pane|full.?width|full.?viewport|dead.?space|half.?screen|narrow container)/i, tags: ['full-width', 'split-pane', 'dead-space', 'grid', 'span', 'مساحات فاضية', 'كامل الشاشة', 'عرض الشاشة'], prop: { content: ['workbench', 'map tool', 'gallery'] }, why: 'يشير إلى استغلال كامل مساحة الشاشة ومنع الفراغ الجانبي الميت' },
  { re: /(landing.?page|صفحه هبوط|هبوط نمطيه|بورتفوليو|سيره ذاتيه|portfolio|cv|github|بانوراما|منشئ اوامر|موجه اوامر|workbench|prompt builder|tool.?first)/i, tags: ['tool-first', 'no-landing', 'workbench', 'portfolio', 'cv', 'أداة'], prop: { content: ['workbench', 'prompt builder', 'map tool', 'portfolio'] }, why: 'يشير إلى أداة أو ملف أعمال لا يناسبه قالب Landing Page النمطي' },
  { re: /(eyebrow|kicker|ai.?slop|card.?in.?card|button wall|شارات زخرفيه|كبسولات زخرفيه|بطاقات متداخله|جدار ازرار|ترقيم وهمي|زينة نمطيه)/i, tags: ['anti-clutter', 'no-badges', 'no-eyebrow', 'data-over-decoration', 'زينة', 'شارات'], prop: {}, why: 'يشير إلى إزالة الزينة النمطية والشارات والبطاقات المتداخلة' },
  { re: /(3.?size|three.?size|font.?famil|tabular.?nums|مقاسات الخط|سلم الخطوط|عائلات خطيه|انضباط الخط|حجم الخط فوق الطيه)/i, tags: ['type-scale', 'typography', 'numerals', 'tabular-nums', 'سلم طباعي'], prop: {}, why: 'يشير إلى انضباط سلم الخطوط والأحجام والأرقام الجدولية' },
];

function loadJsonl(rel) {
  return readFileSync(join(ROOT, rel), 'utf8').split(/\r?\n/).filter(Boolean).map(l => JSON.parse(l));
}
const patterns = loadJsonl('knowledge/patterns.jsonl');
const sources = loadJsonl('knowledge/sources.jsonl');

let text = String(arg('text', '') || '');
let journey = null;
if (arg('journey')) {
  journey = JSON.parse(readFileSync(resolve(process.cwd(), arg('journey')), 'utf8'));
  text += ' ' + [journey.context, journey.actor, journey.goal, ...(journey.actions || []), ...(journey.evidence || []), ...(journey.constraints || []), ...(journey.tags || [])].join(' ');
}
const limit = Math.min(10, Math.max(1, parseInt(arg('limit', '3'), 10) || 3));
const normText = normalize(text);
const tokens = normText.split(' ').filter(t => t.length > 1 && !STOP.has(t));

const cueHits = [];
for (const cue of CUES) if (cue.re.test(text) || cue.re.test(normText)) cueHits.push(cue);

const results = patterns.map(p => {
  let score = 0; const reasons = [];
  const hay = normalize([p.title_ar, p.title_en, ...p.synonyms, ...p.tags].join(' '));
  const tagSet = new Set([...p.tags.map(normalize), ...p.synonyms.map(normalize)]);
  const matchedTokens = tokens.filter(t => tagSet.has(t) || hay.split(' ').includes(t));
  if (matchedTokens.length) { score += Math.min(6, matchedTokens.length * 1.2); reasons.push(`كلمات مطابقة: ${[...new Set(matchedTokens)].slice(0, 4).join('، ')}`); }
  for (const cue of cueHits) {
    const tagHits = p.tags.filter(t => cue.tags.includes(normalize(t)) || cue.tags.includes(t));
    if (tagHits.length) { score += 2.2; reasons.push(cue.why); }
  }
  let propScore = 0;
  if (journey) {
    const uc = p.use_characteristics;
    const acts = (journey.actions || []).map(normalize), conts = (journey.constraints || []).join(' ').toLowerCase();
    const aMatch = uc.actions.filter(a => acts.some(x => x.includes(normalize(a)) || normalize(a).includes(x))).length;
    if (aMatch) { propScore += 2.5; reasons.push('يتوافق مع أفعال الرحلة'); }
    if ((journey.tags || []).some(t => p.tags.includes(t) || p.synonyms.includes(t))) { propScore += 1.5; }
    if (/هاتف|mobile|موبايل/.test(conts) && uc.devices.includes('mobile')) { propScore += 0.8; }
    if (/كثاف|daily|يومي|متكرر/.test(conts + JSON.stringify(journey)) && uc.frequency.includes('frequent')) { propScore += 0.8; }
  }
  for (const cue of cueHits) {
    for (const [k, vals] of Object.entries(cue.prop)) {
      if (k === 'actions' && vals.some(v => p.use_characteristics.actions.includes(v))) propScore += 0.8;
      if (k === 'content' && vals.some(v => p.use_characteristics.content.some(c => c.includes(v) || v.includes(c)))) propScore += 0.8;
      if (k === 'devices' && vals.some(v => p.use_characteristics.devices.includes(v))) propScore += 0.8;
      if (k === 'density' && vals.some(v => p.use_characteristics.density.includes(v))) propScore += 0.8;
    }
  }
  score += propScore;
  if (propScore >= 2) reasons.push('خصائص الاستخدام تطابق سياق المهمة');
  return { p, score, reasons: [...new Set(reasons)] };
}).sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));

let top = results.filter(r => r.score > 0).slice(0, limit);
if (top.length === 0) top = results.slice(0, limit).map(r => ({ ...r, reasons: ['لا توجد مطابقة قوية؛ هذه بطاقات عامة عالية القيمة للاستكشاف'] }));

const sourceMap = Object.fromEntries(sources.map(s => [s.id, s]));
const output = top.map(r => ({
  id: r.p.id, axis: r.p.axis, title_ar: r.p.title_ar, title_en: r.p.title_en,
  score: Number(r.score.toFixed(2)), why: r.reasons.length ? r.reasons : ['قيمة تصميمية عامة'],
  cautions: r.p.cautions, alternatives: r.p.alternatives, source_ids: r.p.source_ids,
  sources: r.p.source_ids.map(id => ({ id, title: sourceMap[id]?.title, url: sourceMap[id]?.url, checked_on: sourceMap[id]?.checked_on })),
  counter_example: r.p.example.counter_html
}));

if (has('json')) {
  console.log(JSON.stringify(output, null, 2));
} else {
  console.log(`TAFi retrieval — top ${output.length} for: ${text.slice(0, 90)}${text.length > 90 ? '…' : ''}\n`);
  for (const [i, o] of output.entries()) {
    console.log(`${i + 1}. ${o.title_ar} (${o.title_en}) — ${o.id} · score ${o.score}`);
    console.log(`   لماذا: ${o.why.join('؛ ')}`);
    console.log(`   تحذير: ${(o.cautions || []).slice(0, 2).join('؛ ')}`);
    console.log(`   بديل: ${(o.alternatives || []).map(a => `${a.name} — ${a.when}`).slice(0, 2).join('؛ ')}`);
    console.log(`   المصدر: ${o.source_ids.join(', ')} (${o.sources.map(s => s.checked_on).filter(Boolean)[0] || '—'})`);
    console.log(`   الحالة المضادة: ${o.counter_example ? 'متاحة في البطاقة/الأطلس' : '—'}\n`);
  }
}
