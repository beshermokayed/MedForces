import { createClient } from '@supabase/supabase-js';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const sb = url ? createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) : null;

const make = (ids, names) => ids.map((n, i) => ({ n, name: names[i] || '' }));
const range = n => Array.from({ length: n }, (_, i) => i + 1);
export const SUBJECTS = {
  phy: { name: 'الفيزياء', ch: make([1,2,3,4,5,6,7,8,9,12,13,14,15,17,19,22], ['مبادئ الفيزياء الحديثة','بنية الذرّة','علم الضوء','الأشعة فوق البنفسجية','الأشعة السينية','الإشعاع الحراري','أمواج التيراهرتز','الأمواج المكروية','الليزر','بنية النواة','الطب النووي','ميكانيك الموائع','الحركة الاهتزازية والموجية','التصوير بالصدى (الإيكو)','تفتيت الحصى بالطلقات الصوتية','التصوير بالرنين المغناطيسي']) },
  bio: { name: 'البيولوجيا', ch: make(range(12), ['مدخل إلى البيولوجيا الخلوية','التركيب الكيميائي الحيوي للخلية','بنية ووظائف العضيات الخلوية','بنية ووظيفة النواة','الغشاء الخلوي','الهيكل الخلوي','الاتصاق الخلوي','طاقة الخلية','الانقسام الخلوي والدورة الخلوية','الانقسام المنصف ووراثة الصبغيات','التأشير الخلوي','التمايز والخلايا الجذعية والاستموات']) },
  chem: { name: 'الكيمياء', ch: make(range(25), []) },
};
export const title = c => `الفصل ${c.n}${c.name ? ': ' + c.name : ''}`;
export const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
