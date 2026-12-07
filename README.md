# QuizMaster

Plataforma de quizzes para estudar e se preparar para provas. Trabalho de conclusão de curso (TCC).

Site: https://tcc-2-0-ten.vercel.app

## O que tem

- Mais de 55 questões em mais de 20 temas, com níveis de dificuldade até "muito difícil"
- Modo Estudos: escolha de tema, dificuldade, quantidade de questões e tempo, com cronômetro e relatório no fim da sessão
- Feedback a cada resposta, estatísticas de desempenho e conquistas por categoria e raridade
- Sete temas visuais
- Interface responsiva e instalável como PWA

## Stack

- Next.js 15, React 19 e TypeScript
- Tailwind CSS, Radix UI e Framer Motion
- React Context e LocalStorage para o estado, Zod para validação
- Jest, ESLint, Prettier e Husky

## Rodando localmente

Requer Node.js 18 ou superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Outros comandos: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`.

## Estrutura

```
app/          rotas (quiz, modo estudos, ranking, conquistas, estatísticas, perfil, login)
components/   interface
contexts/     estado global
hooks/ lib/ types/
```
