import { useRef, useState } from 'react';
import { sb } from '@/lib/data';
import Sci from './Sci';

const KEYS = ['α','β','γ','λ','ν','μ','π','ρ','σ','ω','θ','Δ','Ω','ħ','→','⇌','±','×','÷','≈','≠','≤','≥','∝','∞','√','∫','∑','°','Å','^{}','_{}'];
const LABELS = ['نص السؤال','الخيار 1','الخيار 2','الخيار 3','الخيار 4','السنة (اختياري)','الشرح (اختياري)'];
const empty = () => Array(7).fill('');

export default function Admin({ subject, chapter, onAdded }) {
  const [f, setF] = useState(empty);
  const [right, setRight] = useState(0);
  const [msg, setMsg] = useState('');
  const [bulk, setBulk] = useState('');
  const active = useRef({ i: 0, el: null });
  function insert(k) {
    const { i, el } = active.current;
    if (!el) return;
    const a = el.selectionStart, s = k.replace('{}', '{' + el.value.slice(a, el.selectionEnd) + '}');
    el.setRangeText(s, a, el.selectionEnd, 'end');
    if (s.endsWith('{}')) el.setSelectionRange(a + 2, a + 2);
    if (i === 7) setBulk(el.value); else setF(x => x.map((v, j) => j === i ? el.value : v));
    el.focus();
  }
  async function add(rows) {
    const { error } = await sb.from('questions').insert(rows.map(r => ({ subject, chapter, ...r })));
    if (error) return setMsg(error.message);
    setMsg('تمت إضافة الأسئلة.'); setF(empty()); setBulk(''); onAdded();
  }
  const row = (c, correct) => ({ body: c[0], options: c.slice(1, 5), correct, year: c[5] || null, explanation: c[6] || null });
  function one() {
    if (f.slice(0, 5).some(v => !v.trim())) return setMsg('يُرجى إدخال السؤال والخيارات الأربعة.');
    add([row(f, right)]);
  }
  function parse(text) {
    const rows = [], errors = [];
    text.split(/\n\s*\n/).filter(x => x.trim()).forEach((block, k) => {
      const q = { body: '', options: [], correct: -1, year: null, explanation: null };
      let plus = 0, unknown = false;
      for (const line of block.split('\n').map(l => l.trim()).filter(Boolean)) {
        if (line.startsWith('س:')) q.body = line.slice(2).trim();
        else if (line.startsWith('دورة:')) q.year = line.slice(5).trim() || null;
        else if (line.startsWith('شرح:')) q.explanation = line.slice(4).trim() || null;
        else if (/^[+-]/.test(line)) {
          if (line[0] === '+') { plus++; q.correct = q.options.length; }
          q.options.push(line.slice(1).trim());
        } else unknown = true;
      }
      if (unknown || !q.body || q.options.length !== 4 || q.options.some(o => !o) || plus !== 1) errors.push(k + 1);
      rows.push(q);
    });
    return { rows, errors };
  }
  const parsed = parse(bulk);
  return <div className="box">
    <div className="keys" dir="ltr">{KEYS.map(k => <button key={k} onMouseDown={e => e.preventDefault()} onClick={() => insert(k)}>{k === '^{}' ? 'x²' : k === '_{}' ? 'x₂' : k}</button>)}</div>
    {LABELS.map((l, i) => <textarea key={i} rows={1} dir="auto" placeholder={l} value={f[i]}
      onFocus={e => active.current = { i, el: e.target }}
      onChange={e => setF(f.map((v, j) => j === i ? e.target.value : v))} />)}
    <p>الجواب الصحيح: {[0,1,2,3].map(i => <button key={i} className={right === i ? 'on' : ''} onClick={() => setRight(i)}>{i + 1}</button>)}</p>
    <div className="box"><p><Sci t={f[0] || 'المعاينة'} /></p>{f.slice(1, 5).map((o, i) => <p key={i} className={right === i ? 'ok' : ''}>{i + 1}. <Sci t={o} /></p>)}<small><Sci t={f[6]} /></small></div>
    <button className="on" onClick={one}>إضافة السؤال</button>
    <details><summary>إضافة عدة أسئلة دفعة واحدة</summary>
      <pre dir="rtl">{'س: ما صيغة الماء؟\n- CO_2\n+ H_2O\n- O_2\n- H_2\nدورة: 2024\nشرح: ذرتا هيدروجين وذرة أكسجين'}</pre>
      <textarea rows={10} dir="auto" value={bulk} onFocus={e => active.current = { i: 7, el: e.target }} onChange={e => setBulk(e.target.value)} placeholder="اترك سطراً فارغاً بين كل سؤال وآخر" />
      {parsed.rows.length > 0 && <p className={parsed.errors.length ? 'no' : 'ok'}>{parsed.errors.length ? `يوجد خطأ في الأسئلة ذات الأرقام: ${parsed.errors.join('، ')}` : `جاهز: ${parsed.rows.length} سؤال`}</p>}
      <button className="on" disabled={!parsed.rows.length || parsed.errors.length > 0} onClick={() => add(parsed.rows)}>إضافة الكل</button></details>
    <p>{msg}</p>
  </div>;
}
