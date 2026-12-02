# Dados do Finn Artesão

Módulo do [Foundry VTT](https://foundryvtt.com/) que adiciona sete kits de dados customizados para o
[Dice So Nice!](https://foundryvtt.com/packages/dice-so-nice). Cada kit é um *sistema* separado na
lista do Dice So Nice, então cada jogador escolhe o seu — e todos têm o conjunto completo: d4, d6,
d8, d10, d12, d20 e d100.

## Os kits

| Sistema | Personagem | Tema |
| --- | --- | --- |
| **Finn Saltão (Orelha-de-Prata)** | Finn, o bardo | Aço e latão: engrenagens, corda partida no 1 e alaúde no 20 do d20, dano de Bola de Fogo no d6 e Inspiração Bárdica no d8 |
| **Thorgar** | Guerreiro (Zaboo) | Rubi e forja |
| **Voran** | Ladino Soulknife (Ronaldo) | Ametista e lâminas psíquicas |
| **Akrov** | Monge (Leo) | Safira e contas de oração |
| **Durel** | Mago (Icaro) | Esmeralda e astrolábio |
| **Vorun** | Clérigo (Mindu) | Âmbar e runas ancestrais |
| **Mestre** | A Profecia da Cruz Branca | Obsidiana e branco-osso: a cruz pátea da seita e o dragão negro |

Na lista do Dice So Nice os kits aparecem agrupados: os cinco anões em **"Grupo dos Anões"** e o do
Mestre em **"A Profecia da Cruz Branca"**. Em todos eles o d20 traz ícones próprios nas faces
1, 5, 10, 15 e 20.

## Dependências

Este módulo **requer** que o módulo [Dice So Nice!](https://foundryvtt.com/packages/dice-so-nice)
esteja instalado e ativado no seu mundo do Foundry VTT.

## Instalação

1. No Foundry VTT, vá em **Setup > Add-on Modules > Install Module**.
2. Cole a seguinte Manifest URL no campo correspondente:

   ```
   https://github.com/RonaldoMerussi/finn-dice/releases/latest/download/module.json
   ```

3. Clique em **Install**.
4. Dentro do seu mundo, ative o módulo em **Game Settings > Manage Modules**, junto com o
   Dice So Nice!.
5. Em **Configurações > Dice So Nice > Aparência**, cada jogador escolhe o seu kit na lista de
   dados — "Finn Saltão (Orelha-de-Prata)" ou um dos cinco do "Grupo dos Anões".

## Regenerando as faces dos dados

### Kit do Finn (`assets/faces/`)

As texturas (para d6/d8/d10/d12/d20/d100 — o d4 usa apenas texto) são geradas por um script Python
com Pillow, em [`tools/gen_faces.py`](tools/gen_faces.py):

```bash
pip install pillow
python tools/gen_faces.py
```

O script aceita opcionalmente a pasta de saída como argumento (padrão `assets`). O layout visual de
cada dado (raio da engrenagem e centro vertical do conteúdo) é controlado pelas chaves `ring` e `cy`
de cada entrada do dicionário `DICE`, no topo do script.

### Kits dos anões e do Mestre (`assets/kits/<personagem>/`)

Gerados por [`tools/dicegen/gen.js`](tools/dicegen/gen.js), que renderiza SVG com
[resvg](https://github.com/yisibl/resvg-js) e usa ícones do
[game-icons.net](https://game-icons.net):

```bash
cd tools/dicegen
npm install
npm run preview   # folha de prévia com o d20 de cada kit (preview.png)
npm run build     # regenera assets/kits/<personagem>/
```

As cores, o cristal, a moldura e os ícones de cada personagem ficam no objeto `KITS`, no topo do
`gen.js`. Para regenerar só um kit: `node gen.js full ../../assets thorgar`.

Os valores de cor usados no Dice So Nice (`foreground`, `background`, `outline`, `edge`) estão
duplicados em `DWARF_KITS`, no [`scripts/finn-dice.js`](scripts/finn-dice.js) — se mudar a paleta de
um kit no `gen.js`, ajuste os dois.

## Créditos

Ícones do game-icons.net (CC BY 3.0) e a fonte New Rocker (SIL OFL) — veja
[CREDITS.md](CREDITS.md) para a atribuição completa.

## Licença

O código e as faces geradas são distribuídos sob a licença MIT — veja [LICENSE](LICENSE). Os ícones
de terceiros mantêm suas licenças originais, listadas em [CREDITS.md](CREDITS.md).
