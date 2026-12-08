# Chapinha 3D solto no site

- `chapinha3d.src.js` é o código-fonte legível do Chapinha 3D (o mesmo boneco do vídeo, montado em código com three.js).
- O site usa a versão compactada `js/chapinha3d.js` (three.js + o Chapinha num arquivo só, ~140 KB com gzip).
- Esse arquivo só é baixado quando a pessoa liga o Chapinha ("Chapinha, aparece aqui!" ou nas configurações do Chapinha). Quem cuida disso é `PNC.chap3d` no fim de `js/chapinha.js`.

## O que ele faz
- **Cantinho:** fica no canto da tela, sem fundo, com a cabeça e os olhos seguindo o mouse (ou o dedo). Se o botão de voltar ao topo aparecer embaixo dele, ele sobe em cima do botão.
- **Tocar nele:** abre um balãozinho com Falar com ele (microfone), Conversar (abre o chat), Dar uma volta e Guardar o Chapinha.
- **Apontar:** de vez em quando (no máximo 4 vezes por visita) aponta para algo útil e fala: voltar ao topo, entrar na conta, carrinho, uma categoria ou um produto.
- **Passeio (só quando pedem):** aparece uma escada na lateral. Rolando a página, ele sobe ou desce no mesmo ritmo. Parou de rolar, ele pula nos cards e títulos e anda por cima (o card levanta, as letras do título pulam). No fim da página vai pro rodapé. Volta pro cantinho com "Chapinha, pode voltar", tocando nele ou depois de 2 minutos parado.
- **Sem 3D no aparelho:** mostra a imagem parada. **Animações reduzidas:** fica quietinho, sem passeio.

## Comandos (chat ou microfone)
"Chapinha, aparece aqui" · "vamos dar uma volta" · "pode voltar pro seu cantinho" · "some" / "se esconde"

## Para gerar de novo o js/chapinha3d.js
Precisa do three.js (r180+) em `lib/` ao lado do fonte (`three.module.js`, `three.core.js`, `RoundedBoxGeometry.js`) e do esbuild:

```
npx esbuild chapinha3d.src.js --bundle --minify --format=iife --target=es2020 --legal-comments=none --outfile=../../js/chapinha3d.js
```
(no fonte, troque os caminhos `../lib/` pelos de onde estiver o three.js)
