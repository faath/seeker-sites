# Seeker Sites - Sistema de Prospecção e Venda de Sites

SaaS completo para freelancers e agências que vendem criação de sites para negócios locais. Encontre empresas sem site, gere demonstrações automáticas com dados reais (Google Maps + Instagram), envie propostas pelo WhatsApp e gerencie todo o funil de vendas.

## 🚀 Funcionalidades Principais

- **Busca Inteligente**: Encontre empresas por nicho e localização, filtrando apenas as sem site
- **Geração Automática de Sites**: Landing pages profissionais criadas em segundos com dados reais
- **Editor Visual**: Personalize textos, cores, fotos e seções antes de publicar
- **Integração WhatsApp**: Mensagens personalizadas com link direto para o WhatsApp Web
- **CRM Kanban**: Pipeline visual (Novo → Site Gerado → Contactado → Negociação → Fechado/Perdido)
- **Dashboard Financeiro**: Métricas de vendas, funil, conversão e meta mensal
- **Multi-usuário**: Suporte a freelancers e equipes de agências

## 🛠 Stack Tecnológica

### Frontend
- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** + Radix UI (componentes acessíveis)
- **Zustand** (estado global) + React Hook Form + Zod
- **Recharts** (gráficos)

### Backend
- **Fastify** + TypeScript
- **Prisma ORM** + PostgreSQL (Supabase/Neon/Railway)
- **JWT** (access + refresh tokens)
- **Zod** (validação)

### Integrações (com Mocks para Desenvolvimento)
- **Google Places API** - Busca de empresas, avaliações, fotos, horários
- **Instagram Graph API** - Perfil público, posts, mídias
- **WhatsApp Web** - Links `wa.me` com mensagem pré-preenchida

## 📋 Pré-requisitos

- Node.js 20+
- PostgreSQL (local via Docker ou gerenciado: Supabase, Neon, Railway)
- pnpm (recomendado) ou npm/yarn

## ⚙️ Configuração

### 1. Clone e instale dependências

```bash
# Instalar dependências do monorepo
pnpm install

# Ou com npm
npm install
```

### 2. Configure variáveis de ambiente

#### Backend (`apps/api/.env`)

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/seeker_sites?schema=public"

# JWT (gere secrets seguros: openssl rand -base64 32)
JWT_SECRET="seu-jwt-secret-super-seguro-aqui-min-32-chars"
JWT_REFRESH_SECRET="seu-refresh-secret-diferente-do-jwt-min-32-chars"

# Server
PORT=3333
NODE_ENV=development
CORS_ORIGIN="http://localhost:3000"
FRONTEND_URL="http://localhost:3000"
SITE_BASE_DOMAIN="seekersites.app"

# Google Places API (opcional - usa mocks se vazio)
GOOGLE_PLACES_API_KEY=""

# Instagram/Meta Graph API (opcional - usa mocks se vazio)
INSTAGRAM_APP_ID=""
INSTAGRAM_APP_SECRET=""
INSTAGRAM_REDIRECT_URI="http://localhost:3000/auth/instagram/callback"

# Email (opcional)
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT=587
EMAIL_USER=""
EMAIL_PASS=""
EMAIL_FROM="Seeker Sites <noreply@seekersites.app>"

# Mocks (true para desenvolvimento sem chaves reais)
USE_MOCKS=true
```

#### Frontend (`apps/web/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:3333
```

### 3. Banco de dados

```bash
# Gerar cliente Prisma
cd apps/api && pnpm db:generate

# Criar tabelas (desenvolvimento)
pnpm db:push

# Popular com dados de demonstração
pnpm db:seed

# Ou abrir Prisma Studio
pnpm db:studio
```

### 4. Rodar em desenvolvimento

```bash
# Na raiz do projeto - roda frontend + backend
pnpm dev

# Ou separadamente:
pnpm dev:web    # Frontend em http://localhost:3000
pnpm dev:api    # Backend em http://localhost:3333
```

## 👤 Usuário de Demonstração

Após rodar o seed:

- **E-mail**: `joao@exemplo.com`
- **Senha**: `12345678`

Inclui:
- 16 empresas (8 estética SP, 4 barbearia RJ, 4 restaurante CE)
- 3 leads em diferentes estágios do funil
- 2 vendas registradas (R$ 250 + R$ 400 = R$ 650)
- 1 site publicado funcional
- 2 modelos de mensagem (amigável e direto)

## 📁 Estrutura do Projeto

```
seeker-sites/
├── apps/
│   ├── web/                 # Next.js Frontend (Seeker Sites SaaS)
│   │   ├── src/
│   │   │   ├── app/         # App Router pages
│   │   │   │   ├── (auth)/  # Login, cadastro, recuperação
│   │   │   │   ├── (dashboard)/  # Área logada
│   │   │   │   └── site/[slug]/  # Sites públicos
│   │   │   ├── components/  # UI + Dashboard + Site Builder
│   │   │   ├── lib/         # API client, auth store, utils
│   │   │   └── hooks/       # Custom hooks
│   │   └── ...
│   │
│   └── api/                 # Fastify Backend
│       ├── src/
│       │   ├── routes/      # Auth, Leads, Sites, Vendas, Config
│       │   ├── middleware/  # Auth, Error handling
│       │   ├── mocks/       # Google Places, Instagram mocks
│       │   └── utils/       # Prisma, Env
│       └── prisma/
│           ├── schema.prisma
│           └── seed.ts
│
├── nichesite-studio/        # Submódulo: FluxoZap - Builder de Fluxos WhatsApp (TanStack Start)
│   ├── src/
│   │   ├── components/flow/ # Canvas, Nodes, Sidebar, Simulator
│   │   ├── lib/             # flows, evolution, engine, supabase
│   │   └── routes/          # App routes (editor, auth, connect)
│   └── supabase/migrations/ # Schema SQL (flows, connections)
│
└── packages/
    └── shared/              # Tipos, schemas, constantes compartilhados
```

## 🔌 APIs Externas - Como Configurar

### Google Places API
1. Acesse [Google Cloud Console](https://console.cloud.google.com/)
2. Ative "Places API" e "Places API (New)"
2. Crie credenciais (API Key)
3. Restrinça a chave por HTTP referrers e APIs
4. Adicione no `.env`: `GOOGLE_PLACES_API_KEY=sua_chave`
5. Defina `USE_MOCKS=false`

### Instagram Graph API
1. Crie app no [Meta for Developers](https://developers.facebook.com/)
2. Adicione produto "Instagram Graph API"
3. Configure Instagram Basic Display ou Business Login
4. Adicione no `.env`:
   - `INSTAGRAM_APP_ID`
   - `INSTAGRAM_APP_SECRET`
   - `INSTAGRAM_REDIRECT_URI`
5. Implemente OAuth em `/auth/instagram` (futuro)

## 📦 Deploy

### Backend (Railway/Render/Fly.io)
```bash
cd apps/api
pnpm build
# Configure DATABASE_URL, JWT secrets, CORS_ORIGIN
# Deploy com comando: node dist/index.js
```

### Frontend (Vercel)
```bash
cd apps/web
# Conecte repositório na Vercel
# Configure NEXT_PUBLIC_API_URL para URL do backend
# Deploy automático
```

### Banco (Supabase/Neon)
1. Crie projeto
2. Copie connection string para `DATABASE_URL`
3. Rode migrations: `pnpm db:migrate deploy`

## 🧪 Testes

```bash
# Backend
cd apps/api && pnpm test

# Frontend
cd apps/web && pnpm test
```

## 📝 Scripts Úteis

```bash
# Raiz
pnpm dev              # Dev completo
pnpm build            # Build all
pnpm lint             # Lint all

# API
pnpm db:push          # Sync schema (dev)
pnpm db:migrate       # Migrations (prod)
pnpm db:seed          # Seed data
pnpm db:studio        # Prisma Studio

# Web
pnpm dev              # Next.js dev
pnpm build            # Next.js build
pnpm type-check       # TypeScript check
```

## 🔒 Segurança

- Senhas com bcrypt (cost 12)
- JWT access tokens (15min) + refresh tokens (7d)
- Rate limiting (100 req/min)
- CORS configurado
- Validação Zod em todas as rotas
- Helmet-like headers via Fastify Sensible

## 📄 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.

## 🤖 nichesite-studio (FluxoZap) - Builder de Fluxos WhatsApp

O submódulo `nichesite-studio` é o **FluxoZap**: um editor visual de fluxos de conversa para WhatsApp (Evolution API + Supabase).

### Funcionalidades
- **Canvas visual** drag-and-drop para montar fluxos
- **7 tipos de nós**: Gatilho, Pergunta, Mensagem, Botões, Atraso, Agendamento, Atendente
- **9 templates prontos**: Atendimento 24h, Recuperação de vendas, Agendamento, Cabeleireira, Barbeiro, Consulta, FAQ, Pesquisa, Blank
- **Simulador integrado** para testar fluxos no navegador
- **Validação em tempo real** (erros/avisos)
- **Auto-layout** e undo/redo
- **Deploy no Lovable** para preview instantâneo

### Stack
- TanStack Start (React 19) + TypeScript
- Tailwind CSS + Radix UI
- Supabase (Auth + Database + RLS)
- Evolution API (WhatsApp Baileys)

### Configuração
```bash
cd nichesite-studio
cp .env.example .env.local
# Preencha VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_ENGINE_URL
pnpm install
pnpm dev  # http://localhost:5173
```

### Deploy no Lovable
Conectado ao [Lovable](https://lovable.dev) - pushes na branch `main` sincronizam automaticamente.

### Submódulo Git
```bash
# Clonar com submódulo
git clone --recurse-submodules https://github.com/faath/seeker-sites.git

# Ou inicializar depois
git submodule update --init --recursive

# Atualizar submódulo
git submodule update --remote nichesite-studio
```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit (`git commit -m 'feat: nova funcionalidade'`)
4. Push (`git push origin feature/nova-funcionalidade`)
5. Abra Pull Request

## 📞 Suporte

- Issues: [GitHub Issues](https://github.com/seu-usuario/seeker-sites/issues)
- Docs: [Wiki](https://github.com/seu-usuario/seeker-sites/wiki)

---

**Seeker Sites** - Transforme prospecção em vendas com sites que vendem por você. 🚀