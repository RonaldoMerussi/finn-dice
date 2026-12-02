# Créditos

## Ícones das faces (Grupo dos Anões e A Profecia da Cruz Branca)

Ícones de [game-icons.net](https://game-icons.net), licenciados sob
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
Autores dos ícones usados: Lorc, Delapouite, Skoll e demais colaboradores do game-icons.net
(a autoria de cada ícone está na página dele no site).

Ícones usados: cracked-shield, viking-shield, fire-gem, anvil-impact, thor-hammer,
cracked-mask, blindfold, cut-diamond, yin-yang, meditation,
broken-skull, rune-stone, crystal-growth, spectre, imperial-crown,
burning-book, lantern-flame, emerald, orbital, pointy-hat,
brain-leak, telepathy, floating-crystal, teleport, flying-dagger,
bleeding-eye, templar-shield, scroll-unfurled, claw-slashes, spiked-dragon-head.

Os ícones foram recoloridos (gradiente, contorno e brilho) para as faces dos dados.

## Fonte dos números

[New Rocker](https://fonts.google.com/specimen/New+Rocker), de Impallari Type,
licenciada sob a SIL Open Font License 1.1 (`tools/dicegen/fonts/OFL.txt`).

## Gerador

`tools/dicegen/gen.js` gera as faces (cor e relevo) com
[@resvg/resvg-js](https://github.com/yisibl/resvg-js) e
[@iconify-json/game-icons](https://www.npmjs.com/package/@iconify-json/game-icons).

    cd tools/dicegen
    npm install
    npm run preview   # folha de prévia do d20 de cada kit
    npm run build     # regenera assets/kits/<personagem>/
