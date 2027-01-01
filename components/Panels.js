import { useEffect, useState } from 'react';
import { sb, SUBJECTS, title, load, save } from '@/lib/data';

export function Board({ user }) {
  const [rows, setRows] = useState([]);
  const [weekly, setWeekly] = useState(true);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState('');
  useEffect(() => { setSaved(''); if (user) sb.from('profiles').select('nickname').eq('user_id', user.id).maybeSingle().then(r => setSaved(r.data?.nickname || '')); }, [user]);
  const get = () => sb?.rpc('leaderboard', { weekly }).then(r => setRows(r.data || []));
  useEffect(() => { get(); }, [weekly]);
  async function join() {
    const { error } = await sb.from('profiles').upsert({ user_id: user.id, nickname: name.trim() });
    setMsg(error ? 'الاسم مستخدم، أو طوله ليس بين 2 و20 حرفاً.' : ''); if (!error) setSaved(name.trim()); get();
  }
  return <>
    <nav><button className={weekly ? 'on' : ''} onClick={() => setWeekly(true)}>هذا الأسبوع</button><button className={weekly ? '' : 'on'} onClick={() => setWeekly(false)}>الكل</button></nav>
    {user ? saved ? <p>اسمك: <bdi>{saved}</bdi> <button onClick={() => { setName(saved); setSaved(''); }}>تغيير</button></p> : <><input placeholder="الاسم المستعار في الترتيب" value={name} onChange={e => setName(e.target.value)} /><button onClick={join}>حفظ الاسم</button> {msg}</> : <p>سجّل الدخول للظهور في الترتيب.</p>}
    {rows.map((r, i) => <div key={r.name} className={'box ' + (r.me ? 'ok' : '')}><span className="rank">{i + 1}</span> <bdi>{r.name}</bdi> — {r.points} نقطة</div>)}
  </>;
}

// أوزان الفصول متساوية. الفصل بلا حلول = تخمين (25%) أو 50% إذا مخلص
export function Progress({ subject, all, done }) {
  const [finished, setFinished] = useState(() => load('fin', {}));
  const [date, setDate] = useState(() => load('date', ''));
  function estimate(key) {
    let n = 0; const weak = [];
    const scores = SUBJECTS[key].ch.map(ch => {
      const s = all.filter(q => q.subject === key && q.chapter === ch.n && q.id in done);
      const right = s.filter(q => done[q.id]).length;
      n += s.length;
      if (s.length >= 3 && right / s.length < 0.6) weak.push(ch);
      if (!s.length) return finished[key + ch.n] ? 0.5 : 0.25;
      return (right + 1) / (s.length + 4);
    });
    const est = 100 * scores.reduce((x, y) => x + y, 0) / scores.length;
    const margin = Math.max(5, 20 - n / 10);
    return { n, weak, low: Math.round(Math.max(0, est - margin)), high: Math.round(Math.min(100, est + margin)) };
  }
  const { weak } = estimate(subject);
  const total = SUBJECTS[subject].ch.length;
  const left = SUBJECTS[subject].ch.filter(c => !finished[subject + c.n]);
  const days = date ? Math.ceil((new Date(date) - Date.now()) / 864e5) : 0;
  function toggle(k) { const f = { ...finished, [k]: !finished[k] }; setFinished(f); save('fin', f); }
  return <>
    <div className="box"><h3>الدرجة المتوقعة لكل مادة</h3>
      {Object.entries(SUBJECTS).map(([k, s]) => { const e = estimate(k); return <p key={k}>{s.name}: {e.n < 20 ? `أجب عن ${20 - e.n} من الأسئلة الإضافية لإظهار التوقع` : `بين ${e.low} و${e.high} من 100`}</p>; })}</div>
    <div className="box"><h3>الخطة الدراسية</h3>
      <progress max={total} value={total - left.length} />
      <input type="date" value={date} onChange={e => { setDate(e.target.value); save('date', e.target.value); }} />
      {days > 0 && left.length > 0 && <p>الأيام المتبقية: {days}. المطلوب إنجاز {Math.ceil(left.length / days)} من الفصول يومياً، ابتداءً من {title(left[0])}.</p>}
      {weak.length > 0 && <p className="no">راجع: {weak.map(title).join('، ')}</p>}
      {SUBJECTS[subject].ch.map(c => <label key={c.n} style={{ display: 'block' }}><input type="checkbox" checked={!!finished[subject + c.n]} onChange={() => toggle(subject + c.n)} /> {title(c)}</label>)}
    </div>
  </>;
}
