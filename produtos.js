/* =====================================================================
   QR JEANS · ARQUIVO DE PRODUTOS E CONFIGURAÇÕES
   ---------------------------------------------------------------------
   Este é o ÚNICO arquivo que você precisa mexer no dia a dia.
   - Para mudar um preço: troque o número em "preco" (use ponto, ex.: 189.99).
   - Peça esgotada: mude "esgotado" para true (ela aparece como Esgotada).
   - Para tirar uma peça do app sem apagar: mude "oculto" para true.
   - Preço ainda não definido: deixe preco: null (aparece "Consulte o preço").
   - Vídeos ficam na pasta videos/ (formato .mp4).
   - Para adicionar uma peça: copie um bloco { ... }, cole no final da
     lista e troque os dados. As fotos ficam na pasta img/produtos/.
   Cuidado com as vírgulas entre os blocos e com as aspas.
   ===================================================================== */

const LOJA = {
  nome: 'Espaço QR',
  frase: 'Vestindo você. Do seu jeito.',
  whatsapp: '5581996711932',            // só números: 55 + DDD + número
  whatsappTexto: '(81) 99671-1932',
  instagram: 'espacoqr',
  // Endereço e horário para retirada. Deixe '' (vazio) enquanto não tiver.
  endereco: '',
  horario: '',
  // ---------- PAGAMENTO ----------
  // Pix: preencha os três campos abaixo e o app passa a mostrar o QR Code
  // e o "Pix copia e cola" com o valor da sacola. Enquanto estiver vazio,
  // o Pix é combinado pelo WhatsApp.
  pixChave: '',          // a chave Pix (CPF, CNPJ, e-mail, celular com +55, ou chave aleatória)
  pixNome: '',           // nome do titular da conta, como está no banco (até 25 letras)
  pixCidade: '',         // cidade da conta, sem acento (ex.: JABOATAO)
  // Cartão: cole aqui o link de pagamento do Mercado Pago (de R$ 189,99).
  // Enquanto estiver vazio, a loja manda o link pelo WhatsApp.
  linkCartao: '',
  // ---------- FRETE (Correios) ----------
  cepLoja: '54250-580',
  linkFreteCorreios: 'https://www.correios.com.br/enviar/encomendas/links-do-precos-e-prazos/simulador-precos-e-prazos-nacionais',
  // Loja da Nuvemshop (pagamento direto no site com Pix e cartão).
  // Quando o Nuvem Pago estiver pronto, mude para true: aparece o botão
  // "Pagar no site" em cada peça.
  nuvemshopAtiva: false,
  nuvemshopLink: 'https://qrjeans2.lojavirtualnuvem.com.br',
};

const PRODUTOS = [
  {
    id: 'vestido-vinho-franzido',
    nome: 'Vestido vinho franzido',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: 'Festas',
    descricao: 'Vestido curto em tecido franzido, decote degagê e alças finas. Modela o corpo e é perfeito para as festas de fim de ano.',
    fotos: ['vestido-vinho-franzido-1.jpg', 'vestido-vinho-franzido-2.jpg', 'vestido-vinho-franzido-3.jpg'],
    videos: ['vestido-vinho-franzido.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-vermelho-capa-de-tule',
    nome: 'Vestido vermelho com capa de tule',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: 'Festas',
    descricao: 'Vestido franzido com capa em tule que cai pelo ombro, para um look de festa elegante.',
    fotos: ['vestido-vermelho-capa-de-tule-1.jpg', 'vestido-vermelho-capa-de-tule-2.jpg', 'vestido-vermelho-capa-de-tule-3.jpg'],
    videos: [],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-vermelho-pregueado',
    nome: 'Vestido vermelho pregueado',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: '',
    descricao: 'Pregas no busto, cintura marcada e saia em camadas. Leve e cheio de movimento.',
    fotos: ['vestido-vermelho-pregueado-1.jpg', 'vestido-vermelho-pregueado-2.jpg', 'vestido-vermelho-pregueado-3.jpg'],
    videos: ['vestido-vermelho-pregueado.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-frente-unica-vermelho',
    nome: 'Vestido frente única vermelho',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: '',
    descricao: 'Frente única com detalhe dourado na gola e saia de babado.',
    fotos: ['vestido-frente-unica-vermelho-1.jpg'],
    videos: [],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'conjunto-vermelho-com-botoes',
    nome: 'Conjunto vermelho com botões',
    categoria: 'Conjuntos',
    preco: 189.99,
    selo: 'Novidade',
    descricao: 'Corpete com botões dourados e saia com bolsos e argolas. Dá para usar as peças juntas ou separadas.',
    fotos: ['conjunto-vermelho-com-botoes-1.jpg', 'conjunto-vermelho-com-botoes-2.jpg', 'conjunto-vermelho-com-botoes-3.jpg', 'conjunto-vermelho-com-botoes-4.jpg'],
    videos: [],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'conjunto-branco-em-laise',
    nome: 'Vestido branco em laise com babado',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: 'Réveillon',
    descricao: 'Vestido em laise com decote ombro a ombro, babado e saia longa. A escolha certa para o Réveillon.',
    fotos: ['conjunto-branco-em-laise-1.jpg', 'conjunto-branco-em-laise-2.jpg'],
    videos: [],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-longo-branco-ombro-a-ombro',
    nome: 'Vestido longo branco ombro a ombro',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: 'Réveillon',
    descricao: 'Vestido longo em laise, com botões frontais e detalhe vazado na cintura.',
    fotos: ['vestido-longo-branco-ombro-a-ombro-1.jpg'],
    videos: ['vestido-longo-branco-ombro-a-ombro.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-azul-com-transpasse',
    nome: 'Vestido azul com transpasse',
    categoria: 'Vestidos',
    preco: 189.99,
    selo: '',
    descricao: 'Azul claro, cava americana e saia transpassada. Elegante para o dia ou a noite.',
    fotos: ['vestido-azul-com-transpasse-1.jpg'],
    videos: ['vestido-azul-com-transpasse.mp4'],
    esgotado: false,
    oculto: false,
  },
  /* ----- Peças novas (fotos tiradas dos vídeos de 18/12/2026) ----- */
  {
    id: 'look-blusa-de-renda-e-saia-jeans',
    nome: 'Look blusa de renda e saia jeans',
    categoria: 'Jeans',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Novidade',
    descricao: 'Blusa branca de renda com gola alta e botões, combinada com saia jeans curta.',
    fotos: ['look-blusa-de-renda-e-saia-jeans-1.jpg', 'look-blusa-de-renda-e-saia-jeans-2.jpg'],
    videos: ['look-blusa-de-renda-e-saia-jeans.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'look-blusa-floral-e-calca-jeans',
    nome: 'Look blusa floral e calça jeans',
    categoria: 'Jeans',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Novidade',
    descricao: 'Blusa de alças com estampa floral rosa e calça jeans de perna larga.',
    fotos: ['look-blusa-floral-e-calca-jeans-1.jpg', 'look-blusa-floral-e-calca-jeans-2.jpg'],
    videos: ['look-blusa-floral-e-calca-jeans.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-midi-azul-com-amarracao',
    nome: 'Vestido midi azul com amarração',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: '',
    descricao: 'Azul claro, alças finas, decote em V com amarração e fenda atrás.',
    fotos: ['vestido-midi-azul-com-amarracao-1.jpg', 'vestido-midi-azul-com-amarracao-2.jpg'],
    videos: ['vestido-midi-azul-com-amarracao.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-longo-marrom-canelado',
    nome: 'Vestido longo marrom canelado',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: '',
    descricao: 'Malha canelada que acompanha o corpo, decote nas costas e comprimento longo.',
    fotos: ['vestido-longo-marrom-canelado-1.jpg', 'vestido-longo-marrom-canelado-2.jpg'],
    videos: ['vestido-longo-marrom-canelado.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-longo-branco-de-alcas',
    nome: 'Vestido longo branco de alças',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Réveillon',
    descricao: 'Alças finas, busto em renda e saia longa com faixa vazada.',
    fotos: ['vestido-longo-branco-de-alcas-1.jpg', 'vestido-longo-branco-de-alcas-2.jpg'],
    videos: ['vestido-longo-branco-de-alcas.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-branco-de-renda-com-franjas',
    nome: 'Vestido branco de renda com franjas',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Réveillon',
    descricao: 'Renda branca ajustada ao corpo e barra de franjas que balança a cada passo.',
    fotos: ['vestido-branco-de-renda-com-franjas-1.jpg', 'vestido-branco-de-renda-com-franjas-2.jpg'],
    videos: ['vestido-branco-de-renda-com-franjas.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'conjunto-amarelo-camisa-e-saia',
    nome: 'Vestido longo amarelo de botões',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: '',
    descricao: 'Vestido longo amarelo clarinho, com manga bufante, botões na frente e saia em camadas.',
    fotos: ['conjunto-amarelo-camisa-e-saia-1.jpg', 'conjunto-amarelo-camisa-e-saia-2.jpg'],
    videos: ['conjunto-amarelo-camisa-e-saia.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-longo-vermelho-de-manga',
    nome: 'Vestido longo vermelho de manga',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Festas',
    descricao: 'Manga curta, gola alta com abertura na frente e saia longa e fluida.',
    fotos: ['vestido-longo-vermelho-de-manga-1.jpg', 'vestido-longo-vermelho-de-manga-2.jpg'],
    videos: ['vestido-longo-vermelho-de-manga.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-longo-vermelho-de-alcas',
    nome: 'Vestido longo vermelho de alças',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Festas',
    descricao: 'Alças finas, costas com amarração e saia longa que valoriza o movimento.',
    fotos: ['vestido-longo-vermelho-de-alcas-1.jpg', 'vestido-longo-vermelho-de-alcas-2.jpg'],
    videos: ['vestido-longo-vermelho-de-alcas.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-longo-verde-estampado',
    nome: 'Vestido longo verde estampado',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: 'Festas',
    descricao: 'Verde com estampa de folhas douradas, cintura lastex e costas com tiras.',
    fotos: ['vestido-longo-verde-estampado-1.jpg', 'vestido-longo-verde-estampado-2.jpg', 'vestido-longo-verde-estampado-3.jpg'],
    videos: ['vestido-longo-verde-estampado.mp4', 'vestido-longo-verde-estampado-2.mp4'],
    esgotado: false,
    oculto: false,
  },
  {
    id: 'vestido-de-franjas-nude',
    nome: 'Vestido de franjas nude',
    categoria: 'Vestidos',
    preco: null, // preço a confirmar: enquanto for null, aparece "Consulte o preço"
    selo: '',
    // Fotos e vídeo desta peça não foram publicados: estão no zip. Se for da loja, suba os arquivos e mude oculto para false.
    descricao: 'Frente única com franjas em tom nude.',
    fotos: ['vestido-de-franjas-nude-1.jpg', 'vestido-de-franjas-nude-2.jpg'],
    videos: ['vestido-de-franjas-nude.mp4'],
    esgotado: false,
    oculto: true,
  },
];

/* Tamanhos que a cliente pode escolher em cada peça, e o aviso que aparece embaixo do preço. */
const TAMANHOS = ['P', 'M', 'G', 'GG', 'G1', 'G2', 'G3', 'G4'];
const TAMANHO = 'Do P ao G4 · os tamanhos disponíveis mudam conforme o modelo. A loja confirma no WhatsApp.';
