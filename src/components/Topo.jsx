import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// O mapa topográfico de Pernambuco fica em public/topo-defs.svg e é baixado uma vez só.
let topoPromise;
export function loadTopo() {
  if (!topoPromise) topoPromise = fetch('/topo-defs.svg').then((r) => r.text()).catch(() => '');
  return topoPromise;
}

// Desenha as definições (#pe-topo) uma vez; os recortes usam <use href="#pe-topo">.
export function TopoDefs() {
  const [svg, setSvg] = useState('');
  useEffect(() => { loadTopo().then(setSvg); }, []);
  return <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function TopoCrop({ viewBox, label, slice = true, style, className }) {
  return (
    <svg
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      viewBox={viewBox}
      preserveAspectRatio={slice ? 'xMidYMid slice' : undefined}
      style={{ display: 'block', width: '100%', height: slice ? '100%' : 'auto', ...style }}
    >
      <use href="#pe-topo" />
    </svg>
  );
}

// O mesmo mapa, mas com cada curva como um traço separado, para poder ser
// desenhado (como na abertura do site). A animação fica no CSS, presa à rolagem;
// o traço só aparece desenhando onde o navegador suporta e sem "reduzir movimento".
// Só entram as curvas que passam pelo recorte, então uma faixa desenha poucas
// dezenas de traços, não o estado inteiro.
let parsed = null;
function parseTraces(text) {
  if (parsed || !text) return parsed;
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const paths = [...doc.querySelectorAll('path')].map((p) => p.getAttribute('d'));
  if (paths.length < 3) return null;
  const lines = (paths[1].match(/M[^M]+/g) || []).map((d) => {
    const n = d.match(/-?[\d.]+/g).map(Number);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i + 1 < n.length; i += 2) {
      if (n[i] < x0) x0 = n[i]; if (n[i] > x1) x1 = n[i];
      if (n[i + 1] < y0) y0 = n[i + 1]; if (n[i + 1] > y1) y1 = n[i + 1];
    }
    return { d, box: [x0, y0, x1, y1] };
  });
  parsed = { lines, border: paths[2] };
  return parsed;
}

export function TopoTrace({ viewBox, label, slice = true, className = '', style }) {
  const [topo, setTopo] = useState(parsed);
  const [scale, setScale] = useState(1);
  const ref = useRef(null);
  const [vx, vy, vw, vh] = viewBox.split(/\s+/).map(Number);

  useEffect(() => { if (!topo) loadTopo().then((t) => setTopo(parseTraces(t))); }, [topo]);

  // espessura em pixels, como o SVG original (que usava non-scaling-stroke)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width / vw, sy = r.height / vh;
      setScale(slice ? Math.max(sx, sy) : Math.min(sx, sy));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vw, vh, slice]);

  const m = 4;
  const lines = topo ? topo.lines.filter(({ box: [a, b, c, d] }) => c >= vx - m && a <= vx + vw + m && d >= vy - m && b <= vy + vh + m) : [];
  return (
    <svg
      ref={ref}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`trace ${className}`}
      viewBox={viewBox}
      preserveAspectRatio={slice ? 'xMidYMid slice' : undefined}
      style={{ display: 'block', width: '100%', height: slice ? '100%' : 'auto', ...style }}
    >
      {topo ? (
        <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
          <g clipPath="url(#pe-clip)" opacity=".75" strokeWidth={1 / scale}>
            {lines.map((l, i) => <path key={i} d={l.d} pathLength="1" />)}
          </g>
          <path d={topo.border} pathLength="1" strokeWidth={1.6 / scale} />
        </g>
      ) : (
        <use href="#pe-topo" />
      )}
    </svg>
  );
}

export const STAR = '50,4 61,38 97,38 68,59 79,93 50,72 21,93 32,59 3,38 39,38';

export function Star({ size = 18, fill = 'currentColor' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" style={{ width: size, height: size }}>
      <polygon points={STAR} fill={fill} />
    </svg>
  );
}

// Faixa entre seções: recorte do mapa + coordenadas + número da seção
export function Strip({ viewBox, coords, n, mapColor }) {
  return (
    <div className="wrap" style={{ marginBottom: 56 }}>
      <div className="rv mstack strip">
        <div style={{ color: mapColor, overflow: 'hidden' }}><TopoTrace viewBox={viewBox} /></div>
        <div className="mono strip-info">
          <span style={{ padding: '10px 14px', borderBottom: '1.5px solid currentColor', lineHeight: 1.5 }}>{coords[0]}<br />{coords[1]}</span>
          <span style={{ padding: '10px 14px', display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end' }}><span style={{ color: '#B4271D' }}>{n}</span></span>
        </div>
      </div>
    </div>
  );
}
