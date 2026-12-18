/* QR Jeans · funcionamento do app.
   Você não precisa mexer aqui para mudar produtos ou preços: use produtos.js. */
(() => {
  const $ = id => document.getElementById(id);
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const zap = texto => 'https://wa.me/' + LOJA.whatsapp + (texto ? '?text=' + encodeURIComponent(texto) : '');
  const foto = f => 'img/produtos/' + f;
  const pecas = PRODUTOS.filter(p => !p.oculto);
  const acha = id => pecas.find(p => p.id === id);

  /* ---------- Textos da loja ---------- */
  document.querySelectorAll('.js-wa').forEach(a => a.href = zap('Olá, QR Jeans! Vim pelo app.'));
  $('frase').textContent = LOJA.frase;
  $('zapTexto').textContent = LOJA.whatsappTexto;
  $('igTexto').textContent = '@' + LOJA.instagram;
  $('igLink').href = 'https://www.instagram.com/' + LOJA.instagram + '/';
  $('rodapeContato').textContent = 'WhatsApp ' + LOJA.whatsappTexto + ' · @' + LOJA.instagram;
  if (LOJA.endereco) { $('caixaEndereco').hidden = false; $('endereco').textContent = LOJA.endereco; $('horario').textContent = LOJA.horario; }

  /* ---------- Aviso rápido ---------- */
  const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2000); };

  /* ---------- Vitrine ---------- */
  const cats = ['Todas', ...new Set(pecas.map(p => p.categoria))];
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
        <div class="tx"><h3>${esc(p.nome)}</h3>${precoHTML(p)}</div>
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
      ...(p.videos || []).map(v => `<video src="videos/${v}" poster="videos/${v.replace('.mp4', '.jpg')}" controls playsinline preload="none"></video>`),
    ];
    $('galeria').innerHTML = midias.join('');
    $('galeria').scrollLeft = 0;
    $('pontos').innerHTML = midias.length > 1 ? midias.map((_, i) => `<span class="${i ? '' : 'on'}"></span>`).join('') : '';
    $('fichaSelo').textContent = p.selo || p.categoria;
    $('fichaNome').textContent = p.nome;
    $('fichaPreco').innerHTML = p.preco == null ? 'Consulte o preço<small>A loja informa o valor pelo WhatsApp.</small>' : `${brl(p.preco)}<small>Pix ou até 12x no cartão</small>`;
    $('fichaTam').textContent = TAMANHO;
    $('fichaDesc').textContent = p.descricao;
    const mini = midias.length > 1 ? `<div class="miniaturas">${[
      ...p.fotos.map((f, i) => `<button type="button" data-ir="${i}" aria-label="Foto ${i + 1}" aria-current="${i === 0}"><img src="${foto(f)}" alt=""></button>`),
      ...(p.videos || []).map((v, i) => `<button type="button" class="v" data-ir="${p.fotos.length + i}" aria-label="Vídeo ${i + 1}"><img src="videos/${v.replace('.mp4', '.jpg')}" alt=""></button>`),
    ].join('')}</div>` : '';
    const pergunta = zap(`Olá, QR Jeans! Tenho interesse no ${p.nome}. ${p.preco == null ? 'Qual o valor?' : 'Ainda tem disponível?'}`);
    $('fichaAcoes').innerHTML = mini + (p.esgotado
      ? `<a class="btn verde" href="${zap('Olá, QR Jeans! O ' + p.nome + ' vai voltar?')}" target="_blank" rel="noopener">Esgotado · avise quando voltar</a>`
      : `<button class="btn escuro" type="button" id="addSacola">Adicionar à sacola</button>
         ${LOJA.nuvemshopAtiva && p.preco != null ? `<a class="btn dourado" href="${LOJA.nuvemshopLink}/search/?q=${encodeURIComponent(p.nome)}" target="_blank" rel="noopener">Pagar no site (Pix ou cartão)</a>` : ''}
         <a class="btn verde" href="${pergunta}" target="_blank" rel="noopener">Perguntar no WhatsApp</a>`)
      + `<button class="btn claro-btn" type="button" id="compartilhar">Compartilhar esta peça</button>`;
    abre($('ficha'));
    history.replaceState(null, '', '#peca=' + p.id);
  };
  $('ficha').addEventListener('close', () => {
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
  $('fichaAcoes').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !pecaAberta) return;
    if (b.dataset.ir) { const g = $('galeria'); g.scrollTo({ left: g.clientWidth * +b.dataset.ir, behavior: 'smooth' }); return; }
    if (b.id === 'addSacola') { adiciona(pecaAberta.id); fecha($('ficha')); toast('Adicionado à sacola'); return; }
    if (b.id === 'compartilhar') {
      const url = location.origin + location.pathname + '#peca=' + pecaAberta.id;
      try {
        if (navigator.share) await navigator.share({ title: pecaAberta.nome + ' · QR Jeans', url });
        else { await navigator.clipboard.writeText(url); toast('Link copiado'); }
      } catch (err) { /* a cliente cancelou */ }
    }
  });

  /* ---------- Sacola ---------- */
  let sacola = [];
  try { sacola = (JSON.parse(localStorage.getItem('qr-sacola')) || []).filter(i => acha(i.id)); } catch (e) {}
  const salva = () => { try { localStorage.setItem('qr-sacola', JSON.stringify(sacola)); } catch (e) {} };
  const adiciona = id => { const i = sacola.find(x => x.id === id); i ? i.q++ : sacola.push({ id, q: 1 }); salva(); desenhaSacola(); };
  const desenhaSacola = () => {
    $('qtd').textContent = sacola.reduce((a, i) => a + i.q, 0);
    $('itens').innerHTML = sacola.length ? sacola.map((i, n) => {
      const p = acha(i.id);
      return `<div class="item"><img src="${foto(p.fotos[0])}" alt=""><div><strong>${esc(p.nome)}</strong><br><small>Tam. único (P/M) · ${p.preco == null ? 'preço a confirmar' : brl(p.preco)}</small></div>
        <div class="qt"><button type="button" data-menos="${n}" aria-label="Diminuir">−</button><span>${i.q}</span><button type="button" data-mais="${n}" aria-label="Aumentar">+</button></div></div>`;
    }).join('') : '<p class="vazia">Sua sacola está vazia.</p>';
    $('total').textContent = brl(sacola.reduce((a, i) => a + i.q * (acha(i.id).preco || 0), 0));
    $('notaTotal').hidden = !sacola.some(i => acha(i.id).preco == null);
  };
  $('itens').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mais) sacola[+b.dataset.mais].q++;
    if (b.dataset.menos) { const n = +b.dataset.menos; if (--sacola[n].q < 1) sacola.splice(n, 1); }
    salva(); desenhaSacola();
  });
  $('abrirSacola').addEventListener('click', () => abre($('sacola')));
  $('entrega').addEventListener('change', () => { $('endWrap').hidden = $('entrega').value !== 'Entrega'; });
  $('finalizar').addEventListener('click', () => {
    if (!sacola.length) { toast('Sua sacola está vazia'); return; }
    if (!$('nome').value.trim()) { $('nome').focus(); toast('Coloque seu nome'); return; }
    if ($('entrega').value === 'Entrega' && !$('end').value.trim()) { $('end').focus(); toast('Coloque o endereço'); return; }
    const linhas = sacola.map(i => { const p = acha(i.id); return `• ${i.q}x ${p.nome} (tam. único P/M) · ${p.preco == null ? 'preço a confirmar' : brl(i.q * p.preco)}`; });
    const texto = [
      'Olá, QR Jeans! Quero fazer um pedido pelo app:', '', ...linhas, '',
      'Total: ' + $('total').textContent + (sacola.some(i => acha(i.id).preco == null) ? ' (+ peças com preço a confirmar)' : ''),
      'Nome: ' + $('nome').value.trim(),
      'Receber: ' + $('entrega').value + ($('entrega').value === 'Entrega' ? ' · ' + $('end').value.trim() : ''),
      'Pagamento: ' + $('pag').value,
      $('obs').value.trim() ? 'Obs.: ' + $('obs').value.trim() : '',
    ].join('\n').trim();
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
      ? '<p>O app da QR Jeans já está instalado neste aparelho. 💛</p>'
      : ehIOS
        ? '<ol><li>Abra este link no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>'
        : '<ol><li>Abra este link no <b>Chrome</b>.</li><li>Toque nos <b>três pontinhos</b> no canto de cima.</li><li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li></ol><p>No computador, procure o ícone de instalar na barra de endereço.</p>';
    abre($('comoInstalar'));
  };
  $('instalar').addEventListener('click', instalar);
  $('instalar2').addEventListener('click', instalar);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* ---------- Link direto para uma peça (#peca=...) ---------- */
  const doLink = () => { const m = location.hash.match(/^#peca=(.+)$/); if (m) abreFicha(decodeURIComponent(m[1])); };
  window.addEventListener('hashchange', doLink);
  doLink();
})();
