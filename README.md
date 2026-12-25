# Daybreak · Renascer Teen

App da equipe para os eventos: cartaz, demandas, prazos e aprovação.

**Versão de teste.** Pessoas e eventos são inventados e os dados ficam só no aparelho de quem abre.

- `src/domain`: regras (datas, contagem, funções, painel). Sem tela, com testes.
- `src/data`: dados. O Firebase entra aqui na etapa 2.
- `src/features`: telas. `src/ui`: componentes e estilo.
- `src/ui/sky.ts`: a cena da abertura. `node scripts/icone.mjs` refaz os ícones a partir dela.
- `docs`: direção visual e próximas etapas.

```
npm ci
npm run dev          # abrir no computador
npm test             # regras
npm run test:visual  # uso real, acessibilidade e fotos das telas (depois de npm run build)
```

A cada envio para `main`, o GitHub testa e publica. Em Settings > Pages, escolha **GitHub Actions** uma vez.
O nome do app fica em `src/domain/brand.ts`.
