export const NICHOS_PREDEFINIDOS = [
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
] as const;

export type NichoPredefinido = (typeof NICHOS_PREDEFINIDOS)[number];

export const ESTADOS_BR = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export type EstadoBR = (typeof ESTADOS_BR)[number];

export const LEAD_STATUS = [
  'NOVO',
  'SITE_GERADO',
  'CONTACTADO',
  'NEGOCIACAO',
  'FECHADO',
  'PERDIDO',
] as const;

export type LeadStatus = (typeof LEAD_STATUS)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NOVO: 'Novo',
  SITE_GERADO: 'Site Gerado',
  CONTACTADO: 'Contactado',
  NEGOCIACAO: 'Negociação',
  FECHADO: 'Fechado',
  PERDIDO: 'Perdido',
};

export const LEAD_STATUS_COLORS: Record<LeadStatus, string> = {
  NOVO: 'bg-blue-100 text-blue-800',
  SITE_GERADO: 'bg-purple-100 text-purple-800',
  CONTACTADO: 'bg-yellow-100 text-yellow-800',
  NEGOCIACAO: 'bg-orange-100 text-orange-800',
  FECHADO: 'bg-green-100 text-green-800',
  PERDIDO: 'bg-red-100 text-red-800',
};

export const PERDIDO_MOTIVOS = [
  'sem_interesse',
  'numero_invalido',
  'ja_tem_site',
  'outro',
] as const;

export type PerdidoMotivo = (typeof PERDIDO_MOTIVOS)[number];

export const PERDIDO_MOTIVO_LABELS: Record<PerdidoMotivo, string> = {
  sem_interesse: 'Sem interesse',
  numero_invalido: 'Número inválido',
  ja_tem_site: 'Já tem site',
  outro: 'Outro',
};

export const FORMA_PAGAMENTO = [
  'pix',
  'dinheiro',
  'cartao',
  'boleto',
  'outro',
] as const;

export type FormaPagamento = (typeof FORMA_PAGAMENTO)[number];

export const FORMA_PAGAMENTO_LABELS: Record<FormaPagamento, string> = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  boleto: 'Boleto',
  outro: 'Outro',
};

export const PAGAMENTO_STATUS = [
  'a_receber',
  'recebido',
] as const;

export type PagamentoStatus = (typeof PAGAMENTO_STATUS)[number];

export const MENSAGEM_TOM = [
  'amigavel',
  'direto',
  'formal',
] as const;

export type MensagemTom = (typeof MENSAGEM_TOM)[number];

export const MENSAGEM_TOM_LABELS: Record<MensagemTom, string> = {
  amigavel: 'Amigável',
  direto: 'Direto',
  formal: 'Formal',
};

export const MENSAGEM_TIPO = [
  'abordagem',
  'followup',
] as const;

export type MensagemTipo = (typeof MENSAGEM_TIPO)[number];

export const SITE_STATUS = [
  'rascunho',
  'publicado',
  'desativado',
] as const;

export type SiteStatus = (typeof SITE_STATUS)[number];

export const SITE_SECOES_ORDEM = [
  'header',
  'hero',
  'sobre',
  'servicos',
  'galeria',
  'avaliacoes',
  'contato',
  'footer',
] as const;

export type SiteSecao = (typeof SITE_SECOES_ORDEM)[number];

export const SITE_SECAO_LABELS: Record<SiteSecao, string> = {
  header: 'Cabeçalho',
  hero: 'Destaque Principal',
  sobre: 'Sobre a Empresa',
  servicos: 'Serviços',
  galeria: 'Galeria',
  avaliacoes: 'Avaliações',
  contato: 'Localização e Contato',
  footer: 'Rodapé',
};

export const PALETA_POR_NICHO: Record<string, { primary: string; secondary: string; accent: string }> = {
  estética: { primary: '#ec4899', secondary: '#fce7f3', accent: '#fdf2f8' },
  barbearia: { primary: '#1f2937', secondary: '#374151', accent: '#111827' },
  'salão de beleza': { primary: '#db2777', secondary: '#fce7f3', accent: '#fdf2f8' },
  restaurante: { primary: '#ea580c', secondary: '#fed7aa', accent: '#fff7ed' },
  lanchonete: { primary: '#f97316', secondary: '#ffedd5', accent: '#fff7ed' },
  pizzaria: { primary: '#dc2626', secondary: '#fee2e2', accent: '#fef2f2' },
  academia: { primary: '#16a34a', secondary: '#dcfce7', accent: '#f0fdf4' },
  'pet shop': { primary: '#8b5cf6', secondary: '#ede9fe', accent: '#faf5ff' },
  farmácia: { primary: '#0891b2', secondary: '#cffafe', accent: '#f0f9ff' },
  advocacia: { primary: '#1e3a8a', secondary: '#dbeafe', accent: '#eff6ff' },
  contabilidade: { primary: '#0f766e', secondary: '#ccfbf1', accent: '#f0fdfa' },
  'clínica odontológica': { primary: '#0284c7', secondary: '#e0f2fe', accent: '#f0f9ff' },
  'loja de roupas': { primary: '#c026d3', secondary: '#faf5ff', accent: '#fdf4ff' },
  mecânica: { primary: '#374151', secondary: '#e5e7eb', accent: '#111827' },
  imobiliária: { primary: '#059669', secondary: '#d1fae5', accent: '#ecfdf5' },
};

export const PALETA_DEFAULT = { primary: '#2563eb', secondary: '#dbeafe', accent: '#eff6ff' };

export function getPaletaByNicho(nicho: string) {
  return PALETA_POR_NICHO[nicho.toLowerCase()] || PALETA_DEFAULT;
}

export const PLAN_LIMITS = {
  free: { leads: 50, sites: 10, buscasPorDia: 5 },
  pro: { leads: 1000, sites: 200, buscasPorDia: 50 },
  agency: { leads: 5000, sites: 1000, buscasPorDia: 200 },
} as const;

export type PlanType = keyof typeof PLAN_LIMITS;