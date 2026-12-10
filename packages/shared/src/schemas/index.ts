import { z } from 'zod';
import type {
  NichoPredefinido,
  EstadoBR,
  LeadStatus,
  PerdidoMotivo,
  FormaPagamento,
  PagamentoStatus,
  MensagemTom,
  MensagemTipo,
  SiteStatus,
  SiteSecao,
} from '../constants';

export const nichoPredefinidoSchema = z.enum([
  'estética',
  'barbearia',
  'salão de beleza',
  'restaurante',
  'lanchonete',
  'pizzaria',
  'academia',
  'pet shop',
  'farmácia',
  'advocacia',
  'contabilidade',
  'clínica odontológica',
  'loja de roupas',
  'mecânica',
  'imobiliária',
]);

export const estadoBRSchema = z.enum([
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]);

export const leadStatusSchema = z.enum([
  'NOVO',
  'SITE_GERADO',
  'CONTACTADO',
  'NEGOCIACAO',
  'FECHADO',
  'PERDIDO',
]);

export const perdidoMotivoSchema = z.enum([
  'sem_interesse',
  'numero_invalido',
  'ja_tem_site',
  'outro',
]);

export const formaPagamentoSchema = z.enum([
  'pix',
  'dinheiro',
  'cartao',
  'boleto',
  'outro',
]);

export const pagamentoStatusSchema = z.enum([
  'a_receber',
  'recebido',
]);

export const mensagemTomSchema = z.enum([
  'amigavel',
  'direto',
  'formal',
]);

export const mensagemTipoSchema = z.enum([
  'abordagem',
  'followup',
]);

export const siteStatusSchema = z.enum([
  'rascunho',
  'publicado',
  'desativado',
]);

export const siteSecaoSchema = z.enum([
  'header',
  'hero',
  'sobre',
  'servicos',
  'galeria',
  'avaliacoes',
  'contato',
  'footer',
]);

export const telefoneSchema = z.string().regex(/^\+?55\d{10,11}$/, 'Telefone deve estar no formato +55DDD9XXXXXXXX');

export const cnpjSchema = z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, 'CNPJ inválido');

export const cepSchema = z.string().regex(/^\d{5}-?\d{3}$/, 'CEP inválido');

export const slugSchema = z.string().regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens').min(3).max(100);

export const moedaBRSchema = z.number().nonnegative().multipleOf(0.01);

export const avaliacaoSchema = z.object({
  autor: z.string().min(1),
  fotoAutor: z.string().url().optional(),
  texto: z.string().min(1),
  estrelas: z.number().int().min(1).max(5),
  data: z.string().datetime(),
  origem: z.literal('google_maps'),
});

export const postInstagramSchema = z.object({
  tipo: z.enum(['foto', 'video', 'carousel']),
  urlMidia: z.string().url(),
  legenda: z.string().optional(),
  data: z.string().datetime(),
  origem: z.literal('instagram'),
});

export const enderecoSchema = z.object({
  rua: z.string().min(1),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  bairro: z.string().min(1),
  cidade: z.string().min(1),
  estado: estadoBRSchema,
  cep: cepSchema.optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export const horarioFuncionamentoSchema = z.object({
  diaSemana: z.number().int().min(0).max(6),
  abre: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  fecha: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  fechado: z.boolean().default(false),
});

export const leadSchema = z.object({
  id: z.string().uuid(),
  usuarioId: z.string().uuid(),
  nomeEmpresa: z.string().min(1).max(200),
  segmento: z.string().min(1).max(100),
  endereco: enderecoSchema,
  telefone: telefoneSchema,
  whatsapp: telefoneSchema.optional(),
  email: z.string().email().optional().nullable(),
  instagram: z.string().url().optional().nullable(),
  notaGoogle: z.number().min(0).max(5).optional().nullable(),
  numeroAvaliacoes: z.number().int().nonnegative().default(0),
  temSite: z.boolean().default(false),
  urlSiteAtual: z.string().url().optional().nullable(),
  status: leadStatusSchema.default('NOVO'),
  valorOferta: moedaBRSchema.optional().nullable(),
  dataPrimeiraAbordagem: z.string().datetime().optional().nullable(),
  dataUltimoContato: z.string().datetime().optional().nullable(),
  anotacoes: z.string().optional().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const leadCreateSchema = leadSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  usuarioId: true,
});

export const leadUpdateSchema = leadCreateSchema.partial();

export const siteGeradoSchema = z.object({
  id: z.string().uuid(),
  leadId: z.string().uuid(),
  slug: slugSchema,
  titulo: z.string().min(1).max(100),
  descricao: z.string().max(300).optional(),
  secoesAtivas: z.array(siteSecaoSchema).default([
    'header', 'hero', 'sobre', 'servicos', 'galeria', 'avaliacoes', 'contato', 'footer'
  ]),
  cores: z.object({
    primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  fotos: z.array(z.object({
    id: z.string(),
    url: z.string().url(),
    secao: siteSecaoSchema,
    legenda: z.string().optional(),
    ordem: z.number().int().nonnegative(),
  })),
  avaliacoesIncluidas: z.array(z.string().uuid()),
  status: siteStatusSchema.default('rascunho'),
  dataGeracao: z.string().datetime(),
  dataPublicacao: z.string().datetime().optional().nullable(),
});

export const siteGeradoCreateSchema = siteGeradoSchema.omit({
  id: true,
  dataGeracao: true,
  dataPublicacao: true,
});

export const siteGeradoUpdateSchema = siteGeradoCreateSchema.partial();

export const mensagemSchema = z.object({
  id: z.string().uuid(),
  leadId: z.string().uuid(),
  tipo: mensagemTipoSchema,
  conteudo: z.string().min(1).max(2000),
  tom: mensagemTomSchema,
  dataGeracao: z.string().datetime(),
  dataEnvio: z.string().datetime().optional().nullable(),
});

export const mensagemCreateSchema = mensagemSchema.omit({
  id: true,
  dataGeracao: true,
});

export const vendaSchema = z.object({
  id: z.string().uuid(),
  leadId: z.string().uuid(),
  valor: moedaBRSchema,
  dataFechamento: z.string().datetime(),
  formaPagamento: formaPagamentoSchema,
  statusPagamento: pagamentoStatusSchema.default('a_receber'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const vendaCreateSchema = vendaSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const usuarioSchema = z.object({
  id: z.string().uuid(),
  nome: z.string().min(1).max(100),
  email: z.string().email(),
  senhaHash: z.string(),
  whatsapp: telefoneSchema,
  foto: z.string().url().optional().nullable(),
  cidade: z.string().optional().nullable(),
  estado: estadoBRSchema.optional().nullable(),
  precoPadraoOferta: moedaBRSchema.default(250),
  metaMensal: moedaBRSchema.default(2000),
  plano: z.enum(['free', 'pro', 'agency']).default('free'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const usuarioCreateSchema = usuarioSchema.omit({
  id: true,
  senhaHash: true,
  createdAt: true,
  updatedAt: true,
});

export const usuarioUpdateSchema = usuarioCreateSchema.partial().extend({
  senhaAtual: z.string().optional(),
  novaSenha: z.string().min(8).optional(),
}).refine(
  data => !data.novaSenha || data.senhaAtual,
  { message: 'Senha atual é obrigatória para alterar a senha', path: ['senhaAtual'] }
);

export const authLoginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(1),
  lembrar: z.boolean().default(false),
});

export const authRegisterSchema = usuarioCreateSchema.extend({
  senha: z.string().min(8).max(100),
  confirmarSenha: z.string(),
}).refine(data => data.senha === data.confirmarSenha, {
  message: 'Senhas não conferem',
  path: ['confirmarSenha'],
});

export const authForgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const authResetPasswordSchema = z.object({
  token: z.string().min(1),
  senha: z.string().min(8).max(100),
  confirmarSenha: z.string(),
}).refine(data => data.senha === data.confirmarSenha, {
  message: 'Senhas não conferem',
  path: ['confirmarSenha'],
});

export const buscaFiltrosSchema = z.object({
  nicho: z.string().min(1),
  estado: estadoBRSchema,
  cidade: z.string().optional(),
  avaliacaoMinima: z.number().min(0).max(5).optional(),
  minAvaliacoes: z.number().int().nonnegative().optional(),
  somenteSemSite: z.boolean().default(true),
  somenteComInstagram: z.boolean().default(false),
  somenteComWhatsApp: z.boolean().default(false),
  ordenacao: z.enum(['melhor_avaliacao', 'mais_avaliacoes', 'nome_az']).default('melhor_avaliacao'),
  pagina: z.number().int().positive().default(1),
  porPagina: z.number().int().min(1).max(100).default(20),
});

export const dashboardFiltrosSchema = z.object({
  periodo: z.enum(['hoje', '7dias', '30dias', 'mes_atual', 'personalizado']).default('mes_atual'),
  dataInicio: z.string().datetime().optional(),
  dataFim: z.string().datetime().optional(),
});

export const exportCSVSchema = z.object({
  filtros: buscaFiltrosSchema.optional(),
  colunas: z.array(z.string()).optional(),
});

export type NichoPredefinido = z.infer<typeof nichoPredefinidoSchema>;
export type EstadoBR = z.infer<typeof estadoBRSchema>;
export type LeadStatus = z.infer<typeof leadStatusSchema>;
export type PerdidoMotivo = z.infer<typeof perdidoMotivoSchema>;
export type FormaPagamento = z.infer<typeof formaPagamentoSchema>;
export type PagamentoStatus = z.infer<typeof pagamentoStatusSchema>;
export type MensagemTom = z.infer<typeof mensagemTomSchema>;
export type MensagemTipo = z.infer<typeof mensagemTipoSchema>;
export type SiteStatus = z.infer<typeof siteStatusSchema>;
export type SiteSecao = z.infer<typeof siteSecaoSchema>;
export type Lead = z.infer<typeof leadSchema>;
export type LeadCreate = z.infer<typeof leadCreateSchema>;
export type LeadUpdate = z.infer<typeof leadUpdateSchema>;
export type SiteGerado = z.infer<typeof siteGeradoSchema>;
export type SiteGeradoCreate = z.infer<typeof siteGeradoCreateSchema>;
export type SiteGeradoUpdate = z.infer<typeof siteGeradoUpdateSchema>;
export type Mensagem = z.infer<typeof mensagemSchema>;
export type MensagemCreate = z.infer<typeof mensagemCreateSchema>;
export type Venda = z.infer<typeof vendaSchema>;
export type VendaCreate = z.infer<typeof vendaCreateSchema>;
export type Usuario = z.infer<typeof usuarioSchema>;
export type UsuarioCreate = z.infer<typeof usuarioCreateSchema>;
export type UsuarioUpdate = z.infer<typeof usuarioUpdateSchema>;
export type AuthLogin = z.infer<typeof authLoginSchema>;
export type AuthRegister = z.infer<typeof authRegisterSchema>;
export type BuscaFiltros = z.infer<typeof buscaFiltrosSchema>;
export type DashboardFiltros = z.infer<typeof dashboardFiltrosSchema>;