// Página de case, versão 2 (em teste no Recria).
//
// - Barra fixa no topo: voltar, o logo pequeno (aparece quando o grande sai da
//   tela) e o número da obra.
// - Ficha: cartão fixo no canto inferior esquerdo que se abre com animação.
// - A capa cresce de cartão com margem até ocupar a largura toda. A imagem fica
//   sempre inteira: muda o tamanho, nunca o recorte.
// - Todas as imagens do case viram uma galeria. No computador ela fica presa na
//   tela e a rolagem para baixo faz as imagens passarem para o lado. No celular,
//   ou com "reduzir movimento", é um carrossel de arrastar com o dedo.
import { Link } from 'react-router-dom';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { startMorph } from '../morph.js';
import { useT, LangSwitch } from '../i18n.jsx';
import { obras, ui } from '../data/content.js';
import Pic from '../components/Pic.jsx';
import './case2.css';

const TXT = {
  ficha: { pt: 'Ficha', en: 'Details' },
  close: { pt: 'Fechar', en: 'Close' },
  gallery: { pt: 'Telas', en: 'Screens' },
};

function Bar({ c, t, logoHidden }) {
  const row = obras.rows.find((r) => r.slug === c.slug);
  const first = c.ficha.find((r) => r.k);
  return (
    <div className="c2-bar">
      <div className="c2-bar-row mono">
        <Link className="lnk c2-back" to="/" state={{ to: 'obras' }}>{t(ui.back)}</Link>
        <span className={`c2-mini${logoHidden ? ' is-on' : ''}`} aria-hidden={!logoHidden}>
          {row?.logo && <img src={row.logo.color} alt="" style={{ height: Math.min(22, row.logo.h * 0.6) }} />}
          <span className="c2-num">{t(c.num)}</span>
        </span>
        {first && <span className="c2-peek" dangerouslySetInnerHTML={{ __html: t(first.v) }} />}
        <span className="c2-right">
          <LangSwitch />
        </span>
      </div>
    </div>
  );
}

// Ficha: cartão fixo no canto inferior esquerdo. Fechado, mostra o nome dos
// itens; aberto, cresce (mola) até mostrar tudo, e encolhe do mesmo jeito ao
// fechar. Largura e altura são medidas e animadas em px nos dois sentidos.
// Fecha com Esc, com o botão ou clicando fora.
const SPRING = { type: 'spring', stiffness: 320, damping: 34, mass: 0.9 };
const OPEN_W = 420;
function Ficha({ c, t }) {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(null); // { closedW, openW, headH, bodyH, maxH }
  const box = useRef(null);
  const btn = useRef(null);
  const inner = useRef(null);
  const ghost = useRef(null); // cópia invisível do texto fechado, só para medir
  const body = useRef(null);
  const reduce = useReducedMotion();

  const measure = useCallback(() => {
    if (!ghost.current || !body.current || !btn.current) return;
    const vw = window.innerWidth;
    const gap = vw <= 900 ? 12 : 24;
    const maxW = vw - gap * 2;
    const openW = Math.min(OPEN_W, maxW);
    // largura fechada: texto + respiros + ícone, sem passar da tela
    const closedW = Math.min(maxW, Math.ceil(ghost.current.offsetWidth) + 18 + 58 + 2);
    const headH = btn.current.offsetHeight;
    const bodyH = body.current.scrollHeight;
    const maxH = Math.round(window.innerHeight * (vw <= 900 ? 0.76 : 0.72));
    setSize({ closedW, openW, headH, bodyH, maxH: Math.min(maxH, vw <= 900 ? maxH : 640) });
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(body.current);
    ro.observe(ghost.current); // muda de largura quando a fonte carrega
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure, c]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);

  const keys = c.ficha.filter((r) => r.k).map((r) => t(r.k));
  const tr = reduce ? { duration: 0 } : SPRING;
  const target = size
    ? { width: open ? size.openW : size.closedW, height: open ? Math.min(size.maxH, size.headH + 1 + size.bodyH) : size.headH }
    : {};
  return (
    <motion.aside
      ref={box}
      className={`c2-fi${open ? ' is-open' : ''}`}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0, ...target }}
      transition={{ ...tr, opacity: { duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 0.5 }, y: { ...tr, delay: reduce ? 0 : 0.5 } }}
      style={{ visibility: size ? 'visible' : 'hidden' }}
      aria-label={t(TXT.ficha)}
    >
      <button
        ref={btn}
        type="button"
        className="c2-fi-head mono"
        aria-expanded={open}
        aria-controls="c2-fi-body"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="c2-fi-ghost" ref={ghost} aria-hidden="true">
          {t(TXT.ficha)}{keys.length > 0 && <span style={{ marginLeft: 14 }}>{keys.join(' · ')}</span>}
        </span>
        <span className="c2-fi-inner" ref={inner}>
          <span className="c2-fi-title">{t(TXT.ficha)}</span>
          {keys.length > 0 && (
            <motion.span className="c2-fi-keys" animate={{ opacity: open ? 0 : 0.6 }} transition={{ duration: reduce ? 0 : 0.18 }}>
              {keys.join(' · ')}
            </motion.span>
          )}
        </span>
        <span className="c2-fi-ico" aria-hidden="true"><motion.span className="c2-fi-plus" animate={{ rotate: open ? 45 : 0 }} transition={tr} /></span>
      </button>
      <motion.div
        id="c2-fi-body"
        ref={body}
        className="c2-fi-body mono"
        style={{ width: size?.openW, maxHeight: size ? size.maxH - size.headH - 1 : undefined }}
        animate={{ opacity: open ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : open ? 0.25 : 0.12, delay: open && !reduce ? 0.1 : 0 }}
        inert={open ? undefined : ''}
        aria-hidden={!open}
      >
        {c.ficha.map((r, i) => (
          <div key={i} className="c2-f">
            {r.k && <span className="c2-k">{t(r.k)}</span>}
            <span dangerouslySetInnerHTML={{ __html: t(r.v) }} />
          </div>
        ))}
      </motion.div>
    </motion.aside>
  );
}

// Galeria presa (computador): a altura do bloco é a distância que a faixa de
// imagens precisa andar para o lado, então rolar 1 px para baixo anda 1 px para o lado.
function Gallery({ imgs, t }) {
  const wrap = useRef(null);
  const track = useRef(null);
  const [pinned, setPinned] = useState(false);
  const [i, setI] = useState(0);
  const [h, setH] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
    const set = () => setPinned(mq.matches && imgs.length > 1);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, [imgs.length]);

  const measure = useCallback(() => {
    if (!pinned || !track.current) return;
    const extra = Math.max(0, track.current.scrollWidth - track.current.clientWidth);
    setH(window.innerHeight + extra);
  }, [pinned]);

  useLayoutEffect(() => {
    if (!pinned) { setH(0); return; }
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [pinned, measure]);

  // presa: a rolagem vertical vira deslocamento horizontal
  useEffect(() => {
    if (!pinned) return;
    let raf = 0;
    const slides = () => [...track.current.children];
    const update = () => {
      raf = 0;
      const el = wrap.current, tr = track.current;
      if (!el || !tr) return;
      const r = el.getBoundingClientRect();
      const max = tr.scrollWidth - tr.clientWidth;
      const x = Math.min(max, Math.max(0, -r.top));
      tr.style.transform = `translate3d(${-x}px,0,0)`;
      // a imagem "atual" é a que está mais perto da borda esquerda
      const s = slides();
      let best = 0, d = Infinity;
      s.forEach((n, k) => { const dd = Math.abs(n.offsetLeft - x); if (dd < d) { d = dd; best = k; } });
      setI(x >= max - 2 ? s.length - 1 : best);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf); if (track.current) track.current.style.transform = ''; };
  }, [pinned, h]);

  // carrossel de arrastar: o contador acompanha a rolagem lateral
  const onSwipe = () => {
    if (pinned) return;
    const tr = track.current;
    const s = [...tr.children];
    let best = 0, d = Infinity;
    s.forEach((n, k) => { const dd = Math.abs(n.offsetLeft - tr.offsetLeft - tr.scrollLeft); if (dd < d) { d = dd; best = k; } });
    setI(best);
  };
  const go = (dir) => {
    const tr = track.current;
    const n = tr.children[Math.min(imgs.length - 1, Math.max(0, i + dir))];
    if (n) tr.scrollTo({ left: n.offsetLeft - tr.offsetLeft, behavior: 'smooth' });
  };

  const n = imgs.length;
  // uma imagem só não precisa de carrossel: entra inteira, na largura da página
  if (n === 1) {
    return (
      <figure className="c2-single">
        <Pic src={imgs[0].src} sizes="100vw" alt={t(imgs[0].alt)} loading="lazy" />
        <figcaption className="mono">{t(imgs[0].alt)}</figcaption>
      </figure>
    );
  }
  return (
    <section className={`c2-gal${pinned ? ' is-pinned' : ''}`} ref={wrap} style={pinned && h ? { height: h } : undefined} aria-label={t(TXT.gallery)}>
      <div className="c2-gal-stage">
        <div className="c2-gal-track" ref={track} onScroll={onSwipe}>
          {imgs.map((im, k) => (
            <figure key={k} className="c2-slide" aria-label={`${k + 1} / ${n}`}>
              <Pic src={im.src} sizes="(max-width: 900px) 86vw, 70vw" alt={t(im.alt)} loading={k < 2 ? 'eager' : 'lazy'} />
            </figure>
          ))}
        </div>
        <div className="c2-gal-foot mono">
          <span className="c2-count">{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
          <span className="c2-cap">{t(imgs[i]?.alt)}</span>
          {!pinned && n > 1 && (
            <span className="c2-arrows">
              <button type="button" onClick={() => go(-1)} disabled={i <= 0} aria-label="Anterior">←</button>
              <button type="button" onClick={() => go(1)} disabled={i >= n - 1} aria-label="Próxima">→</button>
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function Text({ b, t }) {
  return (
    <div className="c2-sec">
      <p className="label">{t(b.label)}</p>
      <p className="c2-p" dangerouslySetInnerHTML={{ __html: t(b.html) }} />
    </div>
  );
}

function List({ b, t }) {
  return (
    <div className="c2-sec">
      <p className="label">{t(b.label)}</p>
      <div className="mono c2-list">
        {(b.rows || []).map((r, k) => <div key={k}><span>{t(r[0])}</span><span>{t(r[1])}</span></div>)}
        {(b.items || []).map((x, k) => <div key={k} className="c2-li" dangerouslySetInnerHTML={{ __html: t(x) }} />)}
      </div>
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

  // o logo pequeno da barra só aparece quando o grande sai da tela
  useEffect(() => {
    const el = logo.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLogoHidden(!e.isIntersecting), { rootMargin: '-56px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const cover = c.blocks.find((b) => b.t === 'cover');
  const texts = c.blocks.filter((b) => b.t === 'text');
  const imgs = c.blocks.filter((b) => b.t === 'images').flatMap((b) => b.imgs);
  const rest = c.blocks.filter((b) => b.t === 'list' || b.t === 'bullets');
  const notes = c.blocks.filter((b) => b.t === 'note');
  const next = c.blocks.find((b) => b.t === 'next');

  return (
    <div className="case c2">
      <Bar c={c} t={t} logoHidden={logoHidden} />
      <header className="c2-head">
        <p className="label">{t(c.label)}</p>
        <h1 ref={logo} style={{ margin: 0 }}>
          {c.title.type === 'logo'
            ? <img className="c-logo" data-morph="logo" src={c.title.src} alt={c.title.alt} style={{ display: 'block', height: c.title.h, width: 'auto', marginTop: 26 }} />
            : <span className="c-h1">{c.title.text}</span>}
        </h1>
        <p className="fell c-tag" style={{ margin: '20px 0 0', fontSize: 26 }}>{t(c.tag)}</p>
        {c.nameNote && <p className="name-note">{t(c.nameNote)}</p>}
      </header>

      {cover && (
        <div className="c2-cover-wrap">
          <div className="c2-cover" data-morph="cover" style={{ aspectRatio: cover.ar, background: cover.bg }}>
            <Pic className="ph" src={cover.src} sizes="100vw" alt={t(cover.alt)} />
          </div>
        </div>
      )}

      {texts.map((b, k) => <Text key={k} b={b} t={t} />)}
      {imgs.length > 0 && <Gallery imgs={imgs} t={t} />}
      {rest.map((b, k) => <List key={k} b={b} t={t} />)}
      {notes.map((b, k) => <p key={k} className="mono c-note c2-note" dangerouslySetInnerHTML={{ __html: t(b.html) }} />)}
      {next && <Next slug={next.slug} t={t} />}
      <Ficha c={c} t={t} />
    </div>
  );
}
