/* Espaço QR · painel da loja (login, peças, fotos e vendas).
   Conversa direto com o Supabase pela internet. Não precisa mexer aqui. */
(() => {
  const $ = id => document.getElementById(id);
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2400); };
  const telas = ['semBanco', 'telaEntrar', 'telaNovaSenha', 'telaPecas', 'telaVendas', 'telaLoja', 'telaAvaliacoes'];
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
    if (!email) { $('email').focus(); $('msgEntrar').className = 'msg'; $('msgEntrar').textContent = 'Escreva seu e-mail acima e toque de novo em "Primeiro acesso ou esqueci minha senha".'; return; }
    try {
      await auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email });
      $('msgEntrar').className = 'msg ok'; $('msgEntrar').textContent = 'Enviamos um e-mail com o link para você criar sua senha. Ele vale por 1 hora; olhe também o Spam.';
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
    contaPendentes();
    vaiPara('pecas');
  };

  /* ---------- Abas ---------- */
  const vaiPara = aba => {
    $('abas').querySelectorAll('button').forEach(b => b.dataset.aba === aba ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (aba === 'pecas') { mostra('telaPecas'); carregaPecas(); } else if (aba === 'loja') { mostra('telaLoja'); carregaConfig(); } else if (aba === 'avaliacoes') { mostra('telaAvaliacoes'); carregaAvaliacoes(); } else { mostra('telaVendas'); carregaVendas(); }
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
        <div class="itens">${(p.itens || []).map(i => `${Number(i.q) || 1}x ${esc(i.nome || i.id)}${i.tam ? ' (' + (i.tam === '?' ? 'tam. a combinar' : 'tam. ' + esc(i.tam)) + ')' : ''}${i.preco == null && p.origem === 'app' ? ' (preço a confirmar)' : ''}`).join(' · ')}</div>
        ${p.cep || p.endereco ? `<div class="det" style="grid-column:1/-1">📦 ${esc(p.endereco)} · CEP ${esc(p.cep)}</div>` : ''}
        <div class="acoes-ped">
          <button type="button" class="mini" data-nota="${p.id}">🧾 Imprimir notinha</button>
          ${p.cep || p.endereco ? `<button type="button" class="mini" data-declara="${p.id}">📄 Declaração dos Correios</button><button type="button" class="mini" data-etiqueta="${p.id}">📋 Copiar para a etiqueta</button>` : ''}
        </div>
        ${p.observacoes ? `<div class="det" style="grid-column:1/-1">Obs.: ${esc(p.observacoes)}</div>` : ''}
        <select data-ped="${p.id}" aria-label="Situação do pedido">
          ${[['novo', 'Novo · esperando pagamento'], ['pago', 'Pago'], ['enviado', 'Enviado'], ['entregue', 'Entregue'], ['cancelado', 'Cancelado']].map(([v, t]) => `<option value="${v}"${p.status === v ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>`).join('') : '<p class="vazio">Nenhum pedido neste mês ainda.</p>';
  };
  $('mes').addEventListener('change', carregaVendas);
  $('listaPedidos').addEventListener('click', async e => {
    const n = e.target.closest('[data-nota],[data-declara]');
    if (n) { const p = pedidosMes.find(x => x.id === (n.dataset.nota || n.dataset.declara)); imprime(p, n.dataset.nota ? 'nota' : 'declaracao'); return; }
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


  /* ---------- Avaliações: aprovar, esconder, apagar ---------- */
  let avaliacoes = [];
  const contaPendentes = async () => {
    try {
      const p = await api('/rest/v1/avaliacoes?select=id&aprovado=eq.false');
      $('avPendentes').hidden = !p.length; $('avPendentes').textContent = p.length;
    } catch (e) { /* tabela ainda não criada */ }
  };
  const carregaAvaliacoes = async () => {
    try { avaliacoes = await api('/rest/v1/avaliacoes?select=*&order=aprovado.asc,criado_em.desc'); }
    catch (e) { $('listaAvAdm').innerHTML = '<p class="vazio">Não deu para carregar as avaliações.</p>'; return; }
    $('avPendentes').hidden = !avaliacoes.some(a => !a.aprovado); $('avPendentes').textContent = avaliacoes.filter(a => !a.aprovado).length;
    $('listaAvAdm').innerHTML = avaliacoes.length ? avaliacoes.map(a => `
      <div class="av-adm ${a.aprovado ? 'ok' : 'nova'}">
        <div class="av-topo"><span class="av-est">${'★'.repeat(a.nota)}${'☆'.repeat(5 - a.nota)}</span><span class="tg ${a.aprovado ? '' : 'sem'}">${a.aprovado ? 'Aparece na loja' : 'Esperando aprovação'}</span></div>
        <p class="av-txt">${esc(a.texto)}</p>
        <p class="av-quem"><b>${esc(a.nome)}</b>${a.cidade ? ' · ' + esc(a.cidade) : ''}${a.peca ? ' · ' + esc(a.peca) : ''} · ${new Date(a.criado_em).toLocaleDateString('pt-BR')}</p>
        <div class="av-acoes">
          ${a.aprovado ? `<button type="button" class="btn claro-btn" data-av-esconde="${a.id}">Esconder da loja</button>` : `<button type="button" class="btn verde" data-av-aprova="${a.id}">✓ Aprovar</button>`}
          <button type="button" class="btn claro-btn" data-av-apaga="${a.id}">Apagar</button>
        </div>
      </div>`).join('') : '<p class="vazio">Nenhuma avaliação ainda. Quando alguém avaliar pela loja, aparece aqui.</p>';
  };
  $('listaAvAdm').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.avAprova || b.dataset.avEsconde || b.dataset.avApaga; if (!id) return;
    try {
      if (b.dataset.avApaga) {
        if (!confirm('Apagar esta avaliação para sempre?')) return;
        await api('/rest/v1/avaliacoes?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        toast('Avaliação apagada');
      } else {
        await api('/rest/v1/avaliacoes?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ aprovado: !!b.dataset.avAprova }) });
        toast(b.dataset.avAprova ? 'Aprovada! Já aparece na loja.' : 'Escondida da loja');
      }
      carregaAvaliacoes();
    } catch (err) { toast(err.message); }
  });

  /* ---------- Dados da notinha (tabela loja_config) ---------- */
  const PADRAO = {
    nome: 'Espaço QR', razao: 'Josemar Francisco Ribeiro - ME (QR Jeans & Confecções)', doc: '32.931.208/0001-10', end: '', cidade: 'Jaboatão dos Guararapes', uf: 'PE', cep: '54250-580', fone: '(81) 99671-1932',
    troca: 'Envios pelos Correios não têm troca por tamanho ou modelo. Se você se arrepender da compra, tem até 7 dias corridos depois de receber para desistir (art. 49 do Código de Defesa do Consumidor): avise a gente pelo WhatsApp e leve a peça a uma agência dos Correios para postar a devolução dentro desse prazo, sem uso, com etiqueta e na embalagem original. Assim que a peça chegar, devolvemos o valor pago e o custo do envio da devolução. Se a peça tiver algum defeito, fale com a gente pelo WhatsApp em até 90 dias.',
    msg: 'Gratidão por escolher a QR! Que esta peça esteja com você nos seus momentos especiais e traga todo o seu brilho. Poste sua foto e marque @espacoqr. 💛',
  };
  const CFG = { nome: 'cNome', razao: 'cRazao', doc: 'cDoc', end: 'cEnd', cidade: 'cCidade', uf: 'cUf', cep: 'cCep', fone: 'cFone', troca: 'cTroca', msg: 'cMsg' };
  let config = { ...PADRAO };
  const leConfig = async () => {
    try { (await api('/rest/v1/loja_config?select=chave,valor')).forEach(r => { if (r.valor !== '') config[r.chave] = r.valor; }); } catch (e) { /* usa o padrão */ }
    return config;
  };
  const carregaConfig = async () => {
    await leConfig();
    Object.entries(CFG).forEach(([k, id]) => $(id).value = config[k] || '');
  };
  $('formLoja').addEventListener('submit', async e => {
    e.preventDefault();
    const linhas = Object.entries(CFG).map(([k, id]) => ({ chave: k, valor: $(id).value.trim() }));
    try {
      await api('/rest/v1/loja_config', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(linhas) });
      linhas.forEach(l => config[l.chave] = l.valor || PADRAO[l.chave]);
      $('msgLoja').className = 'msg ok'; $('msgLoja').textContent = 'Dados salvos!';
    } catch (err) { $('msgLoja').className = 'msg'; $('msgLoja').textContent = err.message; }
  });

  /* ---------- Notinha e Declaração de Conteúdo (para imprimir ou salvar em PDF) ---------- */
  const imprime = async (p, tipo) => {
    const janela = window.open('', '_blank');
    if (!janela) { toast('Libere as janelas (pop-ups) deste site para imprimir.'); return; }
    janela.document.write('<p style="font-family:sans-serif;padding:20px">Preparando…</p>');
    await leConfig();
    const c = config;
    const num = p.numero ? String(p.numero).padStart(4, '0') : p.id.slice(0, 6).toUpperCase();
    const data = new Date(p.criado_em).toLocaleDateString('pt-BR');
    const itens = (p.itens || []).map(i => ({ nome: i.nome || i.id, tam: i.tam || '', q: Number(i.q) || 1, preco: i.preco }));
    const soma = itens.reduce((a, i) => a + (i.preco != null ? i.preco * i.q : 0), 0);
    const totalPecas = Number(p.total) || soma;
    const frete = Number(p.frete) || 0;
    const [endSemCpf, cpf] = String(p.endereco || '').split(' · CPF ');
    const lojaEnd = [c.end, [c.cidade, c.uf].filter(Boolean).join('/'), c.cep && 'CEP ' + c.cep].filter(Boolean).join(' · ');
    const docTxt = c.doc ? (c.doc.replace(/\D/g, '').length > 11 ? 'CNPJ ' : 'CPF ') + c.doc.replace(/^(CNPJ|CPF)\s*/i, '') : '';
    const falta = v => v ? esc(v) : '<span class="falta">preencher na aba Notinha</span>';
    const base = location.href.replace(/admin\.html.*$/, '');
    const css = `
      *{box-sizing:border-box} body{font:14px/1.5 Jost,Arial,sans-serif;color:#171717;margin:0;background:#eee}
      .folha{background:#fff;width:190mm;min-height:120mm;margin:10mm auto;padding:12mm;border-radius:4px}
      .topo{display:flex;align-items:center;gap:14px;border-bottom:3px solid #b08a3e;padding-bottom:10px;margin-bottom:14px}
      .topo img{width:58px;height:58px} .topo h1{font:800 22px Montserrat,Arial,sans-serif;margin:0} .topo p{margin:0;color:#5f5a52;font-size:12px}
      .num{margin-left:auto;text-align:right;font-size:12px;color:#5f5a52} .num b{display:block;font:800 18px Montserrat,Arial;color:#171717}
      h2{font:700 13px Montserrat,Arial;text-transform:uppercase;letter-spacing:.04em;color:#b08a3e;margin:16px 0 6px}
      table{width:100%;border-collapse:collapse} th,td{padding:7px 6px;border-bottom:1px solid #e6e0d5;text-align:left;vertical-align:top} th{font-size:12px;color:#5f5a52} td.v,th.v{text-align:right;white-space:nowrap}
      .tot td{font-weight:700;border-bottom:0} .tot.final td{font:800 16px Montserrat,Arial;border-top:2px solid #171717}
      .caixa{border:1px solid #e6e0d5;border-radius:8px;padding:10px 12px;margin-top:8px;text-align:justify}
      .msg{background:#f7f4ee;border-left:4px solid #b08a3e;padding:12px 14px;margin-top:16px;font-size:15px}
      .rod{margin-top:16px;font-size:11px;color:#5f5a52;text-align:center}
      .falta{color:#b3261e;font-style:italic}
      .duas{display:grid;grid-template-columns:1fr 1fr;gap:12px} .duas .caixa{margin:0}
      .ass{margin-top:40px;display:flex;justify-content:space-between;gap:30px} .ass div{flex:1;border-top:1px solid #171717;padding-top:4px;text-align:center;font-size:12px}
      .bt{position:fixed;top:12px;right:12px;font:600 15px Arial;padding:12px 20px;border-radius:999px;border:0;background:#b08a3e;color:#fff;cursor:pointer}
      @media print{body{background:#fff}.folha{margin:0;width:auto;border-radius:0}.bt{display:none}@page{margin:10mm}}`;
    const topo = titulo => `<div class="topo"><img src="${base}img/logo.png" alt=""><div><h1>${esc(c.nome)}</h1><p>${c.razao ? esc(c.razao) + (docTxt ? ' · ' + esc(docTxt) : '') + '<br>' : (docTxt ? esc(docTxt) + '<br>' : '')}${esc(lojaEnd)}${c.fone ? ' · ' + esc(c.fone) : ''}</p></div><div class="num">${titulo}<b>Nº ${num}</b>${data}</div></div>`;
    let corpo;
    if (tipo === 'nota') {
      corpo = `<div class="folha">${topo('Recibo de venda')}
        <div class="duas"><div class="caixa"><b>Cliente</b><br>${esc(p.cliente || '—')}${cpf ? '<br>CPF ' + esc(cpf) : ''}</div>
        <div class="caixa"><b>Entrega</b><br>${esc(p.entrega || 'Retirada na loja')}${endSemCpf ? '<br>' + esc(endSemCpf) + (p.cep ? ' · CEP ' + esc(p.cep) : '') : ''}</div></div>
        <h2>Peças</h2>
        <table><thead><tr><th>Peça</th><th class="v">Qtd.</th><th class="v">Valor un.</th><th class="v">Subtotal</th></tr></thead><tbody>
        ${itens.map(i => `<tr><td>${esc(i.nome)}${i.tam ? `<br><small>${i.tam === '?' ? 'Tamanho a combinar' : 'Tamanho ' + esc(i.tam)}</small>` : ''}</td><td class="v">${i.q}</td><td class="v">${i.preco != null ? brl(i.preco) : '—'}</td><td class="v">${i.preco != null ? brl(i.preco * i.q) : '—'}</td></tr>`).join('')}
        <tr class="tot"><td colspan="3">Peças</td><td class="v">${brl(totalPecas)}</td></tr>
        ${frete ? `<tr class="tot"><td colspan="3">Frete</td><td class="v">${brl(frete)}</td></tr>` : ''}
        <tr class="tot final"><td colspan="3">Total</td><td class="v">${brl(totalPecas + frete)}</td></tr></tbody></table>
        <p><b>Pagamento:</b> ${esc(p.pagamento || '—')} · <b>Situação:</b> ${esc({ novo: 'aguardando pagamento', pago: 'pago', enviado: 'pago e enviado', entregue: 'entregue', cancelado: 'cancelado' }[p.status] || p.status)}</p>
        <h2>Trocas</h2><div class="caixa">${esc(c.troca)}</div>
        <div class="msg">${esc(c.msg)}</div>
        <p class="rod">Este documento é um recibo de venda e não substitui a nota fiscal.</p></div>`;
    } else {
      corpo = `<div class="folha">
        <div class="topo"><div><h1>Declaração de Conteúdo</h1><p>Para envio pelos Correios · Pedido nº ${num} · ${data}</p></div></div>
        <div class="duas">
          <div class="caixa"><b>REMETENTE</b><br>Nome: ${esc(c.razao || c.nome)}<br>Endereço: ${falta(c.end)}<br>Cidade/UF: ${falta([c.cidade, c.uf].filter(Boolean).join('/'))}<br>CEP: ${falta(c.cep)}<br>CPF/CNPJ: ${falta(c.doc)}</div>
          <div class="caixa"><b>DESTINATÁRIO</b><br>Nome: ${esc(p.cliente || '')}<br>Endereço: ${esc(endSemCpf || '')}<br>CEP: ${esc(p.cep || '')}<br>CPF/CNPJ: ${cpf ? esc(cpf) : '______________________'}</div>
        </div>
        <h2>Identificação dos bens</h2>
        <table><thead><tr><th>Item</th><th>Conteúdo</th><th class="v">Quant.</th><th class="v">Valor (R$)</th></tr></thead><tbody>
        ${itens.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.nome)} (peça de vestuário)</td><td class="v">${i.q}</td><td class="v">${i.preco != null ? (i.preco * i.q).toFixed(2).replace('.', ',') : ''}</td></tr>`).join('')}
        <tr class="tot"><td colspan="2">Totais</td><td class="v">${itens.reduce((a, i) => a + i.q, 0)}</td><td class="v">${totalPecas.toFixed(2).replace('.', ',')}</td></tr>
        <tr class="tot"><td colspan="3">Peso total (kg)</td><td class="v">________</td></tr></tbody></table>
        <h2>Declaração</h2>
        <div class="caixa">Declaro que não me enquadro no conceito de contribuinte previsto no art. 4º da Lei Complementar nº 87/1996, uma vez que não realizo, com habitualidade ou em volume que caracterize intuito comercial, operações de circulação de mercadoria, ainda que se iniciem no exterior, ou estou dispensado da emissão da nota fiscal por força da legislação tributária vigente, responsabilizando-me, nos termos da lei e a quem de direito, por informações inverídicas.</div>
        <div class="ass"><div>Local e data</div><div>Assinatura do remetente</div></div>
        <p class="rod">Imprima, assine e cole do lado de fora da embalagem (dentro de um envelope plástico). Confira na agência se a loja pode usar a declaração ou se precisa de nota fiscal.</p></div>`;
    }
    janela.document.open();
    janela.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tipo === 'nota' ? 'Notinha' : 'Declaração'} ${num} · ${esc(c.nome)}</title><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800&family=Jost:wght@400;600&display=swap" rel="stylesheet"><style>${css}</style></head><body><button class="bt" onclick="print()">🖨️ Imprimir ou salvar PDF</button>${corpo}</body></html>`);
    janela.document.close();
  };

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
      (p.itens || []).map(i => `${i.q || 1}x ${i.nome || i.id}${i.tam ? ' (' + i.tam + ')' : ''}`).join(' + '), Number(p.total).toFixed(2).replace('.', ','),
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
