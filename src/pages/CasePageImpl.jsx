import { useParams, Navigate } from 'react-router-dom';
import { useEffect, useLayoutEffect } from 'react';
import { finishMorph } from '../morph.js';
import { caseBySlug } from '../data/cases.js';
import { obras } from '../data/content.js';
import CaseV2 from './CaseV2.jsx';

// Página de case: o layout fica em CaseV2 (barra fixa com a ficha, capa que
// cresce e galeria). Aqui só o que vale para todos: título da aba e a chegada
// da transição com continuidade.
export default function CasePage() {
  const { slug } = useParams();
  const c = caseBySlug[slug];
  // se veio do índice de obras, leva o logo (e a capa) até aqui
  useLayoutEffect(() => { finishMorph(); }, [slug]);
  useEffect(() => { if (c) document.title = `${obras.rows.find((r) => r.slug === slug)?.name}, Wictor Melo`; }, [c, slug]);
  if (!c) return <Navigate to="/" replace />;
  return <CaseV2 key={slug} c={c} />;
}
