# Praticário

Plataforma demonstrativa de aprendizagem corporativa. Reúne uma landing page, percursos de aprendizagem e áreas para colaborador, gestor e administrador. As empresas, pessoas e atividades fornecidas para demonstração são fictícias; o seletor de perfil não representa autenticação de produção.

## Estrutura

- `src/`: interface React e estilos.
- `worker/index.js`: API no Cloudflare Workers.
- `migrations/`: criação do esquema D1 e dados fictícios iniciais.
- `netlify/edge-functions/security-headers.js`: nonce por resposta HTML e política CSP.
- `netlify.toml`: configuração do build.
- `public/_redirects` e `public/_headers`: proxy da API, rotas da SPA, CSP e cabeçalhos no deploy estático.
- `wrangler.toml`: vínculo do Worker com o banco D1 do projeto.

## Rodar localmente

1. Instale as dependências com `npm ci`.
2. Copie `.env.example` para `.env.local`.
3. Inicie a interface com `npm run dev`.

O exemplo de ambiente usa a API Cloudflare compartilhada pela demonstração. Para um ambiente isolado, configure seu próprio `VITE_API_BASE_URL` e o segredo `DEMO_JWT_SECRET` no Worker.

## Banco e API

O Worker `praticario-api` usa o banco D1 `praticario-prod`. O arquivo `migrations/0001_initial.sql` cria as tabelas e índices; `migrations/0002_demo_seed.sql` cria a empresa, os perfis e os conteúdos fictícios. Não reaplique a carga inicial a um banco que já tenha dados próprios.

O segredo de sessão `DEMO_JWT_SECRET` deve permanecer como segredo do Worker e nunca ser colocado neste repositório nem em variáveis `VITE_*`.

## Netlify

O projeto publica o diretório `dist` com `npm run build`. O arquivo `public/_redirects` encaminha `/api/*` ao Worker Cloudflare e aplica o fallback da aplicação de página única. `public/_headers` define a CSP e os cabeçalhos de segurança na publicação estática. Em builds conectados ao Git, a função de borda também cria um nonce por resposta HTML e envia CSP com `strict-dynamic`.

O site de produção deste projeto é `https://patricario.netlify.app`.

## Regras da demonstração

- Trilhas podem ser atribuídas a uma equipe, função ou pessoa. A atribuição cria registros individuais para quem se enquadra na regra.
- Se duas regras alcançarem a mesma pessoa e trilha, não há duplicação; prevalece a obrigatoriedade mais rigorosa e o prazo mais próximo.
- O progresso considera aulas concluídas. A trilha só é concluída quando todas as aulas e avaliações obrigatórias forem concluídas e aprovadas.
- As avaliações exigem nota mínima de 80% e permitem até três tentativas.
- Certificados são criados após todos os requisitos da trilha.
- Gestores consultam e atribuem trilhas apenas à própria equipe. Administradores organizam cursos, trilhas, equipes e atribuições.
- Alertas são internos ao sistema. Não há folha, SSO, cobrança ou integração de videoconferência.
