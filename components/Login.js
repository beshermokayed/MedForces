import { useState } from 'react';
import { sb } from '@/lib/data';

export default function Login({ onClose }) {
  const [up, setUp] = useState(false);
  const [mail, setMail] = useState('');
  const [pass, setPass] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!sb) return setMsg('الموقع مو مربوط بقاعدة البيانات: ضيف متغيرات Supabase وأعد النشر.');
    if (!mail || pass.length < 6) return setMsg('اكتب الإيميل وكلمة سر من 6 أحرف على الأقل.');
    setBusy(true); setMsg('');
    try {
      const { data, error } = await sb.auth[up ? 'signUp' : 'signInWithPassword']({ email: mail.trim(), password: pass });
      if (error) setMsg(error.message);
      else if (data.session) onClose();
      else setMsg('بعتنالك رسالة، افتح إيميلك وأكّد الحساب.');
    } catch { setMsg('تعذّر الاتصال، جرّب مرة تانية.'); }
    setBusy(false);
  }
  return <div className="shade" onClick={onClose}>
    <form className="box" noValidate onSubmit={submit} onClick={e => e.stopPropagation()}>
      <h2>{up ? 'حساب جديد' : 'تسجيل الدخول'}</h2>
      <input type="email" dir="ltr" placeholder="email@example.com" value={mail} onChange={e => setMail(e.target.value)} />
      <input type="password" dir="ltr" placeholder="••••••" value={pass} onChange={e => setPass(e.target.value)} />
      <button className="on row" disabled={busy}>{busy ? 'لحظة…' : up ? 'إنشاء الحساب' : 'دخول'}</button>
      {msg && <p className="no">{msg}</p>}
      <button type="button" className="row" onClick={() => { setUp(!up); setMsg(''); }}>{up ? 'عندي حساب' : 'ما عندي حساب'}</button>
      <button type="button" className="row" onClick={onClose}>إغلاق</button>
    </form>
  </div>;
}
