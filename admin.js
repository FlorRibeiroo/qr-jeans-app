/* QR Jeans · painel da loja (login, peças, fotos e vendas).
   Conversa direto com o Supabase pela internet. Não precisa mexer aqui. */
(() => {
  const $ = id => document.getElementById(id);
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2400); };
  const telas = ['semBanco', 'telaEntrar', 'telaNovaSenha', 'telaPecas', 'telaVendas'];
  const mostra = id => telas.forEach(t => $(t).hidden = t !== id);
  const fotoUrl = f => /^https?:/.test(f) ? f : (/\//.test(f) ? f : 'img/produtos/' + f);
  const paraNumero = t => { const s = String(t || '').trim().replace(/[R$\s.]/g, '').replace(',', '.'); return s === '' ? null : Number(s); };
  const PAGOS = ['pago', 'enviado', 'entregue'];

  if (typeof SUPABASE === 'undefined' || !SUPABASE.url || !SUPABASE.chave) { mostra('semBanco'); return; }
  const URL_BASE = SUPABASE.url.replace(/\/$/, '');

  /* ---------- Sessão (login) ---------- */
  let sessao = null;
  try { sessao = JSON.parse(localStorage.getItem('qr-admin-sessao')); } catch (e) {}
  const guardaSessao = s => { sessao = s; s ? localStorage.setItem('qr-admin-sessao', JSON.stringify(s)) : localStorage.removeItem('qr-admin-sessao'); };

  const auth = async (caminho, corpo, metodo = 'POST', token) => {
    const r = await fetch(URL_BASE + '/auth/v1/' + caminho, {
      method: metodo,
      headers: { apikey: SUPABASE.chave, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(dados.error_description || dados.msg || dados.message || 'Erro ' + r.status), { status: r.status });
    return dados;
  };
  const renova = async () => {
    if (!sessao?.refresh_token) throw new Error('sem sessão');
    const s = await auth('token?grant_type=refresh_token', { refresh_token: sessao.refresh_token });
    guardaSessao(s); return s;
  };

  // Chamada ao banco já com o login; renova a sessão se expirou.
  const api = async (caminho, opcoes = {}, tentou = false) => {
    if (sessao && sessao.expires_at && sessao.expires_at * 1000 < Date.now() + 60000 && !tentou) { try { await renova(); } catch (e) {} }
    const r = await fetch(URL_BASE + caminho, {
      ...opcoes,
      headers: { apikey: SUPABASE.chave, Authorization: 'Bearer ' + (sessao?.access_token || ''), 'Content-Type': 'application/json', ...(opcoes.headers || {}) },
    });
    if (r.status === 401 && !tentou) { try { await renova(); return api(caminho, opcoes, true); } catch (e) { sair(); throw new Error('Sua sessão expirou. Entre de novo.'); } }
    if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.message || d.error || 'Erro ' + r.status); }
    return r.status === 204 ? null : r.json().catch(() => null);
  };

  const sair = () => { guardaSessao(null); $('abas').hidden = true; $('sair').hidden = true; mostra('telaEntrar'); };
  $('sair').addEventListener('click', sair);

  $('formEntrar').addEventListener('submit', async e => {
    e.preventDefault(); $('msgEntrar').textContent = 'Entrando…'; $('msgEntrar').className = 'msg ok';
    try {
      guardaSessao(await auth('token?grant_type=password', { email: $('email').value.trim(), password: $('senha').value }));
      await entra();
    } catch (err) {
      $('msgEntrar').className = 'msg';
      $('msgEntrar').textContent = /invalid/i.test(err.message) ? 'E-mail ou senha errados.' : err.message;
    }
  });
  $('esqueci').addEventListener('click', async () => {
    const email = $('email').value.trim();
    if (!email) { $('email').focus(); $('msgEntrar').className = 'msg'; $('msgEntrar').textContent = 'Escreva seu e-mail acima e toque de novo em "Esqueci minha senha".'; return; }
    try {
      await auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email });
      $('msgEntrar').className = 'msg ok'; $('msgEntrar').textContent = 'Enviamos um e-mail com o link para criar uma nova senha.';
    } catch (err) { $('msgEntrar').className = 'msg'; $('msgEntrar').textContent = err.message; }
  });

  // Link do e-mail (convite do primeiro acesso ou "esqueci a senha") volta com o acesso no endereço
  const h = new URLSearchParams(location.hash.slice(1));
  if (['recovery', 'invite', 'signup', 'magiclink'].includes(h.get('type')) && h.get('access_token')) {
    guardaSessao({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_at: Number(h.get('expires_at')) || 0 });
    history.replaceState(null, '', location.pathname);
    mostra('telaNovaSenha');
    $('formNovaSenha').addEventListener('submit', async e => {
      e.preventDefault();
      try { await auth('user', { password: $('novaSenha').value }, 'PUT', sessao.access_token); toast('Senha salva!'); await entra(); }
      catch (err) { $('msgNovaSenha').textContent = err.message; }
    });
  }

  const entra = async () => {
    const eu = await api('/rest/v1/administradoras?select=nome');
    if (!eu || !eu.length) { guardaSessao(null); mostra('telaEntrar'); $('msgEntrar').className = 'msg'; $('msgEntrar').textContent = 'Este login não tem acesso ao painel.'; return; }
    $('abas').hidden = false; $('sair').hidden = false;
    vaiPara('pecas');
  };

  /* ---------- Abas ---------- */
  const vaiPara = aba => {
    $('abas').querySelectorAll('button').forEach(b => b.dataset.aba === aba ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (aba === 'pecas') { mostra('telaPecas'); carregaPecas(); } else { mostra('telaVendas'); carregaVendas(); }
  };
  $('abas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) vaiPara(b.dataset.aba); });

  /* ---------- Janelas ---------- */
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-fechar]')) d.close(); }));
  const confirma = (titulo, texto) => new Promise(ok => {
    $('titConfirma').textContent = titulo; $('txtConfirma').textContent = texto;
    const d = $('janelaConfirma'); d.showModal();
    const sim = () => { d.close(); ok(true); };
    $('simConfirma').onclick = sim;
    d.addEventListener('close', () => ok(false), { once: true });
  });

  /* ---------- Peças ---------- */
  let pecas = [];
  const carregaPecas = async () => {
    try {
      pecas = await api('/rest/v1/produtos?select=*&order=ordem.asc,nome.asc');
      desenhaPecas();
      $('categorias').innerHTML = [...new Set(['Vestidos', 'Conjuntos', 'Jeans', ...pecas.map(p => p.categoria)])].map(c => `<option value="${esc(c)}">`).join('');
    } catch (err) { $('listaPecas').innerHTML = `<p class="msg">${esc(err.message)}</p>`; }
  };
  const desenhaPecas = () => {
    const q = $('busca').value.trim().toLowerCase();
    const lista = pecas.filter(p => !q || p.nome.toLowerCase().includes(q));
    $('listaPecas').innerHTML = lista.length ? lista.map(p => `
      <button class="lp" type="button" data-id="${esc(p.id)}">
        <img src="${esc(fotoUrl(p.fotos[0] || 'img/logo.png'))}" alt="" loading="lazy">
        <div><strong>${esc(p.nome)}</strong>
          <span class="pr">${p.preco == null ? 'Consulte o preço' : brl(p.preco)}</span>
          <div class="tags">${p.oculto ? '<span class="tg oculta">Escondida</span>' : ''}${p.esgotado ? '<span class="tg esg">Esgotada</span>' : ''}${p.preco == null ? '<span class="tg sem">Sem preço</span>' : ''}<span class="tg">${esc(p.categoria)}</span></div>
        </div>
      </button>`).join('') : '<p class="vazio">Nenhuma peça encontrada.</p>';
  };
  $('busca').addEventListener('input', desenhaPecas);
  $('listaPecas').addEventListener('click', e => { const b = e.target.closest('.lp'); if (b) abrePeca(pecas.find(p => p.id === b.dataset.id)); });
  $('novaPeca').addEventListener('click', () => abrePeca(null));

  let editando = null, fotosEdit = [], subindo = 0;
  const abrePeca = p => {
    editando = p;
    $('titPeca').textContent = p ? 'Editar peça' : 'Nova peça';
    $('pNome').value = p?.nome || '';
    $('pPreco').value = p?.preco == null ? '' : Number(p.preco).toFixed(2).replace('.', ',');
    $('pCategoria').value = p?.categoria || 'Vestidos';
    $('pSelo').value = p?.selo || '';
    $('pDesc').value = p?.descricao || '';
    $('pVisivel').checked = p ? !p.oculto : true;
    $('pEsgotado').checked = !!p?.esgotado;
    $('apagarPeca').hidden = !p;
    $('msgPeca').textContent = '';
    fotosEdit = [...(p?.fotos || [])];
    desenhaFotos();
    $('janelaPeca').showModal();
  };
  const desenhaFotos = () => {
    $('fotosEdit').innerHTML = fotosEdit.map((f, i) => `
      <div class="fe${f.startsWith('blob:') ? ' subindo' : ''}"><img src="${esc(fotoUrl(f))}" alt="Foto ${i + 1}">${i === 0 ? '<span class="capa">Capa</span>' : ''}
        <div class="acoes-foto">${i > 0 ? `<button type="button" data-capa="${i}" aria-label="Usar como capa">★</button>` : ''}<button type="button" data-tira="${i}" aria-label="Tirar foto">🗑</button></div>
      </div>`).join('') || '<p class="vazio">Nenhuma foto ainda.</p>';
  };
  $('fotosEdit').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.capa) { const [f] = fotosEdit.splice(+b.dataset.capa, 1); fotosEdit.unshift(f); }
    if (b.dataset.tira) fotosEdit.splice(+b.dataset.tira, 1);
    desenhaFotos();
  });

  // Diminui a foto no próprio celular antes de enviar (fica leve e rápida na loja)
  const diminui = arquivo => new Promise((ok, erro) => {
    const img = new Image(); const u = URL.createObjectURL(arquivo);
    img.onload = () => {
      const max = 1200, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(b => b ? ok(b) : erro(new Error('Não deu para ler a foto')), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(u); erro(new Error('Formato de foto não suportado. Use JPG ou PNG.')); };
    img.src = u;
  });
  const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'peca';

  $('pFotos').addEventListener('change', async e => {
    const arquivos = [...e.target.files]; e.target.value = '';
    for (const arq of arquivos) {
      const prev = URL.createObjectURL(arq); fotosEdit.push(prev); desenhaFotos(); subindo++;
      try {
        const blob = await diminui(arq);
        const caminho = `${slug($('pNome').value || 'peca')}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
        const r = await fetch(`${URL_BASE}/storage/v1/object/fotos/${caminho}`, {
          method: 'POST', body: blob,
          headers: { apikey: SUPABASE.chave, Authorization: 'Bearer ' + sessao.access_token, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
        });
        if (!r.ok) throw new Error('Não deu para enviar a foto (erro ' + r.status + ')');
        fotosEdit[fotosEdit.indexOf(prev)] = `${URL_BASE}/storage/v1/object/public/fotos/${caminho}`;
      } catch (err) {
        fotosEdit.splice(fotosEdit.indexOf(prev), 1); $('msgPeca').textContent = err.message;
      } finally { URL.revokeObjectURL(prev); subindo--; desenhaFotos(); }
    }
  });

  $('formPeca').addEventListener('submit', async e => {
    e.preventDefault();
    if (subindo) { $('msgPeca').textContent = 'Espere as fotos terminarem de enviar.'; return; }
    const preco = paraNumero($('pPreco').value);
    if (preco != null && (isNaN(preco) || preco < 0)) { $('msgPeca').textContent = 'Preço inválido. Use só números, ex.: 189,99'; $('pPreco').focus(); return; }
    if (!$('pNome').value.trim()) { $('pNome').focus(); return; }
    const dados = {
      nome: $('pNome').value.trim(), preco, categoria: $('pCategoria').value.trim() || 'Vestidos',
      selo: $('pSelo').value.trim(), descricao: $('pDesc').value.trim(),
      oculto: !$('pVisivel').checked, esgotado: $('pEsgotado').checked, fotos: fotosEdit,
    };
    try {
      if (editando) {
        await api('/rest/v1/produtos?id=eq.' + encodeURIComponent(editando.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(dados) });
      } else {
        let id = slug(dados.nome); if (pecas.some(p => p.id === id)) id += '-' + Date.now().toString(36);
        const ordem = Math.max(0, ...pecas.map(p => p.ordem || 0)) + 10;
        await api('/rest/v1/produtos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id, ordem, videos: [], ...dados }) });
      }
      $('janelaPeca').close(); toast('Peça salva! Já está na loja.'); carregaPecas();
    } catch (err) { $('msgPeca').textContent = err.message; }
  });
  $('apagarPeca').addEventListener('click', async () => {
    if (!editando) return;
    $('janelaPeca').close();
    if (!await confirma('Apagar esta peça?', `"${editando.nome}" sai da loja para sempre. Se for só por um tempo, use "Esgotada" ou desmarque "Mostrar na loja".`)) { $('janelaPeca').showModal(); return; }
    try { await api('/rest/v1/produtos?id=eq.' + encodeURIComponent(editando.id), { method: 'DELETE' }); toast('Peça apagada'); carregaPecas(); }
    catch (err) { toast(err.message); }
  });

  /* ---------- Vendas ---------- */
  const hoje = new Date();
  const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  $('mes').value = mesAtual;
  // Os meses seguem o horário de Recife (UTC-3)
  const inicioMes = ym => { const [a, m] = ym.split('-').map(Number); return `${a}-${String(m).padStart(2, '0')}-01T00:00:00-03:00`; };
  const proxMes = ym => { let [a, m] = ym.split('-').map(Number); m++; if (m > 12) { m = 1; a++; } return `${a}-${String(m).padStart(2, '0')}`; };
  const mesDe = iso => new Date(new Date(iso).getTime() - 3 * 3600e3).toISOString().slice(0, 7);
  const nomeMes = ym => { const [a, m] = ym.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); };
  const qtdPecas = p => (p.itens || []).reduce((a, i) => a + (Number(i.q) || 1), 0);
  let pedidosMes = [];

  const carregaVendas = async () => {
    const ym = $('mes').value || mesAtual;
    try {
      pedidosMes = await api(`/rest/v1/pedidos?select=*&criado_em=gte.${encodeURIComponent(inicioMes(ym))}&criado_em=lt.${encodeURIComponent(inicioMes(proxMes(ym)))}&order=criado_em.desc`);
      desenhaVendas();
      // últimos 12 meses
      let ini = ym; for (let i = 0; i < 11; i++) { let [a, m] = ini.split('-').map(Number); m--; if (m < 1) { m = 12; a--; } ini = `${a}-${String(m).padStart(2, '0')}`; }
      const ano = await api(`/rest/v1/pedidos?select=criado_em,total,itens,status&criado_em=gte.${encodeURIComponent(inicioMes(ini))}&criado_em=lt.${encodeURIComponent(inicioMes(proxMes(ym)))}&status=in.(pago,enviado,entregue)`);
      const porMes = {}; let m = ini;
      for (let i = 0; i < 12; i++) { porMes[m] = { n: 0, pecas: 0, total: 0 }; m = proxMes(m); }
      ano.forEach(p => { const k = mesDe(p.criado_em); if (porMes[k]) { porMes[k].n++; porMes[k].pecas += qtdPecas(p); porMes[k].total += Number(p.total); } });
      $('tabelaMeses').querySelector('tbody').innerHTML = Object.entries(porMes).reverse().map(([k, v]) => `<tr><td>${nomeMes(k)}</td><td>${v.n}</td><td>${v.pecas}</td><td>${brl(v.total)}</td></tr>`).join('');
    } catch (err) { $('listaPedidos').innerHTML = `<p class="msg">${esc(err.message)}</p>`; }
  };
  const desenhaVendas = () => {
    const pagos = pedidosMes.filter(p => PAGOS.includes(p.status));
    const novos = pedidosMes.filter(p => p.status === 'novo');
    const total = pagos.reduce((a, p) => a + Number(p.total), 0);
    $('numeros').innerHTML = `
      <div class="num destaque"><span>Vendido em ${nomeMes($('mes').value)}</span><strong>${brl(total)}</strong></div>
      <div class="num"><span>Vendas pagas</span><strong>${pagos.length}</strong></div>
      <div class="num"><span>Peças vendidas</span><strong>${pagos.reduce((a, p) => a + qtdPecas(p), 0)}</strong></div>
      <div class="num"><span>Pedidos esperando pagamento</span><strong>${novos.length}</strong></div>`;
    $('listaPedidos').innerHTML = pedidosMes.length ? pedidosMes.map(p => `
      <div class="ped st-${p.status}">
        <div><div class="quem">${esc(p.cliente || 'Cliente')} · ${p.origem === 'loja' ? 'Loja física' : 'App'}</div>
          <div class="quando">${new Date(p.criado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${esc(p.pagamento)}${p.entrega ? ' · ' + esc(p.entrega) : ''}</div></div>
        <div class="val">${brl(p.total)}</div>
        <div class="itens">${(p.itens || []).map(i => `${Number(i.q) || 1}x ${esc(i.nome || i.id)}${i.preco == null && p.origem === 'app' ? ' (preço a confirmar)' : ''}`).join(' · ')}</div>
        ${p.cep || p.endereco ? `<div class="det" style="grid-column:1/-1">📦 ${esc(p.endereco)} · CEP ${esc(p.cep)} <button type="button" class="mini" data-etiqueta="${p.id}">Copiar para a etiqueta</button></div>` : ''}
        ${p.observacoes ? `<div class="det" style="grid-column:1/-1">Obs.: ${esc(p.observacoes)}</div>` : ''}
        <select data-ped="${p.id}" aria-label="Situação do pedido">
          ${[['novo', 'Novo · esperando pagamento'], ['pago', 'Pago'], ['enviado', 'Enviado'], ['entregue', 'Entregue'], ['cancelado', 'Cancelado']].map(([v, t]) => `<option value="${v}"${p.status === v ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>`).join('') : '<p class="vazio">Nenhum pedido neste mês ainda.</p>';
  };
  $('mes').addEventListener('change', carregaVendas);
  $('listaPedidos').addEventListener('click', async e => {
    const b = e.target.closest('[data-etiqueta]'); if (!b) return;
    const p = pedidosMes.find(x => x.id === b.dataset.etiqueta);
    const texto = `${p.cliente}\n${String(p.endereco).split(' · CPF ')[0].replace(/ · /g, '\n')}\nCEP ${p.cep}${String(p.endereco).includes(' · CPF ') ? '\nCPF ' + String(p.endereco).split(' · CPF ')[1] : ''}`;
    try { await navigator.clipboard.writeText(texto); toast('Endereço copiado. É só colar na etiqueta.'); } catch (err) { prompt('Copie o endereço:', texto); }
  });
  $('listaPedidos').addEventListener('change', async e => {
    const s = e.target.closest('select[data-ped]'); if (!s) return;
    const p = pedidosMes.find(x => x.id === s.dataset.ped);
    const muda = { status: s.value };
    if (s.value === 'pago' && !p.pago_em) muda.pago_em = new Date().toISOString();
    // Pedido com peça sem preço: pergunta o valor ao marcar como pago
    if (PAGOS.includes(s.value) && p.origem === 'app' && (p.itens || []).some(i => i.preco == null)) {
      const v = paraNumero(prompt('Este pedido tinha peça com preço a confirmar. Qual foi o valor total pago (só as peças)?', String(p.total).replace('.', ',')));
      if (v != null && !isNaN(v)) muda.total = v;
    }
    try { await api('/rest/v1/pedidos?id=eq.' + p.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(muda) }); Object.assign(p, muda); desenhaVendas(); toast('Pedido atualizado'); carregaVendas(); }
    catch (err) { toast(err.message); s.value = p.status; }
  });

  // Venda feita na loja física
  $('novaVenda').addEventListener('click', async () => {
    if (!pecas.length) { try { pecas = await api('/rest/v1/produtos?select=*&order=ordem.asc,nome.asc'); } catch (e) {} }
    $('vPeca').innerHTML = pecas.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}${p.preco != null ? ' · ' + brl(p.preco) : ''}</option>`).join('') + '<option value="">Outra peça (não está no app)</option>';
    $('vQtd').value = 1; $('vCliente').value = ''; $('msgVenda').textContent = '';
    const d = new Date(Date.now() - 3 * 3600e3); $('vData').value = d.toISOString().slice(0, 10);
    sugereValor(); $('janelaVenda').showModal();
  });
  const sugereValor = () => { const p = pecas.find(x => x.id === $('vPeca').value); $('vValor').value = p?.preco != null ? (p.preco * (+$('vQtd').value || 1)).toFixed(2).replace('.', ',') : ''; };
  $('vPeca').addEventListener('change', sugereValor); $('vQtd').addEventListener('input', sugereValor);
  $('formVenda').addEventListener('submit', async e => {
    e.preventDefault();
    const valor = paraNumero($('vValor').value);
    if (valor == null || isNaN(valor)) { $('msgVenda').textContent = 'Coloque o valor da venda.'; $('vValor').focus(); return; }
    const p = pecas.find(x => x.id === $('vPeca').value);
    const quando = ($('vData').value || new Date().toISOString().slice(0, 10)) + 'T12:00:00-03:00';
    try {
      await api('/rest/v1/pedidos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
        origem: 'loja', status: 'pago', criado_em: quando, pago_em: quando, cliente: $('vCliente').value.trim(),
        itens: [{ id: p?.id || '', nome: p?.nome || 'Outra peça', q: +$('vQtd').value || 1, preco: p?.preco ?? null }],
        total: valor, pagamento: $('vPag').value, entrega: 'Loja física',
      }) });
      $('janelaVenda').close(); toast('Venda salva!'); carregaVendas();
    } catch (err) { $('msgVenda').textContent = err.message; }
  });

  // Planilha do mês (abre no Excel ou no Google Planilhas)
  $('baixarCsv').addEventListener('click', () => {
    const linhas = [['Data', 'Origem', 'Cliente', 'Peças', 'Total (R$)', 'Pagamento', 'Entrega', 'CEP', 'Endereço', 'Observações', 'Situação']];
    pedidosMes.forEach(p => linhas.push([
      new Date(p.criado_em).toLocaleString('pt-BR'), p.origem === 'loja' ? 'Loja física' : 'App', p.cliente,
      (p.itens || []).map(i => `${i.q || 1}x ${i.nome || i.id}`).join(' + '), Number(p.total).toFixed(2).replace('.', ','),
      p.pagamento, p.entrega, p.cep, p.endereco, p.observacoes, p.status,
    ]));
    const csv = '\ufeff' + linhas.map(l => l.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `vendas-qr-jeans-${$('mes').value}.csv`; document.body.appendChild(a); a.click(); a.remove();
  });

  /* ---------- Começo ---------- */
  if (!$('telaNovaSenha').hidden) return;
  if (sessao?.access_token) entra().catch(() => sair()); else mostra('telaEntrar');
})();
