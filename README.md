# QuizMaster

Plataforma de estudo com questões reais do ENEM (2009 a 2023, via [enem.dev](https://enem.dev)), treino rápido, modo estudo, duelo contra um robô e quizzes criados pelos usuários. TCC de Gustavo Almeida.

## Rodar

```bash
npm install
npm run dev        # http://localhost:3000
npm run verify     # typecheck, lint, testes e build
npm run migrar     # copia os dados do Blob para o Postgres, veja Banco de dados
npm run check:cabecas -- http://localhost:3000/ranking   # nenhuma cabeça cortada, em nove tamanhos (abre um navegador)
```

Os dados ficam no Postgres, no Vercel Blob ou na pasta `.data/`: veja [Banco de dados](#banco-de-dados). Na sua máquina, sem nenhuma variável, é `.data/` (ignorada pelo git).

## Banco de dados

O site guarda registros cifrados (AES-256-GCM) por chave, e escolhe o lugar nesta ordem:

1. **Postgres**, quando existe `DATABASE_URL`. É o indicado em produção. Uma tabela só, `registros`, que o site cria no primeiro uso.
2. **Vercel Blob** privado, quando existe `BLOB_READ_WRITE_TOKEN`. Serve para testar: o plano grátis conta cada gravação e cada listagem, e bloqueia o Blob por 30 dias quando a cota do mês acaba.
3. **Pasta `.data/`**, ou a de `QM_DATA_DIR`, sem nenhum dos dois.

A chave dos dados vem de `QM_SECRET` (32 caracteres ou mais). **Guarde uma cópia: sem ela ninguém lê os dados.** Com Postgres ela é obrigatória, e sem ela o deploy para no build. Com Blob, sem ela, a chave é derivada do token: quem tem o token lê tudo, e trocar o token deixa os dados ilegíveis. Ao cadastrar `QM_SECRET`, o que já existia continua abrindo e passa para a chave nova quando é regravado. Antes de trocar o token do Blob, ponha o token antigo em `QM_OLD_SECRET`. Com `QM_OLD_SECRET=none`, o site deixa de aceitar o que foi gravado antes de `QM_SECRET`.

A conexão sempre confere o certificado do banco, mesmo que o endereço diga `sslmode=require` ou `disable`. Só um banco na própria máquina (`localhost`) fica sem TLS.

### Passar do Blob para o Postgres

Faça numa hora sem ninguém usando o site: o que for gravado nos minutos entre a cópia e o site novo entrar no ar fica só no Blob. Siga a ordem, que impede um deploy no meio do caminho de abrir o site com o banco vazio.

1. Na Vercel, em **Settings**, **Environment Variables**, veja se `QM_SECRET` já existe em Production. **Se existe, não mude.** Se não existe, crie uma (`openssl rand -base64 48`), guarde uma cópia fora da Vercel e cadastre em Production. Deixe `BLOB_READ_WRITE_TOKEN` onde está.
2. Nas configurações do projeto, confira que a versão do Node é 22 ou mais nova e troque o **Build Command** por:

   ```bash
   npm run migrar -- --gravar && npm run build
   ```

3. Em **Storage**, crie um banco **Neon** no plano grátis, na mesma região das funções do projeto. Conecte ao projeto só em **Production** e sem prefixo nas variáveis.
4. De volta às variáveis, confira que apareceu `DATABASE_URL` e que o endereço tem `-pooler` no nome do servidor. As outras que o Neon cria não são usadas.
5. Faça um deploy novo em Production. No registro do build deve aparecer `Tudo certo`, com quantos registros foram copiados e abertos, sem mostrar nenhum conteúdo. Se algo não conferir, o build falha e o site continua como estava, no Blob. Se a linha não aparecer, a cópia não rodou: volte para o Blob, como está abaixo, e confira o passo 2.
6. Assim que o site novo entrar no ar, volte o **Build Command** ao padrão. Se ele ficar, o próximo build para de propósito: copiar de novo traria de volta contas apagadas depois da mudança.
7. Entre na sua conta e no `/admin` e veja se está tudo lá.

O Blob não é alterado. Deixe-o como está por algumas semanas. Antes de apagar o Blob ou tirar `BLOB_READ_WRITE_TOKEN`, copie o token para `QM_OLD_SECRET`: os códigos de recuperação criados antes de `QM_SECRET` dependem dele.

Para olhar antes, sem gravar, rode na sua máquina, com Node 22.18 ou mais novo e as mesmas variáveis em um arquivo `.env.migracao` (ignorado pelo git; apague depois): `node --env-file=.env.migracao scripts/migrar-banco.mjs`. Com `--gravar` no fim, a cópia é feita dali. As opções estão no começo do script.

### Voltar para o Blob

Tire `DATABASE_URL` de Production (ou desconecte o banco em **Storage**) e faça **Redeploy**. O site volta ao Blob como ele estava no dia da mudança. O que foi gravado depois continua no Postgres, mas não aparece no site: não há cópia automática no sentido contrário. Mantenha `QM_SECRET`.

### Testar com Postgres

`QM_TEST_DATABASE_URL=postgres://... npm test` roda os testes do armazenamento também no Postgres. O banco precisa ter "teste" no nome, porque é esvaziado. Sem a variável, essa parte é pulada.

### Quanto se grava

Medido em `__tests__/gravacoes.test.ts` (`QM_MEDIR=1` mostra os números): uma hora de redação são de 13 a 18 gravações, e uma prova de 45 questões são 2. Gravar o que já estava lá não conta.

## Admin

Existe um único administrador. Na primeira visita a `/admin` aparece "Criar administrador", que pede o valor da variável `ADMIN_SETUP_CODE`. Em produção, sem essa variável, a criação fica fechada. Depois de criado, a tela some para sempre e `/admin` pede login.

## Competição

- **Pontos:** 10 por questão certa. A rodada sai do servidor sem gabarito, junto de um bilhete cifrado; cada resposta é conferida em `/api/rodadas/conferir` e a rodada fecha em `/api/rodadas/entregar`. O navegador nunca envia pontuação. Vale a primeira resposta de cada questão, cada questão pontua uma vez por semana, até 200 por dia, e ninguém pontua mais rápido que uma questão a cada 3 segundos. Uma resposta que o servidor já mostrou nesta semana àquela conta ou àquele navegador não pontua de novo, e a revisão (questões escolhidas) nunca pontua. O gabarito do ENEM é público e dá para usar dois aparelhos, então nada disso impede alguém de consultar a prova em outra aba.
- **Ranking:** semana (de segunda a domingo), mês e ano no fuso de São Paulo. Cada pessoa tem um registro só, com os pontos por dia; o ranking é calculado a partir deles e guardado por até 5 minutos. A gravação confere a versão do registro e refaz a conta se outra requisição gravou antes.
- **Robôs:** com menos de 8 pessoas, os três robôs do duelo (Tilt, Chip e Titã) completam o ranking, marcados como robôs. Fazem 10 questões por dia com a pontaria que têm no duelo.
- **Turmas:** código de 10 caracteres sorteado, até 45 pessoas. O nome sai de uma lista pronta.
- **Desafios:** o link repete as mesmas questões por 60 dias e não vale pontos.
- **Texto entre usuários:** só o apelido, que passa por filtro. O resto é escolhido de listas.

## Favoritos

Provas, questões do ENEM e quizzes podem ser marcados com a fita e ficam em `/favoritos`. Sem conta, a lista fica no navegador (`qm.favoritos.v1`). Ao entrar, ela é somada à da conta (`favoritos/<id>.json`) e sai do navegador. Apagar a conta apaga a lista, e baixar os dados a inclui. Regras em `lib/favoritos.ts`.

A questão guardada abre ali mesmo: o cartão cresce do lugar dele e volta com o dedo, o botão, Esc ou Voltar (`components/ui/Crescer.tsx`). A página pede os cartões ainda no HTML (`/api/favoritos/cartoes`), antes de o React carregar.

## Explicações

O INEP divulga só o gabarito. Setenta e três questões reais, entre elas todas as do ENEM que caem no duelo, têm explicação escrita para o site, em `lib/questions/explicadas.json`, junto do enunciado: os passos até a certa e um motivo para cada alternativa errada. Quem erra lê sobre a que marcou. Nada é gerado na hora.

Em `/admin/explicacoes` o administrador lê uma por uma: um toque aprova e abre a próxima, e dá para desfazer, pular, editar ou esconder. A versão dele fica no armazenamento e vale mais que a do arquivo. **Em produção, o aluno só vê explicação que já foi lida**; se o texto mudar depois, ela volta para a fila. Enquanto uma espera, o aluno lê que a explicação está em revisão. Nas questões sem texto nosso aparece que o INEP divulga só o gabarito.

## Conta

O site não envia e-mail. No cadastro a pessoa recebe seis códigos de recuperação, mostrados uma vez e guardados só em hash; `/recuperar` troca um código por uma senha nova. Em `/conta` dá para gerar outros, baixar os próprios dados e apagar a conta.

## Avisos, recados e uso

- **Reportar erro:** numa questão, depois de responder, no resultado e no cartão das provas oficiais. Vai o `id`, o motivo, um texto opcional de até 300 letras, a parte do site e a versão; nada que diga quem mandou. Avisos da mesma questão ficam juntos em `avisos.json` (`lib/server/avisos.ts`), com limite por endereço, por dia e de espaço. Somem em 180 dias, ou 30 depois de resolvidos. As questões de conhecimentos gerais ficam de fora: vêm do Open Trivia DB sem número para achar de novo.
- **Contato:** `/contato` guarda sugestão, problema ou pedido sobre dados em `recados.json`. O e-mail só existe se a pessoa pedir resposta, num registro à parte, apagado quando o recado é resolvido ou em 30 dias. O site não manda e-mail: a resposta sai do e-mail do administrador.
- **`/admin/avisos`:** os dois juntos, para ler, resolver, desfazer e apagar. Nada avisa quando chega algo novo: é preciso abrir.
- **`/admin/uso`:** totais por dia dos últimos 30 dias (`lib/server/uso.ts`): rodadas, provas, redações, contas e, só para quem tem conta, quem estudou também no dia anterior. Sem cookie, número de identificação ou endereço. As somas ficam na memória e são gravadas juntas em `uso.json`, a cada dez minutos no máximo por servidor, porque o plano gratuito do Blob conta gravações. O que estava na memória de um servidor desligado se perde. Ficam 180 dias.
- **Limpeza:** avisos e recados velhos são apagados uma vez por dia, quando alguém termina uma rodada (`lib/server/varrer.ts`).

## Teste fechado

Com `QM_BETA_CODES` vazia, qualquer pessoa cria conta. Com códigos separados por vírgula, o cadastro pede um deles, conferido no servidor em tempo constante e com limite de tentativas por endereço (`lib/server/beta.ts`), e o rodapé diz que o site está em teste. Estudar sem conta não muda, e quem já tem conta continua entrando. Um código serve para várias pessoas e acaba quando sai da lista. Código com menos de 8 caracteres é ignorado, e uma lista sem nenhum código bom fecha o cadastro para todos. O link `/cadastro?convite=CODIGO` já preenche o campo. As páginas leem a variável no build: depois de mudar, publique de novo.

## A turma

Oito personagens (`components/cast/turma.ts`) e três robôs (`robos.ts`), desenhados em SVG. Cada um tem duas camadas, ombros e cabeça, e o CSS move olhos, sobrancelhas, boca e cabeça conforme o estado. Para trocar um desenho, basta mudar a entrada dele: o resto do site só conhece o `id`. Em desenvolvimento, `/elenco` mostra todos (`?quem=bruxa` abre os estados de um, `?figuras=1` as conquistas).

As medalhas são de cinco materiais (`components/cast/medalha.ts`): feltro, cera, aço, esmalte e vidro, escolhidos em `material` no `data.ts`. São feitas só de cor lisa e degradê curto, sem filtro de SVG, que trava o celular na primeira vez que aparece. As partes que se mexem levam `data-p`. `medalha.module.css` tem como cada uma é feita quando a pessoa ganha, e `lib/client/girar.ts` como cada material gira.

## Nada se perde

A rodada fica guardada no navegador a cada resposta: atualizar a página, perder a conexão ou criar a conta no fim não apaga nada. A questão errada volta em 1, 3 e 7 dias em `/revisao`, com ou sem conta.

## Provas oficiais

`/provas` reúne provas de oito bancas. O texto das questões não é copiado: o caderno abre no site da banca, e aqui ficam o relógio, as marcas e a correção pelo gabarito oficial (`lib/acervo/dados/`, só no servidor). Cada chave guarda o arquivo de onde veio e o dia em que foi lida. Essas provas não dão pontos no ranking, porque o gabarito é público.

Em `/provas/plano`, a ordem das matérias segue o que foi marcado errado (`lib/acervo/plano.ts`). Questão em branco aparece à parte e não conta como erro.

O plano que a pessoa começou fica no navegador (`qm.plano.v1`) e, com conta, em `planos/<id da conta>.json`. Cada um tem um plano só, então a regra (`lib/plano.ts`) é: **vale o que mudou por último; no empate, o da conta**. Parar também é uma mudança e fica registrado, senão uma cópia antiga traria o plano de volta. Quando o plano do navegador encontra outro na conta, a página diz qual ficou e deixa usar o outro. Sair da conta tira a cópia do navegador. Apagar a conta apaga o plano, e baixar os dados o inclui.

- `ACERVO_FONTES=pasta node scripts/acervo/<banca>.mjs` lê de novo as páginas e os arquivos de uma banca, um pedido por vez. A pasta fica fora do repositório. Depois dele, `tempos.mjs <banca>` lê o tempo oficial na capa dos cadernos.
- `node scripts/acervo/links.mjs` confere se todos os links abrem e quais sites deixam o caderno aparecer ao lado do cartão. A lista usada na CSP está em `lib/acervo/molduras.ts`.
- `__tests__/acervo.test.ts` falha com link que falta, número errado de respostas ou letra impossível.
- O nível das questões do ENEM vem do parâmetro B dos itens, publicado pelo INEP nos microdados (`scripts/acervo/niveis.mjs`). `__tests__/niveis.test.ts` confere a ligação com o gabarito oficial. As faixas estão em `lib/questions/niveis.ts`.

## Redação

`/redacao` tem os temas oficiais do ENEM de 2009 a 2026 (`lib/redacao/temas.json`), cada um com o caderno, a página e o dia em que foi lido. Os textos motivadores não são copiados: o link abre o caderno na página. `ACERVO_FONTES=pasta node scripts/acervo/temas.mjs` confere a frase de cada tema com o caderno. Ficam de fora a reaplicação de 2025 e as de 2009 a 2011, que não estão no acervo.

- **Folha:** `/redacao/folha?id=` serve para escrever, revisar e ver o resultado. As linhas são uma estimativa (`lib/redacao/linhas.ts`): o INEP não diz quantas letras cabem numa linha, e o aluno pode acertar pela própria letra.
- **Revisão:** perguntas e níveis de `lib/redacao/criterios.ts`, resumidos da Cartilha do Participante 2026, com a página de cada um. Não há correção automática. A nota é a que o aluno se dá, e não entra nos acertos nem no ranking.
- **Com a prova:** no 1º dia do ENEM dá para escolher "Com redação" (tempo oficial inteiro) ou "Só o cartão" (uma hora a menos, conta nossa, a mesma de `/prova`). A redação é uma redação comum com o `id` da prova; a folha só guarda o `id` dela. Em `/prova` ela não entra, porque ali são questões soltas, sem caderno nem tema.
- **Onde fica:** cada tecla grava no navegador (`qm.redacao.<id>`). Com conta, a cópia vai para `redacoes/<id da conta>.json`, cifrada, até 60 por conta: a cada 3 a 5 minutos enquanto se escreve, e na hora ao sair da página, parar o relógio ou entregar (`lib/redacao/envio.ts`). Se ela mudou em outro aparelho, o aluno escolhe entre as duas ou guarda ambas (`lib/client/redacoes.ts`).
- **Quem lê:** só quem escreveu. Nenhuma rota devolve a redação de outra pessoa, nem para o administrador. Apagar a conta apaga todas, e baixar os dados as inclui.

## Estrutura

- `lib/questions`: tipos, normalizadores (ENEM, Open Trivia DB) e o banco local de reserva
- `lib/game`: pontuação, tempo da prova, robô do duelo, estatísticas e as regras do ranking, dos apelidos e das conquistas
- `lib/server`: store (Postgres, Blob ou `.data/`, em `backends/`), criptografia, autenticação, quizzes, progresso, rodadas, ranking, turmas e desafios
- `app/api`: rotas que validam tudo no servidor

## Fora da Vercel

O site também roda em um servidor com disco próprio, como o Railway. Com `DATABASE_URL` e `QM_SECRET`, os dados vão para o Postgres e nada fica no disco. Sem elas, `QM_DATA_DIR` aponta para uma pasta em um volume (por exemplo `/data`), e a chave que cifra os registros e assina as sessões é sorteada na primeira visita e fica nessa pasta: perder a pasta é perder as contas. Só vale para uma instância por vez. `NEXT_PUBLIC_SITE_URL` é o endereço público, usado nos links e nas prévias. No Railway as páginas saem com `noindex`; em outro lugar, `QM_NOINDEX=1` faz o mesmo.
