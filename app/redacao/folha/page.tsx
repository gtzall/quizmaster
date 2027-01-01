import { Suspense } from 'react';
import { Abrindo, FolhaClient } from '@/components/redacao/FolhaClient';
import { ContarRedacao } from '@/components/uso/ContarRedacao';
import { TEMAS } from '@/lib/redacao/temas';
import { pageMeta } from '@/lib/site';

export const metadata = { ...pageMeta('Folha de redação', 'A folha de 30 linhas, o plano e a revisão da sua redação.', '/redacao/folha'), robots: { index: false } };

/** Shows what this browser has of the essay while the scripts are still on their way. Only to whoever wrote it. */
const CEDO = `(window.__qmFolha=function(){try{var c=JSON.parse(localStorage.getItem('qm.redacao.'+new URLSearchParams(location.search).get('id'))),u=JSON.parse(localStorage.getItem('qm.conta.v1')||'null');if(!c||(c.dono&&c.dono!==(u&&u.id))||c.redacao.estado!=='escrevendo')return;document.getElementById('cedo-tema').textContent=${JSON.stringify(Object.fromEntries(TEMAS.map(t => [t.id, t.tema])))}[c.redacao.tema];if(c.redacao.modo==='tela')document.getElementById('cedo-texto').textContent=c.redacao.texto}catch(e){}})()`;

export default function FolhaPage() {
  return (
    <>
      <Suspense fallback={<Abrindo />}>
        <FolhaClient />
      </Suspense>
      <ContarRedacao />
      <script dangerouslySetInnerHTML={{ __html: CEDO }} />
    </>
  );
}
