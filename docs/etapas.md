# Etapas

1. **Telas** (feita): cartaz, agenda, demandas, aprovação por evento, painel, abertura e convite por link.
2. **Login e dados** (feita): conta Google, convites de uso único e dados compartilhados.
3. **Arquivos do Drive** (código pronto; falta publicar a ponte e colar o endereço): uma pasta por evento, envio pelo app e referências em vídeo ou foto.
4. **Estúdio** (feita; precisa das regras novas no Firebase): prévia do post, aprovação arrastando, observações, pacote de comunicação e planilhas com exportação.
5. **Time** (feita; precisa das regras novas): cadastro com aprovação, escala por evento, presença e demanda avulsa.
6. **Avisos** (feita; precisa do segredo `FIREBASE_KEY` no GitHub): lembrete um dia antes e no dia, e agenda do celular.

## Convite
- Quem administra escolhe nome e função; o servidor guarda isso em um código aleatório de uso único, com validade.
- O link leva só o código. A pessoa abre, entra com a conta Google e o convite fica preso a essa conta.
- A função é conferida nas regras do banco, nunca no que veio pelo link. Convite não cria administrador.

## Referências
No banco, a arte e as referências ficam no campo `link`, separadas por espaço (`src/domain/refs.ts`), para não mudar as regras. Quando as regras forem trocadas por outro motivo, vale separar em um campo próprio.

## Estúdio
- As imagens da prévia ficam na coleção `arts`, uma por documento, reduzidas no aparelho. Vídeo guarda só um quadro.
- Sem as regras novas publicadas, o app segue funcionando e esconde o que depende delas (`useExtras`).
- A decisão de aprovar só é gravada depois de 5 segundos, para dar tempo de desfazer.
- O `.xlsx` é montado em `src/domain/xlsx.ts`, sem biblioteca: são poucos recursos do formato e o arquivo nasce no aparelho.

## Time
- Dois lados: a organização (produz, pede, aprova, acompanha) e o time (`equipe`), que só lê eventos, capas, nomes do time, escalas definidas e as próprias respostas. As regras do banco barram o resto.
- Duas funções: Mídia e Fotografia. Em cada escala a pessoa fica com edição, captação ou carrossel.
- Cadastro aberto no próprio endereço do site: a pessoa entra com o Google, coloca o nome e espera. Só quem administra aprova, e pode fechar o cadastro (`setup/signup`). O e-mail só aparece para quem administra e some depois da decisão.
- Presença (`answers`): cada um responde por si. A resposta vale para aquele dia; se a data do evento mudar, precisa responder de novo.
- Demanda avulsa tem `eventId` vazio e só pode ser arte ou vídeo. Quem aprova fica em `approver`.
- Material é link do Drive. Não há anexo dentro do app, por decisão da equipe.

## Avisos
- Quem envia é `scripts/avisos.mjs`, no GitHub Actions, a cada meia hora das 7h às 21h30. Não há servidor. O GitHub pode atrasar horas, por isso cada aviso tem uma janela larga e a agenda do celular é o reforço.
- Quem decide é `scripts/lembretes.ts`: um dia antes (a partir das 10h), no dia (a partir das 8h ou antes, conforme a chegada) e as demandas do dia para quem produz. Quem respondeu "não posso" não recebe.
- Um segredo só, `FIREBASE_KEY` (chave de conta de serviço). A chave dos avisos nasce dele, e o publicar coloca no site apenas a parte pública. O registro das execuções é público: nunca imprimir nomes nem eventos.
- Cada aparelho fica em `devices`, legível só pela própria pessoa. A coleção `sent` evita aviso repetido e é fechada para o app.
- Dependência nova: `web-push`, só no envio. Ela cifra a mensagem no padrão dos navegadores; escrever isso à mão seria risco sem ganho.
- No iPhone, aviso só chega com o app na Tela de Início. Com ele instalado, arquivo não baixa, então a agenda abre pelo Safari em `#agenda=`.
