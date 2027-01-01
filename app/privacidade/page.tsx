import Link from 'next/link';
import { Page } from '@/components/site/Page';
import { pageMeta } from '@/lib/site';
import s from '@/components/site/legal.module.css';

export const metadata = pageMeta('Privacidade', 'Quais dados o QuizMaster guarda, por quê e como apagar.', '/privacidade');

export default function PrivacidadePage() {
  return (
    <Page narrow title='Privacidade' lead='O que guardamos, quem vê e como apagar. Versão de janeiro de 2027.'>
      <article className={s.doc}>
        <h2>O que guardamos</h2>
        <ul>
          <li>Com conta: nome, e-mail, a senha em forma de hash (scrypt, nunca a senha em si), os códigos de recuperação também em hash, seus resultados, as provas oficiais que você corrigiu aqui (quais, quantas acertou e em quais errou), o que você marcou como favorito, o seu plano de estudo (a meta, o prazo e o dia em que começou), as suas redações e os quizzes que você criar.</li>
          <li>
            Suas redações, com o plano, o texto e as notas que você se deu, são só suas. Não existe tela para outra pessoa abrir, nem para o administrador, e
            ninguém corrige ou lê o texto por aqui. Com conta, elas vão criptografadas para a sua conta enquanto você escreve, e uma cópia fica neste
            navegador até você sair. Se o texto ainda não tinha chegado à conta quando você saiu, ele espera neste navegador, sem aparecer para mais
            ninguém no site. Num computador que não é seu, espere aparecer “Guardada na conta” antes de sair.
          </li>
          <li>Sem conta: os resultados, os favoritos, o plano de estudo e as redações ficam só no armazenamento local do seu navegador. As respostas passam pelo servidor só para serem corrigidas.</li>
          <li>Num desafio de prova oficial: o apelido, se houver, o personagem, os acertos e o tempo de quem fez, por 60 dias. Só vê quem também entregou a prova.</li>
          <li>Na competição, se você entrar: apelido, personagem, conquistas, questões na sua revisão, pontos por dia e em quais turmas está.</li>
          <li>Tentativas erradas de entrar: quantas foram numa conta, ou com um convite que não vale, e um código que representa o endereço de internet de quem tentou, sem o endereço em si. Servem para barrar quem tenta adivinhar senhas e convites. Contam por uma hora e são apagadas em até um dia.</li>
          <li>
            Avisos de erro numa questão ou prova: qual é, o motivo, o que você escrever, em que parte do site estava, a versão do site e o dia. Não guardamos quem mandou, nem se
            tem conta. E-mail e telefone escritos no texto são apagados antes. O aviso some 180 dias depois da última vez que alguém avisou a mesma coisa, ou 30 dias depois de
            resolvido.
          </li>
          <li>
            Recados da página de <Link href='/contato'>contato</Link>: o assunto, o texto, a versão do site, a parte do site de onde você veio e o dia. O seu e-mail só se você pedir
            resposta: ele é apagado quando o recado é resolvido ou em 30 dias, o que vier antes. O recado some em 180 dias, ou 30 dias depois de resolvido.
          </li>
          <li>
            Quantas vezes o site foi usado, só como total do dia: rodadas começadas e terminadas, provas oficiais abertas e entregues, redações começadas, contas criadas, contas que
            estudaram e quantas delas também tinham estudado no dia anterior. Este último sai dos dias de estudo que a sua conta já guarda, e só a soma é anotada. Não há cookie, número
            de identificação nem endereço de internet nessa contagem, e por ela não dá para saber o que uma pessoa fez. Os totais ficam 180 dias.
          </li>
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
          Os dados ficam num armazenamento privado da Vercel, criptografados com AES-256-GCM antes de serem gravados. Ao criar conta ou entrar, o histórico, os
          favoritos, o plano de estudo e as redações que estavam no seu navegador vão para a sua conta.
        </p>
        <h2>Com quem compartilhamos</h2>
        <p>
          Com ninguém para fins comerciais. As questões são buscadas pelo servidor nas APIs enem.dev e Open Trivia DB; essas consultas não levam
          dados seus. Um quiz que você marcar como público mostra só o seu apelido, se você tiver um.
        </p>
        <h2>Seus direitos (LGPD)</h2>
        <p>
          Você faz tudo sozinho, na hora, em <Link href='/conta'>Você</Link>, na parte “Sua conta”:
        </p>
        <ul>
          <li>
            <strong>Ver:</strong> “Baixar meus dados” traz num arquivo tudo o que está ligado à sua conta.
          </li>
          <li>
            <strong>Corrigir:</strong> apelido e personagem mudam em “Mudar perfil”. Para trocar o nome ou o e-mail, apague a conta e crie outra.
          </li>
          <li>
            <strong>Apagar:</strong> “Apagar a conta” pede a sua senha e remove, sem volta, o cadastro, o histórico, os pontos, o apelido, os favoritos, o plano de estudo, os quizzes, as redações e as suas
            respostas em desafios. Uma redação só também dá para apagar, na lista em <Link href='/redacao'>Redação</Link>. Você sai do ranking e das turmas, e as que você criou acabam. Um desafio que você mandou continua abrindo para quem tem o
            link, sem dizer de quem veio.
          </li>
        </ul>
        <p>
          Para qualquer outro pedido ou dúvida sobre os seus dados, use a página de <Link href='/contato?assunto=privacidade'>contato</Link>. Não precisa de conta. Quem lê é o
          administrador do site. Para receber resposta, deixe um e-mail no recado.
        </p>
        {/* A draft that says what the site does today. The owner still has to approve it, and a lawyer should read it. */}
        <h2>Se você tem menos de 18 anos</h2>
        <p>Muita gente que estuda para essas provas tem menos de 18. O site não pergunta a idade, então não sabe quem é. Por isso, as regras são as mesmas para todo mundo:</p>
        <ul>
          <li>Dá para estudar, fazer provas e escrever redação sem conta e sem dizer quem você é.</li>
          <li>A conta pede só nome, e-mail e senha. O nome não aparece para outras pessoas e não precisa ser o completo. Não pedimos escola, telefone, endereço, documento nem foto.</li>
          <li>Você começa fora do ranking público e só entra se quiser. Escolha um apelido que não diga o seu nome, a sua escola nem a sua idade.</li>
          <li>Ninguém manda mensagem para ninguém aqui dentro, e não há anúncios.</li>
          <li>Num quiz que você criar, num aviso ou num recado, não escreva dados seus nem de outra pessoa.</li>
        </ul>
        <p>
          Antes de criar a conta, mostre esta página a quem cuida de você. <strong>Se você é mãe, pai ou responsável:</strong> o jeito mais rápido de ver ou apagar tudo é abrir a conta
          junto com ele ou ela, em <Link href='/conta'>Você</Link>. Para dúvidas e pedidos, use a página de <Link href='/contato?assunto=privacidade'>contato</Link>.
        </p>
        <h2>Se esquecer a senha</h2>
        <p>
          O site não manda e-mail. Ao criar a conta você recebe seis códigos, e cada um troca a senha uma vez. Guardamos só o hash deles, então não dá para
          mostrar de novo: em “Sua conta” você gera outros. Sem a senha e sem um código, ninguém consegue abrir a conta, nem o autor do site.
        </p>
      </article>
    </Page>
  );
}
