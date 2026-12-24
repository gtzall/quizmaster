import { RedacaoClient } from '@/components/redacao/RedacaoClient';
import { TEMAS } from '@/lib/redacao/temas';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('Redação do ENEM', `${TEMAS.length} temas oficiais de 2009 a 2026, folha de 30 linhas e revisão pelas cinco competências do INEP.`, '/redacao');

/** Keeps the room the list of essays had last time, or about what it will need, so the themes do not jump when it arrives. */
const LUGAR = `try{var a=JSON.parse(localStorage.getItem('qm.redacoes.alto.v1'));var n=0;for(var k in localStorage)if(k.indexOf('qm.redacao.')===0&&JSON.parse(localStorage[k]).redacao.texto)n++;var h=a&&Math.abs(a[0]-innerWidth)<20?a[1]:n?190+n*(innerWidth<600?158:106):0;document.getElementById('lugar-redacoes').style.height=h+'px'}catch(e){}`;

export default function RedacaoPage() {
  return (
    <>
      <RedacaoClient />
      <script dangerouslySetInnerHTML={{ __html: LUGAR }} />
    </>
  );
}
