import { Page } from '@/components/site/Page';
import { pageMeta } from '@/lib/site';
import s from '@/components/site/legal.module.css';

export const metadata = pageMeta('Privacidade', 'Quais dados o QuizMaster guarda, por quê e como apagar.', '/privacidade');

export default function PrivacidadePage() {
  return (
    <Page narrow title='Privacidade' lead='O que guardamos, quem vê e como apagar. Versão de dezembro de 2026.'>
      <article className={s.doc}>
        <h2>O que guardamos</h2>
        <ul>
          <li>Com conta: nome, e-mail, a senha em forma de hash (scrypt, nunca a senha em si), seus resultados e os quizzes que você criar.</li>
          <li>Sem conta: os resultados ficam só no armazenamento local do seu navegador. As respostas passam pelo servidor só para serem corrigidas.</li>
          <li>Na competição, se você entrar: apelido, personagem, conquistas, questões na sua revisão, pontos por dia e em quais turmas está.</li>
          <li>Um cookie de sessão, necessário para manter você conectado por até 7 dias. Não usamos cookies de publicidade nem de rastreamento.</li>
          <li>Um cookie com um número sorteado para este navegador, por 8 dias. Serve só para a mesma resposta não valer ponto duas vezes: ele não diz quem você é.</li>
        </ul>
        <h2>O que os outros veem no ranking</h2>
        <p>
          Você só aparece no ranking público se entrar nele com um apelido. Aí qualquer visitante vê o seu <strong>apelido</strong>, o personagem, a
          conquista que ele usa, a posição e os pontos da semana, do mês e do ano. Nome, e-mail, escola, histórico e respostas não aparecem. Desligou,
          você sai na hora.
        </p>
        <ul>
          <li>Numa turma, quem está nela vê esses mesmos dados, mesmo que você não esteja no ranking público. Dá para sair quando quiser.</li>
          <li>
            Num desafio, quem termina vê as suas respostas naquelas questões e o seu apelido, se tiver um. O link vale por 60 dias e a imagem que aparece
            na conversa não traz apelido nem nota.
          </li>
          <li>Ninguém manda mensagem para ninguém aqui: só existem reações prontas. O apelido passa por um filtro.</li>
          <li>Os robôs do ranking são do site e aparecem marcados como robôs.</li>
        </ul>
        <h2>Onde e como</h2>
        <p>
          Os dados ficam num armazenamento privado da Vercel, criptografados com AES-256-GCM antes de serem gravados. Ao criar conta, o histórico que
          estava no seu navegador é enviado para a sua conta.
        </p>
        <h2>Com quem compartilhamos</h2>
        <p>
          Com ninguém para fins comerciais. As questões são buscadas pelo servidor nas APIs enem.dev e Open Trivia DB; essas consultas não levam
          dados seus. Um quiz que você marcar como público mostra só o seu apelido, se você tiver um.
        </p>
        <h2>Seus direitos (LGPD)</h2>
        <p>
          Você pode pedir acesso, correção ou exclusão dos seus dados. Como este é um projeto acadêmico, o pedido é feito pelo repositório do projeto no
          GitHub (github.com/gtzall/quizmaster), abrindo uma issue sem expor dados pessoais; o autor combina o restante em privado.
        </p>
      </article>
    </Page>
  );
}
