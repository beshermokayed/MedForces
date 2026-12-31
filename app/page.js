'use client';
import { useEffect, useRef, useState } from 'react';
import { sb, SUBJECTS, title, load, save } from '@/lib/data';
import Question from '@/components/Question';
import Admin from '@/components/Admin';
import Login from '@/components/Login';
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
  const [msg, setMsg] = useState('');
  const uid = useRef();

  async function fetchAll() {
    if (!sb) return setMsg('لم تُضبط مفاتيح Supabase.');
    let out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('questions').select('id,subject,chapter,body,options,year').order('id').range(from, from + 999);
      if (error) return setMsg('تعذّر تحميل الأسئلة، يُرجى تحديث الصفحة.');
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
  const tab = (v, label) => <button className={view === v ? 'on' : ''} onClick={() => { setView(v); setChap(null); }}>{label}</button>;
  const list = qs => qs.map(q => <Question key={q.id} q={q} prev={done[q.id]} admin={admin} onAnswer={answer} />);
  const inSub = all.filter(q => q.subject === sub);
  const wrong = inSub.filter(q => done[q.id] === false);
  const shownStreak = [day(0), day(1)].includes(streak.d) ? streak.n : 0;

  return <main>
    <header>
      <h1>MedForces</h1>
      <div>{shownStreak > 0 && <small>🔥 {shownStreak} يوم </small>}
        <button type="button" onClick={() => user ? sb.auth.signOut() : setView('login')}>{user ? 'خروج' : 'تسجيل الدخول'}</button></div>
    </header>
    <svg className="pulse" viewBox="0 0 400 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18H150l10-8 10 8h10l8 16 12-32 10 24 8-8h182" /></svg>
    {msg && <p className="no">{msg}</p>}
    <nav className="tabs">{tab('study', 'الفصول')}{(wrong.length > 0 || view === 'wrong') && tab('wrong', `أخطائي (${wrong.length})`)}{tab('progress', 'تقدّمي')}{tab('board', 'المنافسة')}</nav>
    {view !== 'board' && !chap && <nav>{Object.entries(SUBJECTS).map(([k, s]) => <button key={k} className={sub === k ? 'on' : ''} onClick={() => setSub(k)}>{s.name}</button>)}</nav>}
    {view === 'login' && !user && <Login onClose={() => setView('study')} />}
    {(view === 'study' || view === 'login') && !chap && <div className="grid">{SUBJECTS[sub].ch.map(c => {
      const qs = inSub.filter(q => q.chapter === c.n), solved = qs.filter(q => q.id in done).length;
      return <button key={c.n} className="chapter" onClick={() => setChap(c)}>
        <b>{c.n}</b><span>{c.name || `الفصل ${c.n}`}</span>
        {qs.length ? <><progress max={qs.length} value={solved} /><small>أنجزت {solved} من {qs.length}</small></> : <small>لا توجد أسئلة بعد</small>}
      </button>;
    })}</div>}
    {view === 'study' && chap && <>
      <button onClick={() => setChap(null)}>رجوع للفصول</button><h2>{title(chap)}</h2>
      {admin && <details><summary>إضافة أسئلة</summary><Admin key={sub + chap.n} subject={sub} chapter={chap.n} onAdded={fetchAll} /></details>}
      {list(inSub.filter(q => q.chapter === chap.n))}
      {!inSub.some(q => q.chapter === chap.n) && <p>لا توجد أسئلة في هذا الفصل بعد.</p>}
    </>}
    {view === 'wrong' && (wrong.length ? list(wrong) : <p>صحّحت جميع أخطائك في هذه المادة 👏</p>)}
    {view === 'progress' && <Progress key={sub} subject={sub} all={all} done={done} />}
    {view === 'board' && <Board user={user} />}
    <footer>MokayedWorkspace</footer>
  </main>;
}
