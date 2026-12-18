/* =====================================================================
   QR JEANS · ACESSIBILIDADE
   - VLibras: tradução para Libras (ferramenta oficial e gratuita do gov.br)
   - Letra maior / menor, alto contraste, links sublinhados
   - Ouvir em voz alta (usa a voz do próprio celular ou computador)
   As escolhas ficam guardadas no aparelho da pessoa.
   ===================================================================== */
(() => {
  const GUARDA = 'qr-acess';
  let salvo = {}; try { salvo = JSON.parse(localStorage.getItem(GUARDA) || '{}'); } catch (e) { /* ignora */ }
  const conf = Object.assign({ zoom: 1, contraste: false, sublinhar: false }, salvo);
  const html = document.documentElement;

  const aplica = () => {
    html.style.zoom = conf.zoom === 1 ? '' : conf.zoom;
    html.style.setProperty('--z', conf.zoom);
    html.classList.toggle('alto-contraste', conf.contraste);
    html.classList.toggle('sublinhar', conf.sublinhar);
    localStorage.setItem(GUARDA, JSON.stringify(conf));
    const z = document.getElementById('acZoom'); if (z) z.textContent = Math.round(conf.zoom * 100) + '%';
    const c = document.getElementById('acContraste'); if (c) c.setAttribute('aria-pressed', conf.contraste);
    const s = document.getElementById('acSublinhar'); if (s) s.setAttribute('aria-pressed', conf.sublinhar);
  };
  aplica();

  /* ---------- Voz ---------- */
  const temVoz = 'speechSynthesis' in window;
  const fala = texto => {
    if (!temVoz || !texto) return;
    speechSynthesis.cancel();
    const pedacos = texto.replace(/\s+/g, ' ').match(/[^.!?\n]{1,220}[.!?]?/g) || [];
    const vozBR = speechSynthesis.getVoices().find(v => /pt[-_]BR/i.test(v.lang));
    pedacos.forEach(p => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = 'pt-BR'; u.rate = 0.95; if (vozBR) u.voice = vozBR;
      speechSynthesis.speak(u);
    });
  };
  const para = () => temVoz && speechSynthesis.cancel();
  window.QRFala = { fala, para, temVoz };

  // O que ler: a janela aberta (peça ou sacola) ou o conteúdo principal
  const textoParaLer = () => {
    const aberta = [...document.querySelectorAll('dialog[open]')].filter(d => d.id !== 'painelAcess').pop();
    const alvo = aberta || document.querySelector('main') || document.body;
    const copia = alvo.cloneNode(true);
    copia.querySelectorAll('[hidden],script,style,[aria-hidden="true"],.so-visual').forEach(n => n.remove());
    copia.querySelectorAll('img[alt]').forEach(i => i.replaceWith(i.alt ? ' ' + i.alt + '. ' : ''));
    copia.querySelectorAll('h1,h2,h3,p,li,label,button,a,div').forEach(n => n.append('. '));
    return copia.textContent.replace(/(\s*\.\s*)+/g, '. ').replace(/\s+/g, ' ').trim();
  };

  /* ---------- Botão e painel ---------- */
  const monta = () => {
    const bt = document.createElement('button');
    bt.type = 'button'; bt.id = 'btAcess'; bt.className = 'bt-acess';
    bt.setAttribute('aria-label', 'Acessibilidade: letra maior, contraste e leitura em voz alta');
    bt.innerHTML = '<span aria-hidden="true">Aa</span>';
    const pn = document.createElement('dialog');
    pn.id = 'painelAcess'; pn.className = 'painel-acess'; pn.setAttribute('aria-labelledby', 'acTit');
    pn.innerHTML = `
      <button class="fechar" type="button" data-fechar aria-label="Fechar">×</button>
      <h2 id="acTit">Acessibilidade</h2>
      <p class="ac-grupo">Tamanho da letra</p>
      <div class="ac-linha">
        <button type="button" class="ac-bt" id="acMenos" aria-label="Diminuir letra">A−</button>
        <span id="acZoom" class="ac-zoom" aria-live="polite">100%</span>
        <button type="button" class="ac-bt" id="acMais" aria-label="Aumentar letra">A+</button>
      </div>
      <button type="button" class="ac-op" id="acContraste" aria-pressed="false">Alto contraste</button>
      <button type="button" class="ac-op" id="acSublinhar" aria-pressed="false">Destacar links</button>
      ${temVoz ? `<p class="ac-grupo">Ouvir em voz alta</p>
      <div class="ac-linha">
        <button type="button" class="ac-op" id="acOuvir">▶ Ouvir esta tela</button>
        <button type="button" class="ac-op" id="acParar">■ Parar</button>
      </div>` : ''}
      <p class="ac-grupo">Libras</p>
      <p class="ac-nota">Toque no botão azul de Libras, no canto da tela, e depois toque em qualquer texto para ver a tradução.</p>
      <p class="ac-grupo">Atendimento</p>
      <p class="ac-nota">Todo o atendimento do Espaço QR pode ser feito só por mensagem escrita no WhatsApp, sem ligação. Se preferir áudio, também pode. É só escolher na sacola.</p>
      <button type="button" class="ac-op" id="acPadrao">Voltar ao normal</button>`;
    document.body.append(bt, pn);
    bt.addEventListener('click', () => { pn.showModal(); aplica(); });
    pn.addEventListener('click', e => { if (e.target === pn || e.target.closest('[data-fechar]')) pn.close(); });
    const muda = d => { conf.zoom = Math.min(1.8, Math.max(0.9, Math.round((conf.zoom + d) * 10) / 10)); aplica(); };
    pn.querySelector('#acMais').onclick = () => muda(0.1);
    pn.querySelector('#acMenos').onclick = () => muda(-0.1);
    pn.querySelector('#acContraste').onclick = () => { conf.contraste = !conf.contraste; aplica(); };
    pn.querySelector('#acSublinhar').onclick = () => { conf.sublinhar = !conf.sublinhar; aplica(); };
    pn.querySelector('#acPadrao').onclick = () => { Object.assign(conf, { zoom: 1, contraste: false, sublinhar: false }); para(); aplica(); };
    if (temVoz) {
      pn.querySelector('#acOuvir').onclick = () => { pn.close(); fala(textoParaLer()); };
      pn.querySelector('#acParar').onclick = para;
    }
    aplica();
  };

  const inicia = () => monta();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicia); else inicia();
})();
