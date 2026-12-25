# Direção visual: o que as referências ensinam

Fonte: 3 imagens enviadas em 24/12/2026 (app de convites, conceito de convite com foto e coleção, vitrine de filmes).
Usar os princípios. Não copiar telas, marcas, fotos, pôsteres ou personagens.

1. **A foto é a tela.** Cada evento tem uma capa que ocupa o alto da tela ou o cartão inteiro.
2. **A cor nasce da foto.** O fundo é a capa desfocada e escurecida. Cada evento muda o clima do app.
3. **A foto se dissolve no conteúdo.** Desfoque progressivo embaixo, sem linha dura entre imagem e texto.
4. **Título grande e centralizado** sobre a imagem, com data e local em cinza claro logo abaixo.
5. **Cartões em leque ou carrossel.** O do centro domina e os vizinhos aparecem inclinados e cortados.
6. **Vidro fino.** Painéis translúcidos, borda de luz discreta, cantos muito arredondados.
7. **Escolha segmentada em pílula** com ícone e texto: o item ativo fica branco e sólido.
8. **Pessoas aparecem** como avatares agrupados.
9. **Poucos controles:** um botão branco principal, ícones redondos e barra flutuante.
10. **Uma ideia por tela.** O resto aparece ao rolar.

## Direção escolhida (25/12/2026)
A mesma família do Samuka Drive: fundo quente quase preto com luz de brasa, vidro, títulos enormes e muito respiro.
- Cada evento é uma **pasta de vidro** com a capa saindo de dentro. A cor da pasta e a luz da tela do evento vêm da capa (`src/ui/tone.ts`).
- Saudação pelo nome, com letras que sobem uma por uma e a cor indo do branco ao laranja. A luz muda com a hora do dia.
- Branco é a ação principal. Laranja marca destaque e link. Linhas finas separam as seções.
- Letra do sistema (SF no iPhone); Inter Tight só onde ela não existe.
- Abertura: a pasta sobe, abre, as capas saltam em leque, o nome sobe e um clarão leva ao app.
- Recusados: amanhecer visto do espaço, contagem de filme antigo, créditos com serifa, trailer e preto com verde-limão.

## Limites para manter
- Texto sobre foto precisa de contraste de 4,5:1 com qualquer capa: escurecer pela luminosidade medida.
- Desfoque pesa no celular: usar versão pequena e já desfocada da capa, com poucas camadas ao vivo.
- Animar só transformação e opacidade, com alternativa para movimento reduzido.
