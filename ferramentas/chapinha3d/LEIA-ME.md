# Chapinha 3D solto no site

- `chapinha3d.src.js` é o código-fonte legível do Chapinha 3D (o mesmo boneco do vídeo, montado em código com three.js).
- O site usa a versão compactada `js/chapinha3d.js` (three.js + o Chapinha num arquivo só, ~140 KB com gzip).
- Esse arquivo só é baixado quando a pessoa liga o Chapinha ("Chapinha, aparece aqui!" ou nas configurações do Chapinha). Quem cuida disso é `PNC.chap3d` no fim de `js/chapinha.js`.

## O que ele faz
- **Cantinho:** fica no canto da tela, sem fundo, com a cabeça e os olhos seguindo o mouse (ou o dedo). Se o botão de voltar ao topo aparecer embaixo dele, ele sobe em cima do botão.
- **Tocar nele:** abre um balãozinho com Falar com ele (microfone), Conversar (abre o chat), Dar uma volta e Guardar o Chapinha.
- **Apontar:** de vez em quando (no máximo 4 vezes por visita) aponta para algo útil e fala: voltar ao topo, entrar na conta, carrinho, uma categoria ou um produto.
- **Passeio (só quando pedem):** aparece uma escada na lateral. Rolando a página, ele sobe ou desce no mesmo ritmo. Parou de rolar, ele pula nos cards e títulos e anda por cima (o card levanta, as letras do título pulam). No fim da página vai pro rodapé. Volta pro cantinho com "Chapinha, pode voltar", tocando nele ou depois de 2 minutos parado.
- **Reações:** comemora quando alguém adiciona ao carrinho; no tema escuro boceja e põe a touca de dormir (no claro se espreguiça); comemora quando clicam no que ele apontou; cutucou 4 vezes seguidas, fica tonto e o chapéu gira.
- **Arrastar e soltar:** dá pra pegar ele pelo chapéu (mouse ou dedo) e soltar; ele cai, quica e fica em cima do card ou título onde caiu (acompanha a rolagem). "Voltar pro cantinho" no balão traz ele de volta.
- **Acompanha o pedido** (página do pedido, evento `pnc:pedido` do app.js): esperando (bate o pé), preparando (espátula e chapinha com a carne virando), pronto (sacola), saiu para entrega (capacete e motinha indo e voltando), entregue (comemora), cancelado (triste).
- **Monta o lanche** (janela do produto, evento `pnc:produto-aberto`): fica maior em cima da foto e monta o hambúrguer camada por camada (pão, carnes, queijo, bacon, ovo, cebola, tomate, alface). Marcou um adicional, a camada cai em cima; tirou um ingrediente, ela sai.
- **Roupa especial (só quando a pessoa escolhe):** nas configurações do Chapinha (Roupa do Chapinha) ou falando "Chapinha, modo Natal" / "modo festa" / "camisa do Brasil" / "volta ao normal". Natal = gorro de Papai Noel, festa = chapéu de festa, Brasil = camisa amarela e verde. Fica salvo no aparelho.
- **Chuva:** consulta a previsão da cidade da loja (Open-Meteo, grátis e sem chave; não pede a localização de ninguém). Chovendo, ele aparece de guarda-chuva e fala "Dia de chuva pede hambúrguer em casa!". Cidade em `CIDADE_LOJA`.
- **Carrinho esperando:** se a pessoa volta depois de 20 minutos e tem item no carrinho, ele aponta pro carrinho.
- **Esconde-esconde:** de vez em quando (no máximo 2 vezes por visita) ele se esconde atrás de um card, só com a pontinha do chapéu aparecendo; quem clicar ganha um elogio. Para dar um cupom, coloque o código em `cupomEsconde` no fim de `js/chapinha.js` (o cupom precisa existir no painel).
- **Primeiro pedido:** confete na página do pedido. **Avaliação:** depois da entrega ele aponta pras estrelas e reage à nota (comemora, joinha ou fica triste).
- **Sem 3D no aparelho:** mostra a imagem parada. **Animações reduzidas:** fica quietinho, sem passeio.

## Comandos (chat ou microfone)
"Chapinha, aparece aqui" · "vamos dar uma volta" · "pode voltar pro seu cantinho" · "some" / "se esconde"

## Para gerar de novo o js/chapinha3d.js
Precisa do three.js (r180+) em `lib/` ao lado do fonte (`three.module.js`, `three.core.js`, `RoundedBoxGeometry.js`) e do esbuild:

```
npx esbuild chapinha3d.src.js --bundle --minify --format=iife --target=es2020 --legal-comments=none --outfile=../../js/chapinha3d.js
```
(no fonte, troque os caminhos `../lib/` pelos de onde estiver o three.js)
