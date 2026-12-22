/* TAFi Design Skill — React 18 framework example (original, synthetic data).
   Rational Method preliminary check: Q (m³/s) = C × I × A / 360.
   Not a substitute for qualified engineering review. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const LIMITS = {
  c: { min: 0.05, max: 1 },
  i: { min: 1, max: 1000 },
  a: { min: 0.01, max: 10000 },
};

function fmt(n, digits = 2) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function validate(values) {
  const errors = {};
  const check = (key, label, { min, max }, unit, verb) => {
    const raw = String(values[key]).trim();
    if (raw === '') { errors[key] = `أدخل ${label}.`; return; }
    const n = Number(raw);
    if (!Number.isFinite(n)) { errors[key] = `${label} يجب أن ${verb} رقمًا.`; return; }
    if (n < min || n > max) errors[key] = `${label} يجب أن ${verb} بين ${min} و${max} ${unit}.`;
  };
  check('c', 'معامل الجريان C', LIMITS.c, '', 'يكون');
  check('i', 'شدة المطر I', LIMITS.i, 'مم/ساعة', 'تكون');
  check('a', 'المساحة A', LIMITS.a, 'هكتار', 'تكون');
  return errors;
}

function App() {
  const [c, setC] = useState('0.85');
  const [i, setI] = useState('82');
  const [a, setA] = useState('1.4');
  const [unit, setUnit] = useState('cms');
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState([]);
  const [nextId, setNextId] = useState(1);
  const [toast, setToast] = useState('');
  const [lastDeleted, setLastDeleted] = useState(null);
  const refs = { c: useRef(null), i: useRef(null), a: useRef(null) };
  const savedHeadingRef = useRef(null);

  useEffect(() => {
    if (!lastDeleted) return undefined;
    const timer = setTimeout(() => setLastDeleted(null), 10000);
    return () => clearTimeout(timer);
  }, [lastDeleted]);

  const showToast = (message) => {
    setToast('');
    setTimeout(() => setToast(message), 30);
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const values = { c, i, a };
    const found = validate(values);
    setErrors(found);
    const first = ['c', 'i', 'a'].find((key) => found[key]);
    if (first) {
      showToast('لم يُحسب الناتج: راجع الحقول المطلوبة.');
      if (refs[first].current) refs[first].current.focus();
      return;
    }
    const qcms = (Number(c) * Number(i) * Number(a)) / 360;
    setResult({ c: Number(c), i: Number(i), a: Number(a), qcms });
    showToast('حُدِّث الناتج.');
  };

  const onReset = () => {
    setC('0.85'); setI('82'); setA('1.4'); setUnit('cms');
    setErrors({}); setResult(null); showToast('أُعيدت القيم الافتراضية.');
  };

  const applyPreset = (value) => {
    setC(value);
    setErrors((prev) => { const next = { ...prev }; delete next.c; return next; });
  };

  const onSave = () => {
    if (!result) return;
    const id = nextId;
    setSaved((rows) => [...rows, { id, c: result.c, i: result.i, a: result.a, qcms: result.qcms }]);
    setNextId(id + 1);
    setLastDeleted(null);
    showToast(`حُفظ الفحص #${id} في السجل.`);
  };

  const onDelete = (row) => {
    setSaved((rows) => rows.filter((r) => r.id !== row.id));
    setLastDeleted(row);
    showToast(`حُذف الفحص #${row.id} من السجل.`);
  };

  const onUndo = () => {
    if (!lastDeleted) return;
    const row = lastDeleted;
    setSaved((rows) => [...rows, row].sort((x, y) => x.id - y.id));
    setLastDeleted(null);
    showToast(`أُعيد الفحص #${row.id} إلى السجل.`);
  };

  const displayValue = result ? (unit === 'lps' ? result.qcms * 1000 : result.qcms) : 0;
  const displayUnit = unit === 'lps' ? 'ل/ث' : 'م³/ث';
  const ltrUnit = unit === 'lps' ? 'L/s' : 'm³/s';

  return (
    <div className="shell">
      <header className="header">
        <div className="wrap header-inner">
          <div>
            <p className="eyebrow">TAFi Design Skill · مثال تطبيق بإطار عمل</p>
            <h1>حاسبة التصريف الأولي</h1>
            <p className="lede">فحص أولي سريع لذروة التصريف بطريقة راشيونال. أرقام افتراضية اصطناعية للتدريب والمراجعة فقط، وليست بديلًا عن مراجعة مهندس مختص.</p>
          </div>
          <span className="badge"><span className="dot" aria-hidden="true"></span> React 18 · يعمل دون اتصال</span>
        </div>
      </header>

      <main id="main" className="layout" tabIndex={-1}>
        <section className="card" aria-labelledby="form-title">
          <h2 id="form-title">المدخلات</h2>
          <p className="hint">عدّل القيم ثم اضغط «احسب». الحقول المفقودة أو الخارجة عن المدى تُظهر خطأ مرتبطًا بالحقل ولا تُنتج ناتجًا.</p>
          <form onSubmit={onSubmit} noValidate>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="c">معامل الجريان <span className="unit">C</span></label>
                <input ref={refs.c} id="c" name="c" type="number" inputMode="decimal" step="0.01" min="0.05" max="1" value={c}
                  onChange={(e) => setC(e.target.value)}
                  aria-invalid={errors.c ? 'true' : 'false'} aria-describedby={errors.c ? 'c-help c-error' : 'c-help'} />
                <p id="c-help" className="help">بين 0.05 و1.00 — سطح صلب 0.85، مسطح أخضر 0.15.</p>
                {errors.c && <p id="c-error" className="error">{errors.c}</p>}
                <div className="presets" role="group" aria-label="قيم جاهزة لمعامل الجريان">
                  <button type="button" className="preset" onClick={() => applyPreset('0.85')}>سطح صلب 0.85</button>
                  <button type="button" className="preset" onClick={() => applyPreset('0.15')}>مسطح أخضر 0.15</button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="i">شدة المطر <span className="unit">I (مم/ساعة)</span></label>
                <input ref={refs.i} id="i" name="i" type="number" inputMode="decimal" step="1" min="1" max="1000" value={i}
                  onChange={(e) => setI(e.target.value)}
                  aria-invalid={errors.i ? 'true' : 'false'} aria-describedby={errors.i ? 'i-help i-error' : 'i-help'} />
                <p id="i-help" className="help">من 1 إلى 1000 مم/ساعة حسب منحنى الشدة.</p>
                {errors.i && <p id="i-error" className="error">{errors.i}</p>}
              </div>

              <div className="field">
                <label htmlFor="a">المساحة <span className="unit">A (هكتار)</span></label>
                <input ref={refs.a} id="a" name="a" type="number" inputMode="decimal" step="0.01" min="0.01" max="10000" value={a}
                  onChange={(e) => setA(e.target.value)}
                  aria-invalid={errors.a ? 'true' : 'false'} aria-describedby={errors.a ? 'a-help a-error' : 'a-help'} />
                <p id="a-help" className="help">من 0.01 إلى 10000 هكتار.</p>
                {errors.a && <p id="a-error" className="error">{errors.a}</p>}
              </div>

              <div className="field">
                <label htmlFor="unit">وحدة عرض الناتج</label>
                <select id="unit" name="unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
                  <option value="cms">م³/ث (m³/s)</option>
                  <option value="lps">ل/ث (L/s)</option>
                </select>
                <p className="help">تغيير الوحدة يعيد عرض الناتج الأخير دون إعادة الحساب.</p>
              </div>
            </div>

            <div className="actions">
              <button type="submit" className="btn">احسب</button>
              <button type="button" className="btn secondary" onClick={onReset}>إعادة الضبط</button>
            </div>
          </form>
        </section>

        <section className="card" aria-labelledby="result-title">
          <h2 id="result-title">النتيجة</h2>
          <p className="hint">تظهر هنا ذروة التصريف وفق Q = C × I × A ÷ 360.</p>
          <div aria-live="polite" aria-atomic="true">
            {result ? (
              <div className="result-box">
                <p className="result-label">ذروة التصريف التقديرية</p>
                <p className="result-value"><span className="num">{fmt(displayValue)}</span> <span>{displayUnit}</span></p>
                <p className="result-formula">Q = {result.c} × {result.i} × {result.a} / 360 = {fmt(result.qcms, 4)} m³/s</p>
                <ul className="result-meta">
                  <li>C = <span className="num">{result.c}</span> · I = <span className="num">{result.i}</span> مم/ساعة · A = <span className="num">{result.a}</span> هكتار</li>
                  <li>باللتر/ثانية: <span className="num">{fmt(result.qcms * 1000)}</span> L/s</li>
                  <li>القيمة المعروضة: <span className="num">{fmt(displayValue)}</span> {ltrUnit}</li>
                </ul>
              </div>
            ) : (
              <div className="result-empty">لم يُحسب ناتج بعد. أدخل القيم ثم اضغط «احسب».</div>
            )}
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={onSave} disabled={!result}>احفظ الفحص في السجل</button>
          </div>
          <p className="note">النتيجة تقديرية للفحص الأولي فقط. راجع الاشتراطات المحلية والمعاملات قبل أي تصميم.</p>
        </section>
      </main>

      <section className="log" aria-labelledby="log-title">
        <div className="log-head">
          <h2 id="log-title" ref={savedHeadingRef}>سجل الفحوصات المحفوظة</h2>
          <span className="count" aria-live="polite">{saved.length ? `${saved.length} فحص محفوظ` : 'لا توجد فحوصات محفوظة'}</span>
        </div>
        {saved.length === 0 ? (
          <p className="empty">لا توجد فحوصات محفوظة بعد. احسب قيمة ثم اضغط «احفظ الفحص في السجل».</p>
        ) : (
          <div className="table-wrap" role="region" aria-label="جدول الفحوصات المحفوظة" tabIndex={0}>
            <table>
              <caption>القيم المحفوظة في هذه الجلسة (بيانات اصطناعية، دون تخزين دائم).</caption>
              <thead>
                <tr><th scope="col">#</th><th scope="col">C</th><th scope="col">I (مم/ساعة)</th><th scope="col">A (هكتار)</th><th scope="col">Q (م³/ث)</th><th scope="col">إجراء</th></tr>
              </thead>
              <tbody>
                {saved.map((row) => (
                  <tr key={row.id}>
                    <td><span className="num">{row.id}</span></td>
                    <td><span className="num">{row.c}</span></td>
                    <td><span className="num">{row.i}</span></td>
                    <td><span className="num">{row.a}</span></td>
                    <td><span className="num">{fmt(row.qcms, 4)}</span></td>
                    <td><button type="button" className="btn small danger" onClick={() => onDelete(row)} aria-label={`احذف الفحص رقم ${row.id}`}>احذف</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="foot">مثال تطويري أصلي ضمن TAFi Design Skill · بيانات اصطناعية · لا يُرسل أي شيء إلى خادم.</p>

      <div role="status" aria-live="polite" className={toast ? 'toast' : 'toast sr-only'}>
        <span>{toast}</span>
        {lastDeleted && <button type="button" className="btn small undo" onClick={onUndo}>تراجع عن الحذف</button>}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
