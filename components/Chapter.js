import { useState } from 'react';
import Question from './Question';

export default function Chapter({ qs, done, admin, onAnswer }) {
  const [tab, setTab] = useState('new');
  // لقطة عند فتح القسم، حتى لا يختفي السؤال وشرحه فور الإجابة
  const [seen, setSeen] = useState(done);
  const open = t => { setTab(t); setSeen({ ...done }); };
  const fresh = qs.filter(q => !(q.id in seen));
  const solved = qs.filter(q => q.id in seen).sort((a, b) => seen[a.id] - seen[b.id]);
  const shown = tab === 'new' ? fresh : solved;
  const wrong = solved.filter(q => !seen[q.id]).length;

  if (!qs.length) return <p>لا توجد أسئلة في هذا الفصل بعد.</p>;
  return <>
    <nav className="tabs">
      <button className={tab === 'new' ? 'on' : ''} onClick={() => open('new')}>غير المحلولة ({fresh.length})</button>
      <button className={tab === 'solved' ? 'on' : ''} onClick={() => open('solved')}>المحلولة ({solved.length})</button>
    </nav>
    {tab === 'solved' && solved.length > 0 && <p>الصحيحة: {solved.length - wrong}، الخاطئة: {wrong}</p>}
    {shown.map(q => <Question key={tab + q.id} q={q} prev={done[q.id]} admin={admin} onAnswer={onAnswer} />)}
    {!shown.length && <p>{tab === 'new' ? 'أنجزت جميع أسئلة هذا الفصل 👏' : 'لم تحلّ أي سؤال بعد.'}</p>}
  </>;
}
