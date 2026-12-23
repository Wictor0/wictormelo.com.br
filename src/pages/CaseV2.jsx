// Página de case.
//
// - Barra fixa no topo: voltar, o logo pequeno e o número da obra (aparecem
//   quando o título sai da tela) e o botão "Ficha técnica", que surge junto e
//   abre a ficha num painel logo abaixo da barra.
// - Como um post (blog-5): fio de leitura na barra; título, frase e uma linha
//   de dados; a capa inteira; o texto embaixo em colunas; depois o visor de
//   imagens, as conquistas e a ficha completa numa caixa como a do Sobre.
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { startMorph } from '../morph.js';
import { useT, LangSwitch } from '../i18n.jsx';
import { obras, sobre, ui } from '../data/content.js';
import { SELVA_URL } from '../components/Selva.jsx';
import Pic from '../components/Pic.jsx';
import manifest from '../data/img-manifest.json';
import './case2.css';

const TXT = {
  ficha: { pt: 'Ficha técnica', en: 'Project details' },
  fichaShort: { pt: 'Ficha', en: 'Details' },
  close: { pt: 'Fechar', en: 'Close' },
  gallery: { pt: 'Telas', en: 'Screens' },
};

// Barra fixa no topo. A ficha técnica abre por um botão escuro, que só aparece
// depois que a ficha da abertura sai da tela, e desce como um painel logo abaixo da barra; acompanha a rolagem. Abre e fecha
// com a mesma animação (altura 0 ↔ conteúdo). Fecha com Esc, no botão ou
// clicando fora.
// proporção real da imagem, pelo manifesto
function arOf(src) {
  const m = manifest[src];
  return m ? `${m.w} / ${m.h}` : '16 / 9';
}

const EASE = [0.22, 1, 0.36, 1];
// barra de leitura (blog-5): fio vermelho embaixo da barra, acompanha a rolagem
function Progress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  return <motion.span className="c2-prog" style={{ scaleX: x }} aria-hidden="true" />;
}

function Bar({ c, t, logoHidden }) {
  const row = obras.rows.find((r) => r.slug === c.slug);
  return (
    <div className="c2-bar">
      <Progress />
      <div className="c2-bar-row mono">
        <Link className="lnk c2-back" to="/" state={{ to: 'obras' }}>{t(ui.back)}</Link>
        <span className={`c2-mini${logoHidden ? ' is-on' : ''}`} aria-hidden={!logoHidden}>
          {row?.logo && <img src={row.logo.color} alt="" style={{ height: Math.min(22, row.logo.h * 0.6) }} />}
          <span className="c2-num">{t(c.num)}</span>
        </span>
        <span className="c2-right">
          <LangSwitch />
        </span>
      </div>
    </div>
  );
}

// Visor de imagens: a atual no meio e as vizinhas aparecendo dos lados,
// para dar a entender que tem mais. Rola com o dedo, o trackpad, as setas
// ou clicando numa vizinha; a linha de baixo diz qual é e o que mostra.
function Viewer({ imgs, t }) {
  const [i, setI] = useState(0);
  const n = imgs.length;
  const track = useRef(null);
  const reduce = useReducedMotion();
  const nn = (k) => String(k + 1).padStart(2, '0');
  const to = (k) => {
    const el = track.current?.children[k];
    if (!el) return;
    const tr = track.current;
    tr.scrollTo({ left: el.offsetLeft - (tr.clientWidth - el.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  };
  const go = (d) => to(Math.min(n - 1, Math.max(0, i + d)));
  const onScroll = () => {
    const tr = track.current; if (!tr) return;
    const mid = tr.scrollLeft + tr.clientWidth / 2;
    let best = 0, dist = Infinity;
    [...tr.children].forEach((el, k) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < dist) { dist = d; best = k; } });
    setI(best);
  };
  return (
    <section className={`c2-gal${n > 1 ? '' : ' is-one'}`} aria-label={t(TXT.gallery)} aria-roledescription="carousel">
      <div
        className="c2-track" ref={track} onScroll={onScroll}
        tabIndex={n > 1 ? 0 : undefined}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } }}
      >
        {imgs.map((im, k) => (
          <div key={k} className={`c2-slide${k === i ? ' is-on' : ''}`} onClick={() => k !== i && to(k)} aria-hidden={k !== i}>
            <Pic src={im.src} sizes="(max-width: 900px) 86vw, 72vw" alt={t(im.alt)} draggable={false} loading={k > 1 ? 'lazy' : undefined} />
          </div>
        ))}
      </div>
      {n > 1 && (
        <div className="c2-gal-info mono">
          <span aria-live="polite">{nn(i)} / {String(n).padStart(2, '0')}</span>
          <span className="c2-gal-alt">{t(imgs[i].alt)}</span>
          <span className="c2-arrows">
            <button type="button" onClick={() => go(-1)} disabled={i <= 0} aria-label="Anterior">←</button>
            <button type="button" onClick={() => go(1)} disabled={i >= n - 1} aria-label="Próxima">→</button>
          </span>
        </div>
      )}
    </section>
  );
}

function Rows({ b, t }) {
  return (
    <div className="c2-rows">
      <p className="label">{t(b.label)}</p>
      {(b.rows || []).map((r, k) => (
        <div key={k} className="row"><span className="mono">{t(r[0])}</span><p>{t(r[1])}</p></div>
      ))}
      {(b.items || []).map((x, k) => (
        <div key={k} className="row"><span className="mono">{String(k + 1).padStart(2, '0')}</span><p className="c2-li" dangerouslySetInnerHTML={{ __html: t(x) }} /></div>
      ))}
    </div>
  );
}

function Next({ slug, t }) {
  const nx = obras.rows.find((r) => r.slug === slug);
  return (
    <div className="c-next c2-next">
      <Link className="next-link" to={`/obras/${slug}`} style={{ '--c': nx?.c }} onClick={(e) => startMorph(e, [
        { key: 'logo', el: e.currentTarget.querySelector('.next-logo'), src: nx?.logo?.color },
      ])}>
        <span className="mono next-label">{t(ui.next)}</span>
        <span className="next-mark">
          {nx?.logo
            ? <img className="next-logo" src={nx.logo.color} alt={nx.name} style={{ height: Math.round(nx.logo.h * 1.9) }} />
            : <span className="c-nextname">{nx ? nx.name : slug}</span>}
          <span className="next-arrow" aria-hidden="true">→</span>
        </span>
      </Link>
    </div>
  );
}

export default function CaseV2({ c }) {
  const t = useT();
  const logo = useRef(null);
  const [logoHidden, setLogoHidden] = useState(false);

  // logo pequeno e botão da ficha só aparecem quando a ficha da abertura sai da tela
  useEffect(() => {
    const el = logo.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLogoHidden(!e.isIntersecting), { rootMargin: '-56px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const idx = obras.rows.findIndex((r) => r.slug === c.slug);
  const row = obras.rows[idx];
  const cover = c.blocks.find((b) => b.t === 'cover');
  const texts = c.blocks.filter((b) => b.t === 'text');
  const imgs = c.blocks.filter((b) => b.t === 'images').flatMap((b) => b.imgs);
  const rest = c.blocks.filter((b) => b.t === 'list' || b.t === 'bullets');
  const notes = c.blocks.filter((b) => b.t === 'note');
  const next = c.blocks.find((b) => b.t === 'next');
  const facts = c.ficha.filter((r) => r.k);
  const links = c.ficha.filter((r) => !r.k);
  const cols = texts.length === 4 ? 2 : Math.min(3, texts.length);


  return (
    <div className="case c2 c2-post">
      <Bar c={c} t={t} logoHidden={logoHidden} />
      <div className="wrap">
        <header className="c2-head" ref={logo}>
          <p className="label">{t(c.label)}</p>
          <h1 style={{ margin: 0 }}>
            {c.title.type === 'logo'
              ? <img className="c-logo" data-morph="logo" src={c.title.src} alt={c.title.alt} style={{ display: 'block', height: c.title.h, width: 'auto' }} />
              : <span className="c-h1">{c.title.text}</span>}
          </h1>
          <p className="fell c-tag">{t(c.tag)}</p>
          {c.nameNote && <p className="name-note">{t(c.nameNote)}</p>}
          <p className="mono c2-meta">
            {row && <span>{t(row.period)}</span>}
            {links.map((r, i) => <span key={i} className="c2-meta-l" dangerouslySetInnerHTML={{ __html: t(r.v) }} />)}
            {row?.selva && (
              <span className="c2-meta-l c2-selva">{t(ui.madeAt)} <a className="lnk" href={SELVA_URL} target="_blank" rel="noopener">SELVA Agency ↗</a></span>
            )}
          </p>
        </header>
      </div>

      {cover && (
        <div className="c2-hero" data-morph="cover" style={{ background: cover.bg, aspectRatio: manifest[cover.src] ? arOf(cover.src) : (cover.ar || '16 / 9') }}>
          <Pic className="ph" src={cover.src} sizes="100vw" alt={t(cover.alt)} />
        </div>
      )}

      <div className="wrap">
        <dl id="ficha" className="c2-fi">
          {facts.map((r, i) => (
            <div key={i}>
              <dt className="mono">{t(r.k)}</dt>
              <dd dangerouslySetInnerHTML={{ __html: t(r.v) }} />
            </div>
          ))}
        </dl>
        {texts.length > 0 && (
          <div className="c2-cols" style={{ '--n': cols }}>
            {texts.map((b, k) => (
              <div key={k}>
                <p className="label">{t(b.label)}</p>
                <p className="c2-p" dangerouslySetInnerHTML={{ __html: t(b.html) }} />
              </div>
            ))}
          </div>
        )}
        {imgs.length > 0 && <Viewer imgs={imgs} t={t} />}
        {rest.map((b, k) => <Rows key={k} b={b} t={t} />)}
        {notes.map((b, k) => <p key={k} className="mono c2-note" dangerouslySetInnerHTML={{ __html: t(b.html) }} />)}
        {next && <Next slug={next.slug} t={t} />}
      </div>
    </div>
  );
}
