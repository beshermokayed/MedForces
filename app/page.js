'use client';
import { useEffect, useRef, useState } from 'react';
import { sb, SUBJECTS, title, load, save } from '@/lib/data';
import Question from '@/components/Question';
import Admin from '@/components/Admin';
import { Board, Progress } from '@/components/Panels';

const day = d => new Date(Date.now() - d * 864e5).toDateString();

export default function Page() {
  const [sub, setSub] = useState('phy');
  const [view, setView] = useState('study');
  const [chap, setChap] = useState(null);
  const [all, setAll] = useState([]);
  const [done, setDone] = useState({});
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [streak, setStreak] = useState({ d: '', n: 0 });
  const [mail, setMail] = useState('');
  const [pass, setPass] = useState('');
  const [msg, setMsg] = useState('');
  const uid = useRef();

  async function fetchAll() {
    if (!sb) return setMsg('حط مفاتيح Supabase بملف ‎.env.local');
    let out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('questions').select('id,subject,chapter,body,options,year').order('id').range(from, from + 999);
      if (error) return setMsg('تعذّر تحميل الأسئلة، حدّث الصفحة.');
      out = out.concat(data);
      if (data.length < 1000) break;
    }
    setAll(out);
  }
  async function session(u) {
    setUser(u); setAdmin(false);
    if (!u) return setDone(load('guest', {}));
    const [a, h] = await Promise.all([sb.rpc('is_admin'), sb.from('attempts').select('question_id,is_correct').order('id', { ascending: false }).limit(1000)]);
    const d = {};
    (h.data || []).forEach(r => { if (!(r.question_id in d)) d[r.question_id] = r.is_correct; });
    setAdmin(!!a.data); setDone(d);
  }
  useEffect(() => {
    fetchAll(); setDone(load('guest', {})); setStreak(load('streak', { d: '', n: 0 }));
    const s = sb?.auth.onAuthStateChange((_, x) => {
      const u = x?.user || null;
      if (uid.current !== u?.id) { uid.current = u?.id; setTimeout(() => session(u)); }
    });
    return () => { s?.data.subscription.unsubscribe(); };
  }, []);

  function answer(id, ok) {
    setDone(d => ({ ...d, [id]: ok }));
    if (!user) save('guest', { ...load('guest', {}), [id]: ok });
    if (streak.d !== day(0)) {
      const s = { d: day(0), n: streak.d === day(1) ? streak.n + 1 : 1 };
      setStreak(s); save('streak', s);
    }
  }
  async function auth(method) {
    if (!sb) return;
    const { data, error } = await sb.auth[method]({ email: mail, password: pass });
    if (error) return setMsg(error.message);
    setMsg(data.session ? '' : 'افتح إيميلك وأكّد الحساب.');
    if (data.session) setView('study');
  }
  const tab = (v, label) => <button className={view === v ? 'on' : ''} onClick={() => { setView(v); setChap(null); }}>{label}</button>;
  const list = qs => qs.map(q => <Question key={q.id} q={q} prev={done[q.id]} admin={admin} onAnswer={answer} />);
  const inSub = all.filter(q => q.subject === sub);
  const shownStreak = [day(0), day(1)].includes(streak.d) ? streak.n : 0;

  return <main>
    <h1>MedForces {shownStreak > 0 && <small>🔥 {shownStreak} يوم</small>}</h1>
    <button onClick={() => user ? sb.auth.signOut() : setView('login')}>{user ? 'تسجيل الخروج' : 'تسجيل الدخول (اختياري)'}</button>
    <p>{msg}</p>
    <nav>{Object.entries(SUBJECTS).map(([k, s]) => <button key={k} className={sub === k ? 'on' : ''} onClick={() => { setSub(k); setChap(null); }}>{s.name}</button>)}</nav>
    <nav>{tab('study', 'الفصول')}{tab('wrong', 'أخطائي')}{tab('progress', 'تقدّمي')}{tab('board', 'المنافسة')}</nav>
    {view === 'login' && !user && <div className="box">
      <input type="email" placeholder="الإيميل" value={mail} onChange={e => setMail(e.target.value)} />
      <input type="password" placeholder="كلمة السر" value={pass} onChange={e => setPass(e.target.value)} />
      <button className="on" onClick={() => auth('signInWithPassword')}>دخول</button> <button onClick={() => auth('signUp')}>حساب جديد</button></div>}
    {view === 'study' && !chap && SUBJECTS[sub].ch.map(c => <button key={c.n} className="row" onClick={() => setChap(c)}>{title(c)} <small>({inSub.filter(q => q.chapter === c.n).length})</small></button>)}
    {view === 'study' && chap && <>
      <button onClick={() => setChap(null)}>رجوع</button><h2>{title(chap)}</h2>
      {admin && <Admin key={sub + chap.n} subject={sub} chapter={chap.n} onAdded={fetchAll} />}
      {list(inSub.filter(q => q.chapter === chap.n))}
    </>}
    {view === 'wrong' && list(inSub.filter(q => done[q.id] === false))}
    {view === 'progress' && <Progress key={sub} subject={sub} all={all} done={done} />}
    {view === 'board' && <Board user={user} />}
  </main>;
}
