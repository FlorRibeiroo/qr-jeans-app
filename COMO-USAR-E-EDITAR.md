# App da QR Jeans: como usar e editar

Este app é um **PWA** (aplicativo da web). Na prática:

- A cliente toca no link da bio do Instagram e o app abre no celular ou no computador, sem baixar nada.
- Se ela quiser, toca em **Instalar app** e a QR Jeans fica na tela inicial, com o ícone da loja, igual a um aplicativo.
- Não precisa de Play Store nem App Store, então **não tem taxa de loja de apps**.
- A compra é fechada pelo **WhatsApp da loja**: o pedido chega pronto, com peças, nome, entrega e forma de pagamento.

## O que tem na pasta

| Arquivo ou pasta | Para que serve |
|---|---|
| `produtos.js` | **O único arquivo do dia a dia.** Peças, preços, WhatsApp, endereço. |
| `img/produtos/` | Fotos das peças (`.jpg`). |
| `videos/` | Vídeos das peças (`.mp4`) e a capa de cada vídeo (`.jpg` com o mesmo nome). |
| `img/logo.png` e `img/icone-*.png` | Logo e ícones do app. |
| `index.html` | A estrutura da página (textos fixos, como "Como comprar"). |
| `estilo.css` | Cores e visual. As cores da marca estão nas primeiras linhas. |
| `app.js` | O funcionamento (sacola, vídeos, Pix, instalar). Não precisa mexer. |
| `qrcode.js` | Desenha o QR Code do Pix (biblioteca gratuita, licença MIT). |
| `sw.js` | Faz o app abrir rápido e funcionar com internet fraca. |
| `manifest.webmanifest` | Nome e ícone do app quando instalado. |

## Como ver o app no seu computador (Debian)

1. Abra o Terminal dentro da pasta `qr-jeans-app`.
2. Rode: `python3 -m http.server 8000`
3. Abra o navegador em `http://localhost:8000`
4. Para parar, volte ao Terminal e aperte `Ctrl + C`.

(Abrir o `index.html` com dois cliques também mostra a loja, mas o "Instalar app" só funciona com o passo acima ou já publicado.)

## Tarefas do dia a dia (tudo em `produtos.js`)

**Mudar um preço:** troque o número em `preco`. Use ponto, não vírgula: `189.99`.

**Peça sem preço definido:** deixe `preco: null`. Aparece "Consulte o preço" e a cliente pergunta no WhatsApp.

**Peça esgotada:** `esgotado: true`. Ela continua aparecendo, com a faixa "Esgotado".

**Tirar uma peça do app sem apagar:** `oculto: true`.

**Adicionar uma peça nova:**
1. Coloque as fotos em `img/produtos/` com nomes simples, sem espaço nem acento. Ex.: `vestido-rosa-1.jpg`, `vestido-rosa-2.jpg`.
2. Se tiver vídeo, coloque em `videos/` (ex.: `vestido-rosa.mp4`) e uma foto de capa com o mesmo nome (`vestido-rosa.jpg`).
3. Em `produtos.js`, copie um bloco inteiro, de `{` até `},`, cole antes do `];` final e troque os dados.
4. Fotos em pé (retrato) ficam melhor. Tamanho bom: até 900 x 1200 pixels.

**Endereço da loja:** preencha `endereco` e `horario`. A caixa "Loja física" aparece sozinha.

**Pix no app:** preencha `pixChave`, `pixNome` (nome do titular como está no banco) e `pixCidade`. Na sacola aparecem o QR Code e o "Pix copia e cola" já com o valor das peças. Sem taxa. A loja confere o pagamento no banco e a cliente manda o comprovante no WhatsApp.

**Cartão (Mercado Pago):** cole em `linkCartao` o link de pagamento de R$ 189,99. O botão aparece quando a sacola tem uma peça só. Com mais peças, a loja manda pelo WhatsApp um link com o total (no app do Mercado Pago: **Cobrar com link**, coloca o valor e copia o link).

**Frete pelos Correios:** a cliente escolhe "Enviar pelos Correios", coloca o CEP e o endereço, e o app mostra o CEP da loja (`cepLoja`) e o botão para simular o frete no site dos Correios. A loja confirma o valor no WhatsApp.

**Pagar direto no site (Nuvemshop):** quando o Nuvem Pago estiver com banco e Pix, mude `nuvemshopAtiva` para `true`. Aparece o botão "Pagar no site" nas peças com preço.

**Depois de qualquer mudança:** abra `sw.js` e aumente a versão (ex.: `'qr-v2'` vira `'qr-v3'`). Assim quem já instalou recebe a novidade.

## Mudar as cores

No começo de `estilo.css`:

```css
--preto:#0f0f10; --dourado:#b08a3e;
```

## Publicar de graça

O app é só um conjunto de arquivos, então qualquer hospedagem de site estático serve, sem mensalidade:

- **GitHub Pages:** o endereço fica `florribeiroo.github.io/qr-jeans-app`. Para atualizar, é só mandar os arquivos novos para o repositório.
- **Netlify Drop** (app.netlify.com/drop): arrasta a pasta para a página e pronto. Bom para quem não quer usar o GitHub.
- **Domínio próprio:** dá para ligar `qrjeans.com.br` (registro.br, cerca de R$ 40 por ano) em qualquer uma das duas.

Depois de publicado, é só colocar o link na bio do Instagram.

## O que ainda precisa de confirmação

- Preço das 11 peças novas (estão como "Consulte o preço").
- Nomes das peças novas (foram dados por mim a partir dos vídeos).
- Se os nomes das duas peças brancas antigas estão trocados.
- O **vestido de franjas nude** está oculto: o vídeo foi gravado em outro lugar e com outra modelo. Confirme se é peça da loja antes de mostrar (`oculto: false`).
- Logo oficial em boa qualidade (o atual tem só 240 pixels, por isso o ícone do app fica um pouco borrado).
