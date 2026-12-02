/* =====================================================================
   PÃO NA CHAPA · Ligação com o Supabase
   Preencha com os dados do projeto Supabase DO PÃO NA CHAPA
   (Supabase > Project Settings > API):
     supabaseUrl: "Project URL"
     supabaseKey: chave "publishable" (ou "anon public")
   NUNCA coloque aqui a chave "service_role" / "secret" nem a chave privada das notificações.
   Enquanto estiver vazio, o site abre normalmente, mas sem cardápio, login e pedidos.
===================================================================== */
// [SEGURANÇA] Pergunta comum: "a chave do banco está aberta no código?"
// Resposta: esta é a chave PÚBLICA (publishable/anon). Ela foi feita para ficar no navegador.
// Quem protege os dados é o banco: as regras RLS (supabase/schema.sql, seção 7) e as funções
// que conferem quem está logado. A chave secreta (service_role) só existe dentro do Supabase.
window.PNC_CONFIG = {
  supabaseUrl: 'https://xzytpqbkthctavnmdvte.supabase.co',
  supabaseKey: 'sb_publishable_MfMPh_KmWJHAjJhGv2aFBA_L22RdqQw',
  // notificações no celular: cole aqui a CHAVE PÚBLICA gerada em ferramentas/gerar-chaves-push.html
  // (a chave PRIVADA vai só nos Secrets do Supabase, nunca aqui). Vazio = sem notificações no celular.
  vapidPublica: 'BBjVVqJsZvAzl2-71QEom9H3Mw8G3mBMmfQqMJGv2mKX2WL5jnw5M9N8dlhMr8eA5_-k4cfqdojlAN6qQumm-hE'
};
