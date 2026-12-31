import { useState } from 'react';
import { sb } from '@/lib/data';
import Sci from './Sci';

export default function Question({ q, prev, admin, onAnswer }) {
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const [gone, setGone] = useState(false);
  const [sure, setSure] = useState(false);
  async function pick(i) {
    const { data, error } = await sb.rpc('check_answer', { qid: q.id, pick: i });
    if (error) return setMsg('تعذّر حفظ الإجابة، يُرجى المحاولة مرة أخرى.');
    setRes({ ...data, pick: i }); onAnswer(q.id, data.ok);
  }
  async function remove() {
    if (!sure) return setSure(true);
    const { error } = await sb.from('questions').delete().eq('id', q.id);
    error ? setMsg(error.message) : setGone(true);
  }
  if (gone) return null;
  return <div className="box">
    <p><Sci t={q.body} /></p>
    {q.year && <small>دورة {q.year}</small>}
    {q.options.map((o, i) => <button key={i} disabled={!!res} onClick={() => pick(i)}
      className={'row ' + (res && i === res.correct ? 'ok' : res && i === res.pick ? 'no' : '')}><Sci t={o} /></button>)}
    <small>{res ? <>{res.ok ? 'إجابة صحيحة. ' : 'إجابة خاطئة. '}<Sci t={res.explanation || ''} /></>
      : prev === undefined ? '' : prev ? 'أجبت عنه إجابة صحيحة سابقاً' : 'أجبت عنه إجابة خاطئة سابقاً'}</small>
    <p>{msg}</p>
    {admin && <button className="no" onClick={remove}>{sure ? 'تأكيد الحذف' : 'حذف'}</button>}
  </div>;
}
