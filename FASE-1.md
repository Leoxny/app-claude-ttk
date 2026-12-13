# Fase 1: decisões e desvios

- **Sessões:** Auth.js v5 com provider de credenciais só suporta sessão JWT (cookie httpOnly, 12 h). A arquitetura previa sessão em banco; a lista de sessões ativas e a revogação ficam na Fase 8 (Ajustes > Segurança).
- **shadcn/ui:** ainda não inicializado. Os componentes da Fase 1 são Tailwind puro; o shadcn entra junto com tabelas, modais e formulários ricos da Fase 2.
- **Rate limit de login:** em memória (uma instância). Migra para Redis na Fase 8.
- **Migrações:** escritas em SQL à mão (inclui RLS, que o Prisma não gera). `prisma migrate deploy` não aplica RLS por conta própria; use o SQL versionado.
- **Redis/BullMQ:** previstos no docker-compose, ainda sem uso (começam na Fase 2, com o download de imagens).
- **Menu:** itens de fases futuras aparecem desabilitados com a fase indicada; nenhum botão sem função.
- **Prisma Client:** gerado com `engineType = "client"` + `@prisma/adapter-pg` (sem engine nativo em Rust).
