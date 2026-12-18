/* Service worker: faz o app abrir rápido e funcionar mesmo com internet fraca.
   Sempre que mudar produtos.js, fotos ou o visual, aumente o número da VERSAO
   (ex.: 'qr-v2' vira 'qr-v18') para as clientes receberem a novidade. */
const VERSAO = 'qr-v18';
const BASICOS = ['./', 'index.html', 'estilo.css', 'app.js', 'produtos.js', 'config-supabase.js', 'qrcode.js', 'acessibilidade.js', 'manifest.webmanifest', 'img/logo.png', 'img/icone-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const ehFoto = req.destination === 'image';
  if (ehFoto) {
    // Fotos: usa a cópia guardada; se não tiver, baixa e guarda.
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); return res;
    })));
  } else {
    // Páginas e código: tenta a internet primeiro (pega novidades), senão usa a cópia.
    e.respondWith(fetch(req).then(res => {
      const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./'))));
  }
});
