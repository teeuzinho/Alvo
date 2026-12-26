# Daybreak · Renascer Teen

App da equipe para os eventos: cartaz, demandas, prazos e aprovação.

No site publicado, a equipe entra com a conta do Google e os dados ficam no Firebase, protegidos por `firestore.rules`.
No site só entra quem a organização aprova ou convida. O exemplo com pessoas inventadas abre apenas em `localhost`, para desenvolver e testar.

- `src/domain`: regras (datas, contagem, funções, painel). Sem tela, com testes.
- `src/data`: dados. `cloud.ts` fala com o Firebase e só é baixado no site publicado; `diff.ts` manda só o que mudou.
- `src/features`: telas. `src/ui`: componentes e estilo.
- `scripts/abertura`: gera as capas de exemplo em 3D. `scripts/icone.mjs`: refaz o ícone.
- `docs`: direção visual e próximas etapas.

```
npm ci
npm run dev          # abrir no computador
npm test             # regras
npm run test:nuvem   # regras de acesso, no simulador do Firebase (pede Java 25)
npm run test:visual  # uso real, acessibilidade e fotos das telas (depois de npm run build)
```

A cada envio para `main`, o GitHub testa e publica. Em Settings > Pages, escolha **GitHub Actions** uma vez.
O nome do app fica em `src/domain/brand.ts`.

`firestore.rules` é copiado à mão no console do Firebase. O código de dono de verdade nunca entra no repositório.
Dependência `firebase`: login, banco ao vivo e funcionamento sem internet; refazer isso à mão seria maior e menos seguro.

**Arquivos no Drive:** `ponte/Code.gs` roda no Google Apps Script da conta dona da pasta e só atende quem o Firebase confirma ser da equipe. O endereço publicado fica em `src/data/drive.ts`. Mudou o script? Colar de novo e publicar como nova versão da mesma implantação.
