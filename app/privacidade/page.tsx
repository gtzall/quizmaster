import { Booklet, BookletHead } from '@/components/site/Booklet';
import { pageMeta } from '@/lib/site';
import s from '../legal.module.css';

export const metadata = pageMeta('Privacidade', 'Quais dados o QuizMaster guarda, por quê e como apagar.', '/privacidade');

export default function PrivacidadePage() {
  return (
    <Booklet>
      <BookletHead long title='Privacidade' fields={[{ label: 'Versão', value: 'dezembro de 2026', full: true }]} />
      <article className={`sheet ${s.doc}`}>
        <h2>O que guardamos</h2>
        <ul>
          <li>Com conta: nome, e-mail, a senha em forma de hash (scrypt, nunca a senha em si), seus resultados e os quizzes que você criar.</li>
          <li>Sem conta: os resultados ficam só no armazenamento local do seu navegador. Nada vai para o servidor.</li>
          <li>Um cookie de sessão, necessário para manter você conectado por até 7 dias. Não usamos cookies de publicidade nem de rastreamento.</li>
        </ul>
        <h2>Onde e como</h2>
        <p>
          Os dados ficam num armazenamento privado da Vercel, criptografados com AES-256-GCM antes de serem gravados. Ao criar conta, o histórico que
          estava no seu navegador é enviado para a sua conta.
        </p>
        <h2>Com quem compartilhamos</h2>
        <p>
          Com ninguém para fins comerciais. As questões são buscadas pelo servidor nas APIs enem.dev e Open Trivia DB; essas consultas não levam
          dados seus. Um quiz que você marcar como público mostra o seu nome como autor.
        </p>
        <h2>Seus direitos (LGPD)</h2>
        <p>
          Você pode pedir acesso, correção ou exclusão dos seus dados. Como este é um projeto acadêmico, o pedido é feito pelo repositório do projeto no
          GitHub (github.com/gtzall/quizmaster), abrindo uma issue sem expor dados pessoais; o autor combina o restante em privado.
        </p>
      </article>
    </Booklet>
  );
}
