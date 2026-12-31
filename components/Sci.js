// H_2O و x^2 و 10^{-3}
export default function Sci({ t = '' }) {
  return <bdi>{t.split(/([_^](?:\{[^}]*\}|.))/).map((p, i) => {
    if (!/^[_^]./.test(p)) return p;
    const Tag = p[0] === '^' ? 'sup' : 'sub';
    return <Tag key={i}>{p.slice(1).replace(/[{}]/g, '')}</Tag>;
  })}</bdi>;
}
