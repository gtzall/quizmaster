import Link from 'next/link';
import { Page } from '@/components/site/Page';
import { pageMeta } from '@/lib/site';
import s from '@/components/site/legal.module.css';

export const metadata = pageMeta('Termos de uso', 'As regras para usar o QuizMaster e publicar quizzes.', '/termos');

export default function TermosPage() {
  return (
    <Page narrow title='Termos de uso' lead='Curtos, porque o site é simples. Versão de janeiro de 2027.'>
      <article className={s.doc}>
        <h2>O que é o QuizMaster</h2>
        <p>
          Um projeto de conclusão de curso, gratuito, para estudar com questões do ENEM e quizzes da comunidade. Não tem vínculo com o INEP nem com o
          Ministério da Educação.
        </p>
        <h2>Questões</h2>
        <p>
          As questões do ENEM são públicas e vêm da API enem.dev, que reúne as provas do INEP. Pode haver erro de transcrição; na dúvida, vale a prova
          oficial. Achou um erro? Toque em “Reportar erro” depois de responder. As de conhecimentos gerais vêm do Open Trivia DB, sob licença Creative Commons BY-SA 4.0.
        </p>
        <h2>Quizzes criados por você</h2>
        <ul>
          <li>Você é responsável pelo que escreve. Nada de ofensa, discriminação, dados pessoais de outras pessoas ou conteúdo copiado sem permissão.</li>
          <li>Quizzes públicos passam por moderação e podem ser recusados ou removidos a qualquer momento.</li>
          <li>Você pode editar ou apagar seus quizzes quando quiser.</li>
        </ul>
        <h2>Conta</h2>
        <p>Use uma senha só sua. Tentativas de invadir contas ou o sistema levam ao bloqueio do acesso.</p>
        <h2>Se você tem menos de 18 anos</h2>
        <p>
          Leia estas regras e a <Link href='/privacidade'>privacidade</Link> com quem cuida de você antes de criar uma conta. Para estudar, não precisa de conta.
        </p>
        <h2>Sem garantia</h2>
        <p>O site é oferecido como está, para estudo. Pode ficar fora do ar ou mudar sem aviso.</p>
        <h2>Falar com o site</h2>
        <p>
          Sugestão, problema ou pedido: use a página de <Link href='/contato'>contato</Link>. Não precisa de conta. Deixe um e-mail no recado só se quiser resposta.
        </p>
      </article>
    </Page>
  );
}
