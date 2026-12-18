/* =====================================================================
   QR JEANS · LIGAÇÃO COM O BANCO DE DADOS (Supabase)
   Pegue os dois valores em: Supabase → seu projeto → Project Settings → API
   (ou no botão "Connect"). Use a "Project URL" e a chave "anon public"
   (também chamada de "publishable key").
   Essa chave pode ficar pública: quem protege os dados são as regras
   de segurança criadas pelo arquivo supabase/1-banco-de-dados.sql.
   NUNCA cole aqui a chave "service_role" ou "secret".
   Enquanto estiver vazio, o app usa as peças do arquivo produtos.js.
   ===================================================================== */
const SUPABASE = {
  url: '',    // ex.: 'https://abcdefgh.supabase.co'
  chave: '',  // ex.: 'eyJhbGciOi...' ou 'sb_publishable_...'
};
