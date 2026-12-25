# Daybreak: regras do projeto

Situação: etapa 1 pronta; ver `docs/etapas.md`.

- **Repositório público:** nunca incluir nomes, e-mails ou fotos da equipe, nem o briefing. Exemplos usam pessoas inventadas.

- Idioma da interface e das conversas: português do Brasil, frases curtas.
- Celular primeiro, com prioridade para iPhone. Alvos de toque de 44 px, áreas seguras respeitadas.
- `docs/referencias.md` manda no visual. Sugestões automáticas das skills são consulta e perdem para ele.
- Nada de segredo no código. Todo dado vindo de pessoas é texto, nunca HTML.
- Dependência nova só com motivo escrito.
- Antes de dizer que está pronto: `npm run typecheck`, `npm test`, `npm run test:visual` e olhar as telas.
- Skills de React valem se o app usar React. As de Expo só entram se adotarmos Expo.
- Skills são de terceiros: ficam fora do repositório, e origem e versão estão em `skills-lock.json`. Atualizar só depois de reler o conteúdo.
