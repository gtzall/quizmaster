import Link from 'next/link';
import { ProvasClient } from '@/components/provas/ProvasClient';
import s from '@/components/provas/catalogo.module.css';
import { INFO } from '@/lib/acervo/bancas';
import { fichaDe } from '@/lib/acervo/folha';
import { PROVAS } from '@/lib/acervo/provas';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta(
  'Provas',
  `${PROVAS.length} provas oficiais com relógio, cartão-resposta e correção pelo gabarito da banca: ${INFO.map(b => b.nome).join(', ')}.`,
  '/provas'
);

export default function ProvasPage() {
  return (
    <div className={`wrap page ${s.mesa}`}>
      <ProvasClient
        provas={PROVAS.map(fichaDe)}
        estantes={INFO.map(({ id, nome, inteiro, quem }) => ({
          id,
          nome,
          inteiro,
          quem,
        }))}
        abre={
          <header className='head'>
            <h1>Escolha a sua prova. A turma já escolheu a dela.</h1>
            <p>
              {PROVAS.length} provas oficiais. Você lê no caderno da banca,
              marca aqui e recebe a correção pelo gabarito dela.
            </p>
          </header>
        }
      >
        <div className={s.atalhos}>
          <Link href='/provas/plano'>
            Montar um plano
            <small>Quero ITA, quero Fuvest, ENEM em 90 dias</small>
          </Link>
          <Link href='/favoritos'>
            Favoritos
            <small>O que você marcou com a fita</small>
          </Link>
          <Link href='/treino/nivel'>
            Subir de nível
            <small>Questões do ENEM, da fácil à muito difícil</small>
          </Link>
        </div>
      </ProvasClient>
      <p className={s.rodape}>
        O QuizMaster não tem ligação com o INEP nem com nenhuma das bancas. Os
        cadernos abrem no site de cada uma: aqui ficam só o relógio, as suas
        marcas e o gabarito que elas publicaram.
      </p>
    </div>
  );
}
