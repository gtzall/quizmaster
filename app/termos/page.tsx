import { Booklet, BookletHead } from '@/components/site/Booklet';
import { pageMeta } from '@/lib/site';
import s from '../legal.module.css';

export const metadata = pageMeta('Termos de uso', 'As regras para usar o QuizMaster e publicar quizzes.', '/termos');

export default function TermosPage() {
  return (
    <Booklet>
      <BookletHead long title='Termos de uso' fields={[{ label: 'Versão', value: 'dezembro de 2026', full: true }]} />
      <article className={`sheet ${s.doc}`}>
        <h2>O que é o QuizMaster</h2>
        <p>
          Um projeto de conclusão de curso, gratuito, para estudar com questões do ENEM e quizzes da comunidade. Não tem vínculo com o INEP nem com o
          Ministério da Educação.
        </p>
        <h2>Questões</h2>
        <p>
          As questões do ENEM são públicas e vêm da API enem.dev, que reúne as provas do INEP. Pode haver erro de transcrição; na dúvida, vale a prova
          oficial. As de conhecimentos gerais vêm do Open Trivia DB, sob licença Creative Commons BY-SA 4.0.
        </p>
        <h2>Quizzes criados por você</h2>
        <ul>
          <li>Você é responsável pelo que escreve. Nada de ofensa, discriminação, dados pessoais de outras pessoas ou conteúdo copiado sem permissão.</li>
          <li>Quizzes públicos passam por moderação e podem ser recusados ou removidos a qualquer momento.</li>
          <li>Você pode editar ou apagar seus quizzes quando quiser.</li>
        </ul>
        <h2>Conta</h2>
        <p>Use uma senha só sua. Tentativas de invadir contas ou o sistema levam ao bloqueio do acesso.</p>
        <h2>Sem garantia</h2>
        <p>O site é oferecido como está, para estudo. Pode ficar fora do ar ou mudar sem aviso.</p>
      </article>
    </Booklet>
  );
}
