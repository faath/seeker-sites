export * from '../constants';
export * from '../schemas';

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    pagina: number;
    porPagina: number;
    totalPaginas: number;
    temProxima: boolean;
    temAnterior: boolean;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  meta?: Record<string, unknown>;
}

export interface JWTPayload {
  sub: string;
  email: string;
  nome: string;
  plano: 'free' | 'pro' | 'agency';
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: string;
  type: 'refresh';
  iat?: number;
  exp?: number;
}

export interface SocketEvents {
  'site:progress': { siteId: string; stage: string; progress: number; message: string };
  'lead:updated': { leadId: string; status: string; updatedAt: string };
  'notification:new': { userId: string; type: string; title: string; message: string };
}

export interface GooglePlaceResult {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: { lat: number; lng: number };
  };
  formatted_phone_number?: string;
  international_phone_number?: string;
  website?: string;
  rating?: number;
  user_ratings_total?: number;
  reviews?: GoogleReview[];
  opening_hours?: {
    open_now: boolean;
    periods: Array<{
      open: { day: number; time: string };
      close: { day: number; time: string };
    }>;
    weekday_text: string[];
  };
  photos?: Array<{
    photo_reference: string;
    width: number;
    height: number;
  }>;
  types: string[];
  business_status: string;
}

export interface GoogleReview {
  author_name: string;
  author_url?: string;
  language: string;
  original_language: string;
  profile_photo_url?: string;
  rating: number;
  relative_time_description: string;
  text: string;
  time: number;
  translated?: boolean;
}

export interface InstagramProfile {
  id: string;
  username: string;
  full_name: string;
  biography: string;
  profile_picture_url: string;
  media_count: number;
  followers_count: number;
  follows_count: number;
  website?: string;
}

export interface InstagramMedia {
  id: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  permalink: string;
  caption?: string;
  timestamp: string;
  children?: InstagramMedia[];
}

export interface SiteGeradoData {
  lead: {
    nomeEmpresa: string;
    segmento: string;
    endereco: {
      rua: string;
      numero?: string;
      bairro: string;
      cidade: string;
      estado: string;
      cep?: string;
    };
    telefone: string;
    whatsapp: string;
    instagram?: string;
    notaGoogle?: number;
    numeroAvaliacoes: number;
    horarioFuncionamento?: Array<{
      diaSemana: number;
      abre?: string;
      fecha?: string;
      fechado: boolean;
    }>;
  };
  instagram: {
    profile?: InstagramProfile;
    media: InstagramMedia[];
  };
  google: {
    reviews: GoogleReview[];
    photos: string[];
  };
  paleta: {
    primary: string;
    secondary: string;
    accent: string;
  };
  secoes: Record<string, unknown>;
}

export interface WhatsAppLinkParams {
  phone: string;
  text: string;
}

export interface CSVExportOptions {
  filtros?: Record<string, unknown>;
  colunas?: string[];
}

export interface DashboardMetricas {
  totalVendidoMes: number;
  totalVendidoTotal: number;
  leadsContactadosMes: number;
  sitesGerados: number;
  taxaConversao: number;
  vendasUltimos30Dias: Array<{ data: string; valor: number }>;
  vendasUltimos12Meses: Array<{ mes: string; valor: number }>;
  funil: Record<string, number>;
  proximasAcoes: Array<{
    leadId: string;
    nomeEmpresa: string;
    status: string;
    diasParado: number;
    dataUltimoContato: string;
  }>;
}

export interface LeadComRelacoes extends Lead {
  siteGerado?: SiteGerado;
  mensagens: Mensagem[];
  vendas: Venda[];
  avaliacoes: AvaliacaoImportada[];
  posts: PostImportado[];
}

export interface AvaliacaoImportada {
  id: string;
  leadId: string;
  autor: string;
  fotoAutor?: string;
  texto: string;
  estrelas: number;
  dataAvaliacao: string;
  origem: 'google_maps';
}

export interface PostImportado {
  id: string;
  leadId: string;
  tipo: 'foto' | 'video';
  urlMidia: string;
  legenda?: string;
  dataPost: string;
  origem: 'instagram';
}

export interface ModeloMensagem {
  id: string;
  usuarioId: string;
  nome: string;
  conteudo: string;
  tom: MensagemTom;
  variaveis: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Notificacao {
  id: string;
  usuarioId: string;
  tipo: 'followup' | 'meta_atingida' | 'resumo_semanal' | 'sistema';
  titulo: string;
  mensagem: string;
  lida: boolean;
  dataCriacao: string;
  link?: string;
}

export interface ConfiguracoesUsuario {
  usuarioId: string;
  precoPadraoOferta: number;
  tomPadraoMensagem: MensagemTom;
  metaMensal: number;
  modelosMensagem: ModeloMensagem[];
  integracaoGoogle: { conectado: boolean; email?: string };
  integracaoInstagram: { conectado: boolean; username?: string };
  notificacoes: {
    emailResumoSemanal: boolean;
    pushFollowup: boolean;
    pushMetaAtingida: boolean;
  };
}