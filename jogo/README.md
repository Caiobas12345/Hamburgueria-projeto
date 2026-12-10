# Pão na Chapa · Monte o hambúrguer

Jogo 3D low poly no navegador, com o visual do restaurante digital Pão na Chapa: bordô, creme, amarelo, letreiro em neon e luz quente.

## Como jogar

- Ingredientes caem sobre o balcão. Mova a tábua para pegá-los **na ordem da comanda**, de baixo para cima: pão de baixo, recheios e pão de cima.
- Pegar o ingrediente errado custa uma vida. Deixar o tempo do pedido acabar também. São 3 vidas.
- Cada acerto vale 10 pontos. A cada 5 acertos seguidos o combo sobe (×2, ×3...). Cada pedido entregue vale 50 pontos, mais um bônus pelo tempo que sobrou.
- A cada pedido o nível sobe: os hambúrgueres ficam maiores e os ingredientes caem mais rápido.
- **Ajuda ligada:** um anel amarelo marca o ingrediente que você precisa pegar agora.

**Controles:** mouse ou dedo movem a tábua · ← → ou A D também · P ou Esc pausam · M liga e desliga o som · Enter começa.

## Como abrir

Abra o `index.html` com dois cliques. A página precisa de internet, porque o Three.js e o GSAP vêm do CDN jsDelivr.

## Estrutura

```
jogo/
  index.html     a página: telas, placar, comanda e carregamento do Three.js e do GSAP
  css/style.css  visual da interface (mesma identidade do restaurante digital)
  js/jogo.js     cenário 3D, ingredientes low poly, regras, sons sintetizados e laço do jogo
```

Não há modelos, texturas nem áudios para baixar. Tudo é desenhado com formas do Three.js e com textos feitos em canvas. O recorde fica salvo no navegador (`localStorage`).
