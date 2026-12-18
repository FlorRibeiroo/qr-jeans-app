/* Espaço QR · funcionamento do app.
   Você não precisa mexer aqui para mudar produtos ou preços: use produtos.js. */
(() => {
  const $ = id => document.getElementById(id);
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const zap = texto => 'https://wa.me/' + LOJA.whatsapp + (texto ? '?text=' + encodeURIComponent(texto) : '');
  // As fotos e vídeos podem ser um caminho do próprio site ou um link (fotos subidas pelo painel).
  const foto = f => f;
  const capa = v => v.replace(/\.mp4$/i, '.jpg');
  const doArquivo = PRODUTOS.map(p => ({ ...p, fotos: p.fotos.map(f => /^https?:|\//.test(f) ? f : 'img/produtos/' + f), videos: (p.videos || []).map(v => /^https?:|\//.test(v) ? v : 'videos/' + v) }));
  let pecas = doArquivo.filter(p => !p.oculto);
  const acha = id => pecas.find(p => p.id === id);

  /* ---------- Textos da loja ---------- */
  document.querySelectorAll('.js-wa').forEach(a => a.href = zap('Olá, Espaço QR! Vim pelo app.'));
  { const [a, ...b] = LOJA.frase.split('. '); $('frase').innerHTML = b.length ? `${esc(a)}. <em>${esc(b.join('. '))}</em>` : esc(LOJA.frase); }
  $('zapTexto').textContent = LOJA.whatsappTexto;
  $('igTexto').textContent = '@' + LOJA.instagram;
  $('igLink').href = 'https://www.instagram.com/' + LOJA.instagram + '/';
  $('rodapeContato').textContent = 'WhatsApp ' + LOJA.whatsappTexto + ' · @' + LOJA.instagram;
  if (LOJA.endereco) { $('caixaEndereco').hidden = false; $('endereco').textContent = LOJA.endereco; $('horario').textContent = LOJA.horario; }

  /* ---------- Aviso rápido ---------- */
  const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2000); };

  /* ---------- Vitrine ---------- */
  let cats = ['Todas', ...new Set(pecas.map(p => p.categoria))];
  let catAtual = 'Todas';
  const precoHTML = p => p.preco == null
    ? '<span class="vl consulte">Consulte o preço</span>'
    : `<span class="vl">${brl(p.preco)}</span><span class="parc">ou até 12x no cartão</span>`;
  const desenhaFiltros = () => {
    $('filtros').innerHTML = cats.map(c => `<button type="button" aria-pressed="${c === catAtual}">${esc(c)}</button>`).join('');
  };
  const desenhaGrade = () => {
    $('grade').innerHTML = pecas.filter(p => catAtual === 'Todas' || p.categoria === catAtual).map(p => `
      <button class="peca" type="button" data-id="${p.id}" aria-label="${esc(p.nome)}, ver detalhes">
        <div class="foto">
          <img src="${foto(p.fotos[0])}" alt="${esc(p.nome)}" loading="lazy">
          ${p.selo ? `<span class="selo">${esc(p.selo)}</span>` : ''}
          ${p.videos && p.videos.length ? '<span class="play">▶ Vídeo</span>' : ''}
          ${p.esgotado ? '<span class="esg">Esgotado</span>' : ''}
        </div>
        <div class="tx"><h3>${esc(p.nome)}</h3>${precoHTML(p)}<span class="ver">Ver peça →</span></div>
      </button>`).join('');
  };
  $('filtros').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    catAtual = b.textContent; desenhaFiltros(); desenhaGrade();
  });
  $('grade').addEventListener('click', e => { const b = e.target.closest('.peca'); if (b) abreFicha(b.dataset.id); });
  desenhaFiltros(); desenhaGrade();

  /* ---------- Janelas ---------- */
  const abre = d => { if (!d.open) d.showModal(); };
  const fecha = d => { if (d.open) d.close(); };
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-fechar]')) fecha(d); });
  });

  /* ---------- Ficha da peça ---------- */
  let pecaAberta = null;
  const abreFicha = id => {
    const p = acha(id); if (!p) return;
    pecaAberta = p;
    const midias = [
      ...p.fotos.map(f => `<img src="${foto(f)}" alt="${esc(p.nome)}">`),
      ...(p.videos || []).map(v => `<video src="${v}" poster="${capa(v)}" controls playsinline preload="none"></video>`),
    ];
    $('galeria').innerHTML = midias.join('');
    $('galeria').scrollLeft = 0;
    $('pontos').innerHTML = midias.length > 1 ? midias.map((_, i) => `<span class="${i ? '' : 'on'}"></span>`).join('') : '';
    $('fichaSelo').textContent = p.selo || p.categoria;
    $('fichaNome').textContent = p.nome;
    $('fichaPreco').innerHTML = p.preco == null ? 'Consulte o preço<small>A loja informa o valor pelo WhatsApp.</small>' : `${brl(p.preco)}<small>Pix ou até 12x no cartão</small>`;
    $('fichaTam').textContent = TAMANHO;
    tamEscolhido = '';
    $('escolheTam').hidden = !!p.esgotado;
    $('etOpcoes').innerHTML = [...TAMANHOS.map(t => [t, t]), ['?', 'Não sei, quero ajuda']].map(([v, t]) => `<button type="button" role="radio" aria-checked="false" data-tam="${v}"${v === '?' ? ' class="ajuda"' : ''}>${t}</button>`).join('');
    $('fichaDesc').textContent = p.descricao;
    const mini = midias.length > 1 ? `<div class="miniaturas">${[
      ...p.fotos.map((f, i) => `<button type="button" data-ir="${i}" aria-label="Foto ${i + 1}" aria-current="${i === 0}"><img src="${foto(f)}" alt=""></button>`),
      ...(p.videos || []).map((v, i) => `<button type="button" class="v" data-ir="${p.fotos.length + i}" aria-label="Vídeo ${i + 1}"><img src="${capa(v)}" alt=""></button>`),
    ].join('')}</div>` : '';
    const pergunta = zap(`Olá, Espaço QR! Tenho interesse no ${p.nome}. ${p.preco == null ? 'Qual o valor?' : 'Ainda tem disponível?'}`);
    $('fichaAcoes').innerHTML = mini + (p.esgotado
      ? `<a class="btn verde" href="${zap('Olá, Espaço QR! O ' + p.nome + ' vai voltar?')}" target="_blank" rel="noopener">Esgotado · avise quando voltar</a>`
      : `<button class="btn escuro" type="button" id="addSacola">Adicionar à sacola</button>
         ${LOJA.nuvemshopAtiva && p.preco != null ? `<a class="btn dourado" href="${LOJA.nuvemshopLink}/search/?q=${encodeURIComponent(p.nome)}" target="_blank" rel="noopener">Pagar no site (Pix ou cartão)</a>` : ''}
         <a class="btn verde" href="${pergunta}" target="_blank" rel="noopener">Perguntar no WhatsApp</a>`)
      + (window.QRFala && QRFala.temVoz ? `<button class="btn claro-btn" type="button" id="ouvirPeca">🔊 Ouvir a descrição</button>` : '')
      + `<button class="btn claro-btn" type="button" id="compartilhar">Compartilhar esta peça</button>`;
    abre($('ficha'));
    history.replaceState(null, '', '#peca=' + p.id);
  };
  $('ficha').addEventListener('close', () => {
    if (window.QRFala) QRFala.para();
    $('galeria').querySelectorAll('video').forEach(v => v.pause());
    pecaAberta = null;
    if (location.hash.startsWith('#peca=')) history.replaceState(null, '', location.pathname + location.search);
  });
  $('galeria').addEventListener('scroll', () => {
    const g = $('galeria'), i = Math.round(g.scrollLeft / g.clientWidth);
    $('pontos').querySelectorAll('span').forEach((s, n) => s.classList.toggle('on', n === i));
    document.querySelectorAll('.miniaturas button').forEach((b, n) => b.setAttribute('aria-current', n === i));
    g.querySelectorAll('video').forEach((v, n) => { if (n + (pecaAberta ? pecaAberta.fotos.length : 0) !== i) v.pause(); });
  }, { passive: true });
  let tamEscolhido = '';
  $('etOpcoes').addEventListener('click', e => {
    const b = e.target.closest('[data-tam]'); if (!b) return;
    tamEscolhido = b.dataset.tam;
    $('etOpcoes').querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b));
  });
  $('fichaAcoes').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !pecaAberta) return;
    if (b.dataset.ir) { const g = $('galeria'); g.scrollTo({ left: g.clientWidth * +b.dataset.ir, behavior: 'smooth' }); return; }
    if (b.id === 'addSacola') {
      if (!tamEscolhido) { toast('Escolha o tamanho primeiro'); $('etOpcoes').querySelector('button').focus(); $('escolheTam').classList.add('alerta'); setTimeout(() => $('escolheTam').classList.remove('alerta'), 900); return; }
      adiciona(pecaAberta.id, tamEscolhido); fecha($('ficha')); toast('Adicionado à sacola'); return;
    }
    if (b.id === 'ouvirPeca') {
      const p = pecaAberta;
      QRFala.fala(`${p.nome}. ${p.preco == null ? 'Preço a consultar no WhatsApp' : 'Preço: ' + brl(p.preco).replace('R$', '') + ' reais'}. ${TAMANHO.replace('·', '.')}. ${p.descricao || ''}`);
      return;
    }
    if (b.id === 'compartilhar') {
      const url = location.origin + location.pathname + '#peca=' + pecaAberta.id;
      try {
        if (navigator.share) await navigator.share({ title: pecaAberta.nome + ' · Espaço QR', url });
        else { await navigator.clipboard.writeText(url); toast('Link copiado'); }
      } catch (err) { /* a cliente cancelou */ }
    }
  });

  /* ---------- Sacola ---------- */
  let sacola = [];
  try { sacola = (JSON.parse(localStorage.getItem('qr-sacola')) || []).filter(i => acha(i.id)); } catch (e) {}
  const salva = () => { try { localStorage.setItem('qr-sacola', JSON.stringify(sacola)); } catch (e) {} };
  const adiciona = (id, tam) => { const i = sacola.find(x => x.id === id && (x.tam || '') === (tam || '')); i ? i.q++ : sacola.push({ id, tam, q: 1 }); salva(); desenhaSacola(); };
  const tamTxt = i => i.tam ? (i.tam === '?' ? 'tamanho: quero ajuda' : 'tam. ' + i.tam) : 'tamanho a combinar';
  const desenhaSacola = () => {
    $('qtd').textContent = sacola.reduce((a, i) => a + i.q, 0);
    $('itens').innerHTML = sacola.length ? sacola.map((i, n) => {
      const p = acha(i.id);
      return `<div class="item"><img src="${foto(p.fotos[0])}" alt=""><div><strong>${esc(p.nome)}</strong><br><small>${tamTxt(i).replace(/^t/, 'T')} · ${p.preco == null ? 'preço a confirmar' : brl(p.preco)}</small></div>
        <div class="qt"><button type="button" data-menos="${n}" aria-label="Diminuir">−</button><span>${i.q}</span><button type="button" data-mais="${n}" aria-label="Aumentar">+</button></div></div>`;
    }).join('') : '<p class="vazia">Sua sacola está vazia.</p>';
    $('total').textContent = brl(sacola.reduce((a, i) => a + i.q * (acha(i.id).preco || 0), 0));
    $('notaTotal').hidden = !sacola.some(i => acha(i.id).preco == null);
    if ($('sacola').open) desenhaPagamento();
  };
  $('itens').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mais) sacola[+b.dataset.mais].q++;
    if (b.dataset.menos) { const n = +b.dataset.menos; if (--sacola[n].q < 1) sacola.splice(n, 1); }
    salva(); desenhaSacola();
  });
  /* ---------- Frete (Correios) ---------- */
  const correios = () => $('entrega').value.includes('Correios');
  $('cepLoja').textContent = LOJA.cepLoja;
  $('linkFrete').href = LOJA.linkFreteCorreios;
  const copia = async (texto, aviso) => {
    try { await navigator.clipboard.writeText(texto); toast(aviso); }
    catch (e) { toast('Não deu para copiar. Selecione e copie.'); }
  };
  $('copiaCep').addEventListener('click', () => copia(LOJA.cepLoja.replace(/\D/g, ''), 'CEP da loja copiado'));
  $('cep').addEventListener('input', e => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 8);
    e.target.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
  });
  $('entrega').addEventListener('change', () => { $('endWrap').hidden = !correios(); });

  /* ---------- Endereço: preenche sozinho pelo CEP (ViaCEP, gratuito) ---------- */
  const v = id => $(id).value.trim();
  const buscaCep = async () => {
    const d = $('cep').value.replace(/\D/g, '');
    if (d.length !== 8 || buscaCep.ultimo === d) return;
    buscaCep.ultimo = d;
    $('cepStatus').textContent = 'Buscando…';
    try {
      const r = await fetch('https://viacep.com.br/ws/' + d + '/json/');
      const e = await r.json();
      if (e.erro) throw new Error();
      if (e.logradouro) $('rua').value = e.logradouro;
      if (e.bairro) $('bairro').value = e.bairro;
      $('cidade').value = e.localidade || ''; $('uf').value = e.uf || '';
      $('cepStatus').textContent = '✓ Endereço encontrado';
      (e.logradouro ? $('numero') : $('rua')).focus();
    } catch (err) {
      $('cepStatus').textContent = 'Não achamos este CEP. Preencha à mão.';
      buscaCep.ultimo = '';
    }
  };
  $('cep').addEventListener('input', buscaCep);
  $('uf').addEventListener('input', e => { e.target.value = e.target.value.replace(/[^a-z]/gi, '').toUpperCase(); });
  $('cpf').addEventListener('input', e => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  });
  const cpfValido = c => {
    const d = c.replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  };
  const enderecoTexto = () => `${v('rua')}, ${v('numero')}${v('compl') ? ' - ' + v('compl') : ''} · ${v('bairro')} · ${v('cidade')}/${v('uf')}`;

  /* ---------- Lembrar dados da cliente neste aparelho (sem senha) ---------- */
  const CAMPOS = ['nome', 'entrega', 'cep', 'rua', 'numero', 'compl', 'bairro', 'cidade', 'uf', 'pag', 'atend'];
  try {
    const guardado = JSON.parse(localStorage.getItem('qr-cliente') || 'null');
    if (guardado) { CAMPOS.forEach(c => { if (guardado[c]) $(c).value = guardado[c]; }); buscaCep.ultimo = $('cep').value.replace(/\D/g, ''); $('endWrap').hidden = !correios(); }
  } catch (e) { /* ignora */ }
  const lembraDados = () => {
    if ($('lembrar').checked) localStorage.setItem('qr-cliente', JSON.stringify(Object.fromEntries(CAMPOS.map(c => [c, $(c).value]))));
    else localStorage.removeItem('qr-cliente');
  };
  $('esquecer').addEventListener('click', () => {
    localStorage.removeItem('qr-cliente');
    CAMPOS.concat('cpf', 'obs').forEach(c => { if ($(c).tagName !== 'SELECT') $(c).value = ''; });
    $('cepStatus').textContent = ''; buscaCep.ultimo = '';
    toast('Seus dados foram apagados deste aparelho');
  });

  /* ---------- Pix (código "copia e cola" no padrão do Banco Central) ---------- */
  const limpa = (t, max) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().slice(0, max);
  const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const crc16 = s => {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
  };
  const codigoPix = valor => {
    const conta = campo('00', 'br.gov.bcb.pix') + campo('01', LOJA.pixChave.trim());
    let p = campo('00', '01') + campo('26', conta) + campo('52', '0000') + campo('53', '986')
      + (valor > 0 ? campo('54', valor.toFixed(2)) : '')
      + campo('58', 'BR') + campo('59', limpa(LOJA.pixNome, 25)) + campo('60', limpa(LOJA.pixCidade, 15))
      + campo('62', campo('05', 'QRJEANS')) + '6304';
    return p + crc16(p);
  };
  const temPix = () => LOJA.pixChave && LOJA.pixNome && LOJA.pixCidade;
  const valorPecas = () => sacola.reduce((a, i) => a + i.q * (acha(i.id).preco || 0), 0);
  const semPreco = () => sacola.some(i => acha(i.id).preco == null);
  const qtdTotal = () => sacola.reduce((a, i) => a + i.q, 0);
  const desenhaPagamento = () => {
    const pag = $('pag').value;
    $('pixBox').hidden = !(pag === 'Pix' && temPix() && sacola.length);
    $('cartaoBox').hidden = !(pag.startsWith('Cartão') && sacola.length);
    if (!$('pixBox').hidden) {
      const cod = codigoPix(semPreco() ? 0 : valorPecas());
      $('pixCod').value = cod;
      const qr = qrcode(0, 'M'); qr.addData(cod); qr.make();
      $('pixQR').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    }
    const umaPeca = qtdTotal() === 1 && !semPreco();
    $('linkCartao').hidden = !(LOJA.linkCartao && umaPeca);
    if (LOJA.linkCartao) $('linkCartao').href = LOJA.linkCartao;
    $('cartaoTexto').innerHTML = LOJA.linkCartao && umaPeca
      ? '<b>Pague no cartão</b> pelo link seguro do Mercado Pago (até 12x) e envie o comprovante junto com o pedido.'
      : '<b>Cartão:</b> finalize o pedido e a loja envia no WhatsApp um link seguro do Mercado Pago com o valor total.';
  };
  $('pag').addEventListener('change', desenhaPagamento);
  $('copiaPix').addEventListener('click', () => copia($('pixCod').value, 'Código Pix copiado'));

  $('abrirSacola').addEventListener('click', () => { desenhaPagamento(); abre($('sacola')); });
  $('finalizar').addEventListener('click', () => {
    if (!sacola.length) { toast('Sua sacola está vazia'); return; }
    if (!$('nome').value.trim()) { $('nome').focus(); toast('Coloque seu nome'); return; }
    if (correios() && $('cep').value.replace(/\D/g, '').length !== 8) { $('cep').focus(); toast('Coloque seu CEP'); return; }
    if (correios()) {
      for (const [c, t] of [['rua', 'Coloque a rua'], ['numero', 'Coloque o número (ou S/N)'], ['bairro', 'Coloque o bairro'], ['cidade', 'Coloque a cidade'], ['uf', 'Coloque o estado (ex.: PE)']]) {
        if (!v(c)) { $(c).focus(); toast(t); return; }
      }
      if (v('cpf') && !cpfValido(v('cpf'))) { $('cpf').focus(); toast('Confira o CPF (ou deixe em branco)'); return; }
    }
    const linhas = sacola.map(i => { const p = acha(i.id); return `• ${i.q}x ${p.nome} (${tamTxt(i)}) · ${p.preco == null ? 'preço a confirmar' : brl(i.q * p.preco)}`; });
    const texto = [
      'Olá, Espaço QR! Quero fazer um pedido pelo app:', '', ...linhas, '',
      'Total: ' + $('total').textContent + (sacola.some(i => acha(i.id).preco == null) ? ' (+ peças com preço a confirmar)' : ''),
      'Nome: ' + $('nome').value.trim(),
      'Receber: ' + $('entrega').value + (correios() ? '\nEndereço: ' + enderecoTexto() + ' · CEP ' + $('cep').value + (v('cpf') ? '\nCPF: ' + v('cpf') : '') : ''),
      correios() ? 'Frete: aguardo o valor dos Correios.' : null,
      'Pagamento: ' + $('pag').value + (($('pag').value === 'Pix' && temPix()) || ($('pag').value.startsWith('Cartão') && !$('linkCartao').hidden) ? ' (vou enviar o comprovante)' : ''),
      $('atend').value !== 'Tanto faz' ? 'Atendimento: ' + $('atend').value : null,
      $('obs').value.trim() ? 'Obs.: ' + $('obs').value.trim() : null,
    ].filter(l => l !== null).join('\n');
    salvaPedido();
    lembraDados();
    window.open(zap(texto), '_blank', 'noopener');
  });
  desenhaSacola();

  /* ---------- Instalar como app ---------- */
  let pedidoInstalar = null;
  const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; $('instalar').hidden = false; });
  if (ehIOS && !instalado) $('instalar').hidden = false;
  const instalar = async () => {
    if (pedidoInstalar) { pedidoInstalar.prompt(); await pedidoInstalar.userChoice; pedidoInstalar = null; $('instalar').hidden = true; return; }
    $('instTexto').innerHTML = instalado
      ? '<p>O app do Espaço QR já está instalado neste aparelho. 💛</p>'
      : ehIOS
        ? '<ol><li>Abra este link no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>'
        : '<ol><li>Abra este link no <b>Chrome</b>.</li><li>Toque nos <b>três pontinhos</b> no canto de cima.</li><li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li></ol><p>No computador, procure o ícone de instalar na barra de endereço.</p>';
    abre($('comoInstalar'));
  };
  $('instalar').addEventListener('click', instalar);
  $('instalar2').addEventListener('click', instalar);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* ---------- Banco de dados (Supabase), quando estiver configurado ---------- */
  const temBanco = typeof SUPABASE !== 'undefined' && SUPABASE.url && SUPABASE.chave;
  // Chaves novas (sb_publishable_...) vão só no "apikey"; as antigas (JWT) também no Authorization.
  const cabecalho = () => ({ apikey: SUPABASE.chave, ...(SUPABASE.chave.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + SUPABASE.chave }), 'Content-Type': 'application/json' });
  function salvaPedido() {
    if (!temBanco) return;
    const itens = sacola.map(i => { const p = acha(i.id); return { id: p.id, nome: p.nome, tam: i.tam || '', q: i.q, preco: p.preco }; });
    const pedido = {
      cliente: $('nome').value.trim(), itens, total: valorPecas(),
      entrega: $('entrega').value, cep: correios() ? $('cep').value : '', endereco: correios() ? enderecoTexto() + (v('cpf') ? ' · CPF ' + v('cpf') : '') : '',
      pagamento: $('pag').value, observacoes: [$('atend').value !== 'Tanto faz' ? 'Atendimento: ' + $('atend').value : '', $('obs').value.trim()].filter(Boolean).join(' · '),
    };
    // keepalive: o pedido é salvo mesmo enquanto o WhatsApp abre
    fetch(SUPABASE.url + '/rest/v1/pedidos', { method: 'POST', keepalive: true, headers: { ...cabecalho(), Prefer: 'return=minimal' }, body: JSON.stringify(pedido) }).catch(() => {});
  }
  async function carregaDoBanco() {
    if (!temBanco) return;
    try {
      const r = await fetch(SUPABASE.url + '/rest/v1/produtos?select=*&oculto=eq.false&order=ordem.asc,nome.asc', { headers: cabecalho() });
      if (!r.ok) throw new Error(r.status);
      const lista = await r.json();
      if (!Array.isArray(lista) || !lista.length) return;
      pecas = lista.map(p => ({ ...p, preco: p.preco == null ? null : Number(p.preco), videos: p.videos || [] }));
      cats = ['Todas', ...new Set(pecas.map(p => p.categoria))];
      if (!cats.includes(catAtual)) catAtual = 'Todas';
      sacola = sacola.filter(i => acha(i.id)); salva();
      desenhaFiltros(); desenhaGrade(); desenhaSacola();
    } catch (e) { /* sem internet ou banco fora do ar: continua com as peças do arquivo */ }
  }

  /* ---------- Avaliações e depoimentos ---------- */
  const estrelas = n => '★'.repeat(n) + '☆'.repeat(5 - n);
  const primeiroNome = n => String(n).trim().split(/\s+/)[0];
  async function carregaAvaliacoes() {
    if (!temBanco) { $('avaliacoes').hidden = true; return; }
    try {
      const r = await fetch(SUPABASE.url + '/rest/v1/avaliacoes?select=nome,cidade,nota,texto,peca,criado_em&aprovado=eq.true&order=criado_em.desc&limit=30', { headers: cabecalho() });
      if (!r.ok) throw new Error(r.status);
      const lista = await r.json();
      if (!lista.length) { $('listaAv').innerHTML = '<p class="av-vazio">Ainda não temos avaliações por aqui. Comprou com a gente? Seja a primeira pessoa a contar como foi! 💛</p>'; return; }
      const media = lista.reduce((a, x) => a + x.nota, 0) / lista.length;
      $('avResumo').innerHTML = `<span class="av-media" aria-label="Nota média ${media.toFixed(1).replace('.', ',')} de 5">${estrelas(Math.round(media))}</span> <b>${media.toFixed(1).replace('.', ',')}</b> de 5 · ${lista.length} ${lista.length === 1 ? 'avaliação' : 'avaliações'}`;
      $('listaAv').innerHTML = lista.map(a => `
        <figure class="av">
          <div class="av-est" aria-label="${a.nota} de 5 estrelas">${estrelas(a.nota)}</div>
          <blockquote>${esc(a.texto)}</blockquote>
          <figcaption><strong>${esc(primeiroNome(a.nome))}</strong>${a.cidade ? ' · ' + esc(a.cidade) : ''}${a.peca ? `<br><small>Comprou: ${esc(a.peca)}</small>` : ''}</figcaption>
        </figure>`).join('');
    } catch (e) { $('avaliacoes').hidden = true; }
  }
  $('abrirAvaliar').addEventListener('click', () => {
    $('avPecas').innerHTML = pecas.map(p => `<option value="${esc(p.nome)}">`).join('');
    if (!$('avNome').value && $('nome').value) $('avNome').value = $('nome').value;
    abre($('janelaAvaliar'));
  });
  $('formAvaliar').addEventListener('submit', async e => {
    e.preventDefault();
    const nome = $('avNome').value.trim(), texto = $('avTexto').value.trim();
    if (!nome) { $('avNome').focus(); toast('Coloque seu nome'); return; }
    if (texto.length < 3) { $('avTexto').focus(); toast('Escreva um pouquinho sobre a sua experiência'); return; }
    const corpo = { nome, cidade: $('avCidade').value.trim(), peca: $('avPeca').value.trim(), texto, nota: +document.querySelector('[name=nota]:checked').value };
    try {
      const r = await fetch(SUPABASE.url + '/rest/v1/avaliacoes', { method: 'POST', headers: { ...cabecalho(), Prefer: 'return=minimal' }, body: JSON.stringify(corpo) });
      if (!r.ok) throw new Error(r.status);
      fecha($('janelaAvaliar')); $('avTexto').value = '';
      toast('Gratidão pelo carinho! Sua avaliação aparece depois que a QR conferir. 💛');
    } catch (err) { toast('Não deu para enviar agora. Tente de novo em instantes.'); }
  });

  /* ---------- Link direto para uma peça (#peca=...) ---------- */
  const doLink = () => { const m = location.hash.match(/^#peca=(.+)$/); if (m) abreFicha(decodeURIComponent(m[1])); };
  window.addEventListener('hashchange', doLink);
  carregaDoBanco().then(doLink);
  carregaAvaliacoes();
})();
