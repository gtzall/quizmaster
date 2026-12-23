# QuizMaster

Plataforma de estudo com questões reais do ENEM (2009 a 2023, via [enem.dev](https://enem.dev)), treino rápido, modo estudo, duelo contra um robô e quizzes criados pelos usuários. TCC de Gustavo Almeida.

## Rodar

```bash
npm install
npm run dev        # http://localhost:3000
npm run verify     # typecheck, lint, testes e build
npm run check:cabecas -- http://localhost:3000/ranking   # nenhuma cabeça cortada, em nove tamanhos (abre um navegador)
```

Sem `BLOB_READ_WRITE_TOKEN`, contas, progresso e quizzes ficam em `.data/` (ignorado pelo git). Com o token, vão para um Vercel Blob privado, sempre criptografados (AES-256-GCM, chave derivada por HKDF do token).

## Admin

Existe um único administrador. Na primeira visita a `/admin` aparece "Criar administrador", que pede o valor da variável `ADMIN_SETUP_CODE`. Em produção, sem essa variável, a criação fica fechada. Depois de criado, a tela some para sempre e `/admin` pede login.

## Competição

- **Pontos:** 10 por questão certa. A rodada sai do servidor sem gabarito, junto de um bilhete cifrado; cada resposta é conferida em `/api/rodadas/conferir` e a rodada fecha em `/api/rodadas/entregar`. O navegador nunca envia pontuação. Vale a primeira resposta de cada questão, cada questão pontua uma vez por semana, até 200 por dia, e ninguém pontua mais rápido que uma questão a cada 3 segundos. Uma resposta que o servidor já mostrou nesta semana àquela conta ou àquele navegador não pontua de novo, e a revisão (questões escolhidas) nunca pontua. O gabarito do ENEM é público e dá para usar dois aparelhos, então nada disso impede alguém de consultar a prova em outra aba.
- **Ranking:** semana (de segunda a domingo), mês e ano no fuso de São Paulo. Cada pessoa tem um registro só, com os pontos por dia; o ranking é calculado a partir deles e guardado por até 5 minutos. A gravação confere o ETag do Blob e refaz a conta se outra requisição gravou antes.
- **Robôs:** com menos de 8 pessoas, os três robôs do duelo (Tilt, Chip e Titã) completam o ranking, marcados como robôs. Fazem 10 questões por dia com a pontaria que têm no duelo.
- **Turmas:** código de 10 caracteres sorteado, até 45 pessoas. O nome sai de uma lista pronta.
- **Desafios:** o link repete as mesmas questões por 60 dias e não vale pontos.
- **Texto entre usuários:** só o apelido, que passa por filtro. O resto é escolhido de listas.

## Explicações

O INEP divulga só o gabarito. Quarenta questões reais têm explicação escrita para o site, em `lib/questions/explicadas.json`, junto do enunciado: os passos até a certa e um motivo para cada alternativa errada. Quem erra lê sobre a que marcou. Nada é gerado na hora.

Em `/admin/explicacoes` o administrador lê uma por uma, edita ou esconde. A versão dele fica no armazenamento e vale mais que a do arquivo. **Em produção, o aluno só vê explicação que já foi lida**; se o texto mudar depois, ela volta para a fila. Nas outras aparece que o INEP divulga só o gabarito.

## Conta

O site não envia e-mail. No cadastro a pessoa recebe seis códigos de recuperação, mostrados uma vez e guardados só em hash; `/recuperar` troca um código por uma senha nova. Em `/conta` dá para gerar outros, baixar os próprios dados e apagar a conta.

## A turma

Oito personagens (`components/cast/turma.ts`) e três robôs (`robos.ts`), desenhados em SVG. Cada um tem duas camadas, ombros e cabeça, e o CSS move olhos, sobrancelhas, boca e cabeça conforme o estado. Para trocar um desenho, basta mudar a entrada dele: o resto do site só conhece o `id`. Em desenvolvimento, `/elenco` mostra todos (`?quem=bruxa` abre os estados de um, `?figuras=1` as conquistas).

## Nada se perde

A rodada fica guardada no navegador a cada resposta: atualizar a página, perder a conexão ou criar a conta no fim não apaga nada. A questão errada volta em 1, 3 e 7 dias em `/revisao`, com ou sem conta.

## Estrutura

- `lib/questions`: tipos, normalizadores (ENEM, Open Trivia DB) e o banco local de reserva
- `lib/game`: pontuação, tempo da prova, robô do duelo, estatísticas e as regras do ranking, dos apelidos e das conquistas
- `lib/server`: store (Blob ou `.data/`), criptografia, autenticação, quizzes, progresso, rodadas, ranking, turmas e desafios
- `app/api`: rotas que validam tudo no servidor
