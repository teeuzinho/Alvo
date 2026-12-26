# Etapas

1. **Telas** (feita): cartaz, agenda, demandas, aprovação por evento, painel, abertura e convite por link.
2. **Login e dados** (feita): conta Google, convites de uso único e dados compartilhados.
3. **Arquivos do Drive** (código pronto; falta publicar a ponte e colar o endereço): uma pasta por evento, envio pelo app e referências em vídeo ou foto.
4. **Estúdio** (feita; precisa das regras novas no Firebase): prévia do post, aprovação arrastando, observações, pacote de comunicação e planilhas com exportação.
5. **Equipe de mídia** (feita; precisa das regras novas): registro da equipe, escala por evento, convite próprio e demanda avulsa.
6. **Avisos no celular**: só para quem produz e quem pede demandas.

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

## Equipe de mídia
- Dois lados: a organização (produz, pede, aprova, acompanha) e a equipe (`equipe`), que só lê eventos, capas, nomes da equipe e escalas definidas. As regras do banco barram o resto.
- O convite da equipe é um link só para o grupo (`#equipe=`), vale 90 dias, pode ser trocado ou desligado e nunca dá outra função.
- Na primeira entrada a pessoa toca no próprio nome; isso liga a conta ao registro uma vez só.
- Demanda avulsa tem `eventId` vazio e só pode ser arte ou vídeo. Quem aprova fica em `approver`.
- Material é link do Drive. Não há anexo dentro do app, por decisão da equipe.
