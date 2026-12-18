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
| `admin.html`, `admin.js`, `admin.css` | O painel da loja (login, peças, fotos e vendas). |
| `config-supabase.js` | Ligação com o banco de dados (URL e chave pública). |
| `supabase/` | Os 3 arquivos SQL para criar o banco. |
| `qrcode.js` | Desenha o QR Code do Pix (biblioteca gratuita, licença MIT). |
| `sw.js` | Faz o app abrir rápido e funcionar com internet fraca. |
| `manifest.webmanifest` | Nome e ícone do app quando instalado. |

## Como ver o app no seu computador (Debian)

1. Abra o Terminal dentro da pasta `qr-jeans-app`.
2. Rode: `python3 -m http.server 8000`
3. Abra o navegador em `http://localhost:8000`
4. Para parar, volte ao Terminal e aperte `Ctrl + C`.

(Abrir o `index.html` com dois cliques também mostra a loja, mas o "Instalar app" só funciona com o passo acima ou já publicado.)

## Painel da loja (para a sua mãe, sem programação)

Depois de configurado, a sua mãe entra em **florribeiroo.github.io/qr-jeans-app/admin.html** (ou no link "Área da loja", no rodapé do app) com e-mail e senha. Lá ela:

- **Peças:** muda preço, nome, descrição e categoria; sobe fotos pela galeria ou pela câmera do celular; escolhe a foto de capa; marca como esgotada ou esconde da loja; cria peça nova.
- **Vendas:** vê todos os pedidos feitos no app, marca como pago, enviado ou entregue, lança as vendas da loja física e vê o total do mês, as peças vendidas e um resumo dos últimos 12 meses. Também baixa a planilha do mês (abre no Excel ou no Google Planilhas).

Tudo o que ela muda aparece na loja na hora. Dica: no celular dela, abra o painel e use "Adicionar à tela inicial".

### Como ligar o painel (uma vez só, uns 15 minutos)

O painel usa o **Supabase**, um serviço com plano gratuito que guarda as peças, as fotos, os pedidos e o login. Os nomes dos menus podem mudar um pouco.

1. Entre em **supabase.com**, clique em **Start your project** e entre com o seu GitHub.
2. Clique em **New project**. Nome: `qr-jeans`. Crie uma senha do banco e guarde-a. Região: **South America (São Paulo)**. Clique em **Create new project** e espere uns 2 minutos.
3. No menu da esquerda, abra o **SQL Editor**. Clique em **New query**, cole todo o conteúdo do arquivo `supabase/1-banco-de-dados.sql` e clique em **Run**. Depois faça o mesmo com `supabase/2-pecas-atuais.sql`, que copia as peças que já estão no app.
4. Em **Authentication → Sign In / Providers**, confira se **Email** está ligado (ele já vem ligado). É ele que permite entrar com e-mail e senha. Depois, em **Authentication → Users**, clique em **Add user → Create new user**. Coloque o e-mail e uma senha da sua mãe e marque **Auto Confirm User**.
5. Volte ao **SQL Editor**, cole o arquivo `supabase/3-dar-acesso-ao-painel.sql`, troque o e-mail de exemplo pelo e-mail dela e clique em **Run**. Repita esse passo com o seu e-mail se você também quiser acesso.
6. Em **Authentication → Sign In / Providers** (ou Settings), **desligue** a opção **Allow new users to sign up**. Assim ninguém cria conta sozinho.
7. Em **Authentication → URL Configuration**, coloque em **Site URL**: `https://florribeiroo.github.io/qr-jeans-app/admin.html`. Isso faz o "Esqueci minha senha" funcionar.
8. Clique em **Connect** (ou em **Project Settings → API**) e copie a **Project URL** e a chave **anon / publishable**. No GitHub, abra o arquivo `config-supabase.js`, clique no lápis ✏️, cole os dois valores entre as aspas e clique em **Commit changes**.

Pronto! Em 1 ou 2 minutos a loja passa a ler as peças do banco, e cada pedido feito no app aparece no painel.

**Segurança:** as regras do banco deixam a cliente só ver as peças e criar um pedido. Ver vendas, mudar preço e subir foto só é possível com o login de quem está na lista de administradoras. Nunca cole no app a chave `service_role` ou `secret`.

**Limites do plano gratuito:** 500 MB de banco de dados e 1 GB de fotos, o que dá para centenas de peças. O projeto é **pausado depois de 1 semana sem nenhum acesso**. Se isso acontecer, entre no supabase.com e clique em **Restore**. Enquanto o banco estiver pausado, a loja mostra as peças do arquivo `produtos.js`.

## Tarefas do dia a dia sem o painel (em `produtos.js`)

Enquanto o painel não estiver ligado, as peças vêm deste arquivo. Depois de ligado, use o painel para as peças. O `produtos.js` continua guardando o WhatsApp, o Pix, o link do cartão e o CEP.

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

## Acessibilidade

- **Botão "Aa"** (canto de baixo, à esquerda): letra maior ou menor, alto contraste (fundo preto e amarelo), destacar links e **ouvir a tela em voz alta**. A escolha fica guardada no aparelho da cliente.
- **Libras**: o botão azul do **VLibras** (ferramenta oficial e gratuita do governo federal) aparece no canto direito. A pessoa toca nele e depois em qualquer texto para ver a tradução por um avatar.
- **Na peça**: botão "🔊 Ouvir a descrição" lê nome, preço, tamanho e descrição.
- **Na sacola**: "Como prefere ser atendida?" (só mensagem escrita, áudio ou ligação). A escolha vai na mensagem do WhatsApp e fica salva no pedido.
- Para leitores de tela (TalkBack no Android, VoiceOver no iPhone): todas as fotos têm o nome da peça como descrição e os botões têm nome.

## Nossa história, missão, visão e valores

Os textos ficam no `index.html`, na parte `<section class="sec historia" id="historia">`. Para mudar uma frase, edite o texto entre as marcas `<p>` e `</p>` (ou `<li>` e `</li>` nos valores), salve e envie para o GitHub.

## Dados de entrega (sem cadastro com senha)

- A cliente digita o **CEP** e rua, bairro, cidade e estado aparecem sozinhos (serviço gratuito ViaCEP). Ela completa número e complemento. CPF é opcional e é conferido antes de enviar.
- **"Lembrar meus dados neste aparelho"**: na próxima compra tudo já vem preenchido. O CPF nunca fica guardado no aparelho. Há um botão para apagar os dados.
- No painel, cada pedido com entrega tem o botão **"Copiar para a etiqueta"** (nome, endereço, CEP e CPF prontos para colar). A planilha CSV agora traz endereço e observações.

## Notinha e Declaração dos Correios

- Aba **Notinha** do painel: nome, razão social, CNPJ, endereço, política de troca e mensagem. Preencha uma vez e salve (rode antes o arquivo `supabase/4-dados-da-notinha.sql`, já rodado em 18/12/2026).
- Em **Vendas**, cada pedido tem **🧾 Imprimir notinha** (recibo para ir dentro do pacote) e, se for pelos Correios, **📄 Declaração dos Correios** (já preenchida, é só imprimir, pesar e assinar). Os dois abrem uma página com o botão "Imprimir ou salvar PDF".
- A notinha é um recibo de venda, não é nota fiscal.

## Avaliações e depoimentos

- Na loja, a seção **"Quem veste QR"** tem o botão **"★ Deixar minha avaliação"** (estrelas, nome, cidade, peça e depoimento).
- Toda avaliação chega **escondida**. No painel, aba **Avaliações** (com uma bolinha vermelha quando há novas), toque em **Aprovar** para aparecer na loja, ou em **Esconder** / **Apagar**.
- Na loja aparece só o primeiro nome. Tabela criada pelo arquivo `supabase/5-avaliacoes.sql` (já rodado em 18/12/2026).
