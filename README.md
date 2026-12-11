# QuizMaster

Plataforma de estudo com questões reais do ENEM (2009 a 2023, via [enem.dev](https://enem.dev)), treino rápido, modo estudo, duelo contra um robô e quizzes criados pelos usuários. TCC de Gustavo Almeida.

## Rodar

```bash
npm install
npm run dev        # http://localhost:3000
npm run verify     # typecheck, lint, testes e build
```

Sem `BLOB_READ_WRITE_TOKEN`, contas, progresso e quizzes ficam em `.data/` (ignorado pelo git). Com o token, vão para um Vercel Blob privado, sempre criptografados (AES-256-GCM, chave derivada por HKDF do token).

## Admin

Existe um único administrador. Na primeira visita a `/admin` aparece "Criar administrador"; depois disso a tela de criação fecha para sempre e `/admin` pede login.

## Estrutura

- `lib/questions`: tipos, normalizadores (ENEM, Open Trivia DB) e o banco local de reserva
- `lib/game`: pontuação, tempo da prova, robô do duelo e estatísticas
- `lib/server`: store (Blob ou `.data/`), criptografia, autenticação, quizzes e progresso
- `app/api`: rotas que validam tudo no servidor
