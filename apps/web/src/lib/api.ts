import { getSession, signOut } from 'next-auth/react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333';

class ApiClient {
  private async getHeaders(): Promise<HeadersInit> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers = await this.getHeaders();
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options.headers },
    });

    if (response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
      throw new Error('Não autorizado');
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Erro na requisição');
    }

    return data;
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, body: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body: JSON.stringify(body) });
  }

  async patch<T>(endpoint: string, body: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PATCH', body: JSON.stringify(body) });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const api = new ApiClient();

export const authApi = {
  login: (email: string, senha: string, lembrar?: boolean) =>
    api.post<{ success: boolean; data: { user: any; accessToken: string; refreshToken: string } }>('/api/auth/login', { email, senha, lembrar }),

  register: (data: { nome: string; email: string; senha: string; whatsapp: string; cidade?: string; estado?: string }) =>
    api.post<{ success: boolean; data: { user: any; accessToken: string; refreshToken: string } }>('/api/auth/register', data),

  refresh: (refreshToken: string) =>
    api.post<{ success: boolean; data: { accessToken: string; refreshToken: string } }>('/api/auth/refresh', { refreshToken }),

  logout: (refreshToken?: string) =>
    api.post<{ success: boolean; message: string }>('/api/auth/logout', { refreshToken }),

  me: () =>
    api.get<{ success: boolean; data: any }>('/api/auth/me'),

  forgotPassword: (email: string) =>
    api.post<{ success: boolean; message: string }>('/api/auth/forgot-password', { email }),

  resetPassword: (token: string, senha: string, confirmarSenha: string) =>
    api.post<{ success: boolean; message: string }>('/api/auth/reset-password', { token, senha, confirmarSenha }),
};

export const leadsApi = {
  buscar: (params: {
    nicho: string;
    estado: string;
    cidade?: string;
    avaliacaoMinima?: number;
    minAvaliacoes?: number;
    somenteSemSite?: boolean;
    somenteComInstagram?: boolean;
    somenteComWhatsApp?: boolean;
    ordenacao?: string;
    pagina?: number;
    porPagina?: number;
  }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return api.get<{ success: boolean; data: any[]; meta: any }>(`/api/leads/buscar?${searchParams.toString()}`);
  },

  listar: (params?: {
    status?: string;
    nicho?: string;
    cidade?: string;
    busca?: string;
    pagina?: number;
    porPagina?: number;
    ordenacao?: string;
    ordem?: string;
  }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return api.get<{ success: boolean; data: any[]; meta: any }>(`/api/leads/meus?${searchParams.toString()}`);
  },

  obter: (id: string) =>
    api.get<{ success: boolean; data: any }>(`/api/leads/${id}`),

  atualizar: (id: string, data: Partial<any>) =>
    api.patch<{ success: boolean; data: any }>(`/api/leads/${id}`, data),

  atualizarStatus: (id: string, status: string, motivoPerdido?: string) =>
    api.patch<{ success: boolean; data: any }>(`/api/leads/${id}/status`, { status, motivoPerdido }),

  gerarSite: (id: string) =>
    api.post<{ success: boolean; data: { siteId: string; slug: string; urlPublica: string } }>(`/api/leads/${id}/site`, {}),

  gerarMensagem: (id: string, data: { tom?: string; tipo?: string; preco?: number }) =>
    api.post<{ success: boolean; data: { mensagem: string; whatsappUrl: string } }>(`/api/leads/${id}/mensagem`, data),

  registrarWhatsAppEnviado: (id: string, mensagemId: string) =>
    api.post<{ success: boolean }>(`/api/leads/${id}/whatsapp-enviado`, { mensagemId }),

  descartar: (id: string, motivo: string) =>
    api.delete<{ success: boolean }>(`/api/leads/${id}`),

  exportarCSV: (params?: { status?: string; nicho?: string; cidade?: string }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return fetch(`${API_URL}/api/leads/export/csv?${searchParams.toString()}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
    });
  },
};

export const sitesApi = {
  listar: (params?: { status?: string; pagina?: number; porPagina?: number }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return api.get<{ success: boolean; data: any[]; meta: any }>(`/api/sites/meus?${searchParams.toString()}`);
  },

  obter: (id: string) =>
    api.get<{ success: boolean; data: any }>(`/api/sites/${id}`),

  atualizar: (id: string, data: Partial<any>) =>
    api.patch<{ success: boolean; data: { id: string } }>(`/api/sites/${id}`, data),

  atualizarSecao: (id: string, secao: string, conteudo: any, ativo?: boolean) =>
    api.patch<{ success: boolean }>(`/api/sites/${id}/secao/${secao}`, { conteudo, ativo }),

  adicionarFoto: (id: string, data: { url: string; secao: string; legenda?: string; ordem?: number }) =>
    api.post<{ success: boolean; data: { id: string } }>(`/api/sites/${id}/fotos`, data),

  removerFoto: (id: string, fotoId: string) =>
    api.delete<{ success: boolean }>(`/api/sites/${id}/fotos/${fotoId}`),

  atualizarStatus: (id: string, status: string) =>
    api.patch<{ success: boolean; data: { id: string; status: string; urlPublica: string | null } }>(`/api/sites/${id}/status`, { status }),

  duplicar: (id: string, leadId: string) =>
    api.post<{ success: boolean; data: { siteId: string; slug: string } }>(`/api/sites/${id}/duplicar`, { leadId }),

  publico: (slug: string) =>
    api.get<{ success: boolean; data: any }>(`/api/sites/publico/${slug}`),
};

export const vendasApi = {
  criar: (data: { leadId: string; valor: number; dataFechamento?: string; formaPagamento: string; statusPagamento?: string }) =>
    api.post<{ success: boolean; data: { id: string; leadId: string; valor: number } }>('/api/vendas', data),

  listar: (params?: { pagina?: number; porPagina?: number; statusPagamento?: string; dataInicio?: string; dataFim?: string }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return api.get<{ success: boolean; data: any[]; meta: any }>(`/api/vendas?${searchParams.toString()}`);
  },

  dashboard: (params?: { periodo?: string; dataInicio?: string; dataFim?: string }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return api.get<{ success: boolean; data: any }>(`/api/vendas/dashboard?${searchParams.toString()}`);
  },

  exportarCSV: (params?: { dataInicio?: string; dataFim?: string }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return fetch(`${API_URL}/api/vendas/export/csv?${searchParams.toString()}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
    });
  },

  atualizar: (id: string, data: { statusPagamento?: string; formaPagamento?: string; valor?: number }) =>
    api.patch<{ success: boolean }>(`/api/vendas/${id}`, data),
};

export const configuracoesApi = {
  obterPerfil: () => api.get<{ success: boolean; data: any }>('/api/configuracoes/perfil'),
  atualizarPerfil: (data: any) => api.patch<{ success: boolean; data: any }>('/api/configuracoes/perfil', data),
  excluirConta: (senha: string) => api.delete<{ success: boolean; message: string }>('/api/configuracoes/conta'),

  listarModelos: () => api.get<{ success: boolean; data: any[] }>('/api/configuracoes/modelos-mensagem'),
  criarModelo: (data: { nome: string; conteudo: string; tom: string; variaveis?: string[] }) =>
    api.post<{ success: boolean; data: { id: string } }>('/api/configuracoes/modelos-mensagem', data),
  excluirModelo: (id: string) => api.delete<{ success: boolean }>(`/api/configuracoes/modelos-mensagem/${id}`),

  obterPreferencias: () => api.get<{ success: boolean; data: any }>('/api/configuracoes/preferencias'),
  atualizarPreferencias: (data: any) => api.patch<{ success: boolean }>('/api/configuracoes/preferencias', data),

  listarNotificacoes: (params?: { lida?: boolean; pagina?: number; porPagina?: number }) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return api.get<{ success: boolean; data: any[]; meta: any }>(`/api/configuracoes/notificacoes?${searchParams.toString()}`);
  },
  marcarLida: (id: string) => api.patch<{ success: boolean }>(`/api/configuracoes/notificacoes/${id}/ler`, {}),
  marcarTodasLidas: () => api.patch<{ success: boolean }>('/api/configuracoes/notificacoes/ler-todas', {}),
};