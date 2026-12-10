import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { buscaFiltrosSchema, leadSchema, leadUpdateSchema, leadStatusSchema, perdidoMotivoSchema } from '@seeker-sites/shared';
import { mockBuscarEmpresas, mockBuscarDetalhesEmpresa } from '../mocks/google-places.js';
import { mockBuscarPerfilPorNome, mockBuscarMidiasInstagram } from '../mocks/instagram.js';
import { getPaletaByNicho } from '@seeker-sites/shared';
import { randomUUID } from 'crypto';

function formatarTelefoneBR(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('55')) return `+${cleaned}`;
  if (cleaned.length === 11) return `+55${cleaned}`;
  if (cleaned.length === 10) return `+55${cleaned}`;
  return `+55${cleaned}`;
}

function extrairDDD(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('55') && cleaned.length >= 4) return cleaned.substring(2, 4);
  if (cleaned.length >= 2) return cleaned.substring(0, 2);
  return '11';
}

function gerarSlug(nome: string, cidade: string): string {
  const base = `${nome} ${cidade}`.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 80);
  return `${base}-${randomUUID().slice(0, 8)}`;
}

export async function leadsRoutes(app: FastifyInstance) {
  app.get('/buscar', {
    preHandler: app.authenticate,
    schema: {
      querystring: buscaFiltrosSchema,
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.array(leadSchema),
          meta: z.object({
            total: z.number(),
            pagina: z.number(),
            porPagina: z.number(),
            totalPaginas: z.number(),
            temProxima: z.boolean(),
            temAnterior: z.boolean(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const params = request.query;
    const usuarioId = request.user.sub;

    const existingLeads = await prisma.lead.findMany({
      where: { usuarioId },
      select: { telefone: true, nomeEmpresa: true, cidade: true },
    });
    const existingPhones = new Set(existingLeads.map(l => l.telefone));
    const existingNames = new Set(existingLeads.map(l => `${l.nomeEmpresa.toLowerCase()}|${l.cidade.toLowerCase()}`));

    const result = await mockBuscarEmpresas(params);

    const filtered = result.data.filter(empresa => {
      const phone = formatarTelefoneBR(empresa.international_phone_number || empresa.formatted_phone_number || '');
      const nomeKey = `${empresa.name.toLowerCase()}|${empresa.formatted_address.split(',').slice(-3, -2)[0]?.trim().toLowerCase() || ''}`;
      return !existingPhones.has(phone) && !existingNames.has(nomeKey);
    });

    const leads = await Promise.all(filtered.map(async (empresa) => {
      const telefone = formatarTelefoneBR(empresa.international_phone_number || empresa.formatted_phone_number || '');
      const whatsapp = telefone;
      const ddd = extrairDDD(telefone);
      const enderecoParts = empresa.formatted_address.split(',');
      const ruaNumero = enderecoParts[0]?.trim() || '';
      const bairro = enderecoParts[1]?.trim() || '';
      const cidadeEstado = enderecoParts[2]?.trim() || '';
      const [cidade, estado] = cidadeEstado.split('-').map(s => s.trim());

      let instagramHandle: string | undefined;
      if (empresa.photos && empresa.photos.length > 0) {
        const perfil = await mockBuscarPerfilPorNome(empresa.name, params.nicho);
        if (perfil) instagramHandle = perfil.username;
      }

      return prisma.lead.create({
        data: {
          usuarioId,
          nomeEmpresa: empresa.name,
          segmento: params.nicho,
          rua: ruaNumero.split(' ').slice(0, -1).join(' ') || ruaNumero,
          numero: ruaNumero.split(' ').pop() || '',
          bairro,
          cidade: cidade || params.cidade || '',
          estado: estado || params.estado,
          telefone,
          whatsapp,
          instagram: instagramHandle ? `https://instagram.com/${instagramHandle}` : null,
          notaGoogle: empresa.rating ?? null,
          numeroAvaliacoes: empresa.user_ratings_total ?? 0,
          temSite: !!empresa.website,
          urlSiteAtual: empresa.website ?? null,
          status: 'NOVO',
        },
      });
    }));

    return {
      success: true,
      data: leads,
      meta: { ...result.meta, total: leads.length },
    };
  });

  app.get('/meus', {
    preHandler: app.authenticate,
    schema: {
      querystring: z.object({
        status: leadStatusSchema.optional(),
        nicho: z.string().optional(),
        cidade: z.string().optional(),
        busca: z.string().optional(),
        pagina: z.coerce.number().int().positive().default(1),
        porPagina: z.coerce.number().int().min(1).max(100).default(20),
        ordenacao: z.enum(['createdAt', 'updatedAt', 'nomeEmpresa', 'dataUltimoContato']).default('updatedAt'),
        ordem: z.enum(['asc', 'desc']).default('desc'),
      }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.array(leadSchema.extend({
            siteGerado: z.object({ id: z.string(), slug: z.string(), status: z.string() }).nullable().optional(),
            _count: z.object({ mensagens: z.number(), vendas: z.number() }).optional(),
          })),
          meta: z.object({
            total: z.number(), pagina: z.number(), porPagina: z.number(),
            totalPaginas: z.number(), temProxima: z.boolean(), temAnterior: z.boolean(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const { status, nicho, cidade, busca, pagina, porPagina, ordenacao, ordem } = request.query;
    const usuarioId = request.user.sub;

    const where: Record<string, unknown> = { usuarioId };
    if (status) where.status = status;
    if (nicho) where.segmento = { contains: nicho, mode: 'insensitive' };
    if (cidade) where.cidade = { contains: cidade, mode: 'insensitive' };
    if (busca) {
      where.OR = [
        { nomeEmpresa: { contains: busca, mode: 'insensitive' } },
        { telefone: { contains: busca } },
        { whatsapp: { contains: busca } },
      ];
    }

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: { [ordenacao]: ordem },
        skip: (pagina - 1) * porPagina,
        take: porPagina,
        include: {
          siteGerado: { select: { id: true, slug: true, status: true } },
          _count: { select: { mensagens: true, vendas: true } },
        },
      }),
      prisma.lead.count({ where }),
    ]);

    return {
      success: true,
      data: leads.map(l => ({ ...l, precoPadraoOferta: Number(l.valorOferta || 0) })),
      meta: { total, pagina, porPagina, totalPaginas: Math.ceil(total / porPagina), temProxima: pagina * porPagina < total, temAnterior: pagina > 1 },
    };
  });

  app.get('/:id', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: leadSchema.extend({
            siteGerado: z.object({
              id: z.string(), slug: z.string(), titulo: z.string(), status: z.string(),
              corPrimary: z.string(), corSecondary: z.string(), corAccent: z.string(),
            }).nullable().optional(),
            mensagens: z.array(z.object({
              id: z.string(), tipo: z.string(), conteudo: z.string(), tom: z.string(),
              dataGeracao: z.string(), dataEnvio: z.string().nullable(),
            })),
            vendas: z.array(z.object({
              id: z.string(), valor: z.number(), dataFechamento: z.string(),
              formaPagamento: z.string(), statusPagamento: z.string(),
            })),
            avaliacoes: z.array(z.object({
              id: z.string(), autor: z.string(), texto: z.string(), estrelas: z.number(),
              dataAvaliacao: z.string(),
            })),
            posts: z.array(z.object({
              id: z.string(), tipo: z.string(), urlMidia: z.string(), legenda: z.string().nullable(),
              dataPost: z.string(),
            })),
            historico: z.array(z.object({
              id: z.string(), acao: z.string(), descricao: z.string(), createdAt: z.string(),
            })),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({
      where: { id, usuarioId },
      include: {
        siteGerado: { select: { id: true, slug: true, titulo: z.string(), status: true, corPrimary: true, corSecondary: true, corAccent: true } },
        mensagens: { orderBy: { dataGeracao: 'desc' } },
        vendas: { orderBy: { dataFechamento: 'desc' } },
        avaliacoes: { orderBy: { dataAvaliacao: 'desc' } },
        posts: { orderBy: { dataPost: 'desc' } },
        historico: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    return { success: true, data: { ...lead, valorOferta: Number(lead.valorOferta || 0) } };
  });

  app.patch('/:id', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: leadUpdateSchema,
      response: { 200: z.object({ success: z.boolean(), data: leadSchema }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const usuarioId = request.user.sub;
    const data = request.body;

    const lead = await prisma.lead.findFirst({ where: { id, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    const updated = await prisma.lead.update({
      where: { id },
      data: {
        ...data,
        valorOferta: data.valorOferta ?? lead.valorOferta,
        updatedAt: new Date(),
      },
    });

    await prisma.historicoLead.create({
      data: {
        leadId: id,
        acao: 'ATUALIZACAO',
        descricao: 'Lead atualizado',
        dadosAnteriores: lead,
        dadosNovos: data,
      },
    });

    return { success: true, data: { ...updated, valorOferta: Number(updated.valorOferta || 0) } };
  });

  app.patch('/:id/status', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({
        status: leadStatusSchema,
        motivoPerdido: perdidoMotivoSchema.optional(),
      }),
      response: { 200: z.object({ success: z.boolean(), data: leadSchema }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { status, motivoPerdido } = request.body;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({ where: { id, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    const now = new Date();
    const updateData: Record<string, unknown> = { status, updatedAt: now };

    if (status === 'CONTACTADO' && !lead.dataPrimeiraAbordagem) updateData.dataPrimeiraAbordagem = now;
    if (status === 'CONTACTADO' || status === 'NEGOCIACAO') updateData.dataUltimoContato = now;
    if (status === 'PERDIDO' && motivoPerdido) updateData.anotacoes = `${lead.anotacoes || ''}\n[Perdido: ${motivoPerdido}]`.trim();

    const updated = await prisma.lead.update({ where: { id }, data: updateData });

    await prisma.historicoLead.create({
      data: {
        leadId: id,
        acao: 'MUDANCA_STATUS',
        descricao: `Status alterado de ${lead.status} para ${status}`,
        dadosAnteriores: { status: lead.status },
        dadosNovos: { status, motivoPerdido },
      },
    });

    return { success: true, data: { ...updated, valorOferta: Number(updated.valorOferta || 0) } };
  });

  app.post('/:id/site', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      response: { 201: z.object({ success: z.boolean(), data: z.object({ siteId: z.string(), slug: z.string(), urlPublica: z.string() }) }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({ where: { id, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    if (lead.temSite && !lead.anotacoes?.includes('site_desatualizado')) {
      return reply.status(400).send({ success: false, error: { code: 'HAS_WEBSITE', message: 'Empresa já possui site. Confirme se deseja prosseguir marcando "site_desatualizado" nas anotações.' } });
    }

    const existingSite = await prisma.siteGerado.findUnique({ where: { leadId: id } });
    if (existingSite) {
      await prisma.lead.update({ where: { id }, data: { status: 'SITE_GERADO', updatedAt: new Date() } });
      return { success: true, data: { siteId: existingSite.id, slug: existingSite.slug, urlPublica: `https://${existingSite.slug}.${process.env.SITE_BASE_DOMAIN || 'seekersites.app'}` } };
    }

    const paleta = getPaletaByNicho(lead.segmento);
    const slug = gerarSlug(lead.nomeEmpresa, lead.cidade);

    const instagramProfile = lead.instagram ? await mockBuscarPerfilPorNome(lead.nomeEmpresa, lead.segmento) : null;
    const instagramMedia = instagramProfile ? await mockBuscarMidiasInstagram(instagramProfile.username, lead.segmento, 12) : [];

    const site = await prisma.siteGerado.create({
      data: {
        leadId: id,
        slug,
        titulo: `${lead.nomeEmpresa} | ${lead.segmento.charAt(0).toUpperCase() + lead.segmento.slice(1)} em ${lead.cidade} – ${lead.estado}`,
        descricao: `${lead.segmento.charAt(0).toUpperCase() + lead.segmento.slice(1)} de qualidade em ${lead.cidade}. Agende agora!`,
        corPrimary: paleta.primary,
        corSecondary: paleta.secondary,
        corAccent: paleta.accent,
        secoesAtivas: ['header', 'hero', 'sobre', 'servicos', 'galeria', 'avaliacoes', 'contato', 'footer'],
        status: 'rascunho',
      },
    });

    const fotos = instagramMedia.slice(0, 8).map((media, idx) => ({
      siteGeradoId: site.id,
      url: media.media_url,
      secao: idx === 0 ? 'hero' : idx < 3 ? 'sobre' : 'galeria',
      legenda: media.caption,
      ordem: idx,
    }));

    await prisma.siteFoto.createMany({ data: fotos });

    await prisma.siteSecaoConteudo.createMany({
      data: [
        { siteGeradoId: site.id, secao: 'header', conteudo: { logo: lead.nomeEmpresa, telefone: lead.whatsapp || lead.telefone }, ativo: true },
        { siteGeradoId: site.id, secao: 'hero', conteudo: { titulo: lead.nomeEmpresa, subtitulo: `${lead.segmento} em ${lead.cidade}`, cta: 'Agendar pelo WhatsApp' }, ativo: true },
        { siteGeradoId: site.id, secao: 'sobre', conteudo: { descricao: `${lead.nomeEmpresa} é referência em ${lead.segmento} na região de ${lead.cidade}. Com ${lead.numeroAvaliacoes} avaliações e nota ${lead.notaGoogle || '4.8'}, oferecemos qualidade e atendimento personalizado.` }, ativo: true },
        { siteGeradoId: site.id, secao: 'servicos', conteudo: { servicos: gerarServicosPorNicho(lead.segmento) }, ativo: true },
        { siteGeradoId: site.id, secao: 'galeria', conteudo: { titulo: 'Nossos Trabalhos' }, ativo: true },
        { siteGeradoId: site.id, secao: 'avaliacoes', conteudo: { titulo: 'O que dizem nossos clientes' }, ativo: true },
        { siteGeradoId: site.id, secao: 'contato', conteudo: { endereco: `${lead.rua}, ${lead.numero} - ${lead.bairro}, ${lead.cidade} - ${lead.estado}`, telefone: lead.telefone, whatsapp: lead.whatsapp, horarioFuncionamento: [] }, ativo: true },
        { siteGeradoId: site.id, secao: 'footer', conteudo: { copyright: `© ${new Date().getFullYear()} ${lead.nomeEmpresa}. Todos os direitos reservados.`, desenvolvidoPor: 'Seeker Sites' }, ativo: true },
      ],
    });

    await prisma.lead.update({ where: { id }, data: { status: 'SITE_GERADO', updatedAt: new Date() } });

    await prisma.historicoLead.create({
      data: { leadId: id, acao: 'SITE_GERADO', descricao: 'Site de demonstração gerado automaticamente', dadosNovos: { siteId: site.id, slug } },
    });

    return reply.status(201).send({
      success: true,
      data: { siteId: site.id, slug: site.slug, urlPublica: `https://${site.slug}.${process.env.SITE_BASE_DOMAIN || 'seekersites.app'}` },
    });
  });

  app.get('/:id/site/publico', {
    schema: {
      params: z.object({ id: z.string().uuid() }),
      response: { 200: z.object({ success: z.boolean(), data: z.any() }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;

    const site = await prisma.siteGerado.findUnique({
      where: { leadId: id },
      include: {
        fotos: { orderBy: { ordem: 'asc' } },
        secoesConteudo: true,
        lead: { select: { nomeEmpresa: true, segmento: true, cidade: true, estado: true, telefone: true, whatsapp: true, instagram: true, notaGoogle: true, numeroAvaliacoes: true, rua: true, numero: true, bairro: true, cep: true } },
      },
    });

    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    const secoes = site.secoesConteudo.reduce((acc, s) => { acc[s.secao] = s.conteudo; return acc; }, {} as Record<string, unknown>);

    return { success: true, data: { ...site, secoes, fotos: site.fotos, lead: site.lead } });
  });

  app.post('/:id/mensagem', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({
        tom: z.enum(['amigavel', 'direto', 'formal']).default('amigavel'),
        tipo: z.enum(['abordagem', 'followup']).default('abordagem'),
        preco: z.number().positive().optional(),
      }),
      response: { 201: z.object({ success: z.boolean(), data: z.object({ mensagem: z.string(), whatsappUrl: z.string() }) }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { tom, tipo, preco } = request.body;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({ where: { id, usuarioId }, include: { siteGerado: true } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Usuário não encontrado' } });
    }

    const precoFinal = preco || Number(lead.valorOferta) || Number(usuario.precoPadraoOferta);
    const siteUrl = lead.siteGerado ? `https://${lead.siteGerado.slug}.${process.env.SITE_BASE_DOMAIN || 'seekersites.app'}` : '';
    const mensagem = gerarMensagemAbordagem(lead, usuario.nome, precoFinal, siteUrl, tom, tipo);

    const msg = await prisma.mensagem.create({
      data: { leadId: id, usuarioId, tipo: tipo.toUpperCase() as 'ABORDAGEM' | 'FOLLOWUP', conteudo: mensagem, tom: tom.toUpperCase() as 'AMIGAVEL' | 'DIRETO' | 'FORMAL', dataGeracao: new Date() },
    });

    const telefone = lead.whatsapp || lead.telefone;
    const whatsappUrl = `https://wa.me/${telefone.replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`;

    return reply.status(201).send({ success: true, data: { mensagem, whatsappUrl } });
  });

  app.post('/:id/whatsapp-enviado', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({ mensagemId: z.string().uuid() }),
      response: { 200: z.object({ success: z.boolean() }) },
    },
  }, async (request, reply) => {
    const { id, mensagemId } = request.params;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({ where: { id, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    await prisma.mensagem.updateMany({ where: { id: mensagemId, leadId: id }, data: { dataEnvio: new Date() } });
    await prisma.lead.update({ where: { id }, data: { status: 'CONTACTADO', dataUltimoContato: new Date(), dataPrimeiraAbordagem: lead.dataPrimeiraAbordagem || new Date() } });
    await prisma.historicoLead.create({ data: { leadId: id, acao: 'WHATSAPP_ENVIADO', descricao: 'Mensagem enviada pelo WhatsApp Web' } });

    return { success: true };
  });

  app.delete('/:id', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({ motivo: perdidoMotivoSchema }),
      response: { 200: z.object({ success: z.boolean() }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { motivo } = request.body;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({ where: { id, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    await prisma.lead.update({ where: { id }, data: { status: 'PERDIDO', anotacoes: `${lead.anotacoes || ''}\n[Descartado: ${motivo}]`.trim() } });
    await prisma.historicoLead.create({ data: { leadId: id, acao: 'DESCARTADO', descricao: `Lead descartado: ${motivo}` } });

    return { success: true };
  });

  app.get('/export/csv', {
    preHandler: app.authenticate,
    schema: {
      querystring: z.object({ status: z.string().optional(), nicho: z.string().optional(), cidade: z.string().optional() }),
    },
  }, async (request, reply) => {
    const { status, nicho, cidade } = request.query;
    const usuarioId = request.user.sub;

    const where: Record<string, unknown> = { usuarioId };
    if (status) where.status = status;
    if (nicho) where.segmento = { contains: nicho, mode: 'insensitive' };
    if (cidade) where.cidade = { contains: cidade, mode: 'insensitive' };

    const leads = await prisma.lead.findMany({ where, orderBy: { createdAt: 'desc' } });

    const headers = ['Nome', 'Segmento', 'Cidade', 'Estado', 'Telefone', 'WhatsApp', 'Instagram', 'Nota Google', 'Avaliações', 'Tem Site', 'Status', 'Valor Oferta', 'Data Criação'];
    const rows = leads.map(l => [
      l.nomeEmpresa, l.segmento, l.cidade, l.estado, l.telefone, l.whatsapp || '', l.instagram || '',
      l.notaGoogle?.toString() || '', l.numeroAvaliacoes.toString(), l.temSite ? 'Sim' : 'Não', l.status,
      l.valorOferta ? Number(l.valorOferta).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '', l.createdAt.toISOString().split('T')[0],
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

    reply.header('Content-Type', 'text/csv; charset=utf-8');
    reply.header('Content-Disposition', `attachment; filename="leads-${new Date().toISOString().split('T')[0]}.csv"`);
    return reply.send(csv);
  });
}

function gerarServicosPorNicho(nicho: string): Array<{ nome: string; descricao: string }> {
  const servicos: Record<string, Array<{ nome: string; descricao: string }>> = {
    estética: [
      { nome: 'Limpeza de Pele', descricao: 'Higienização profunda com extração e máscara calmante' },
      { nome: 'Peeling Químico', descricao: 'Renovação celular para manchas e cicatrizes' },
      { nome: 'Radiofrequência', descricao: 'Estímulo de colágeno para flacidez facial e corporal' },
      { nome: 'Depilação a Laser', descricao: 'Redução permanente de pelos com tecnologia de ponta' },
    ],
    barbearia: [
      { nome: 'Corte Clássico', descricao: 'Corte masculino tradicional com tesoura e máquina' },
      { nome: 'Barba Completa', descricao: 'Aparar, modelar e hidratação com toalha quente' },
      { nome: 'Corte + Barba', descricao: 'Combo completo com finalização em pomada' },
      { nome: 'Sobrancelha Masculina', descricao: 'Design e limpeza de sobrancelha' },
    ],
    'salão de beleza': [
      { nome: 'Corte Feminino', descricao: 'Corte personalizado com consultoria de visagismo' },
      { nome: 'Coloração', descricao: 'Tons modernos com tratamento de brilho incluso' },
      { nome: 'Mechas/Luzes', descricao: 'Técnicas de iluminação para cabelos naturais' },
      { nome: 'Tratamento Capilar', descricao: 'Hidratação, reconstrução ou cauterização' },
    ],
    restaurante: [
      { nome: 'Prato do Dia', descricao: 'Opção completa com entrada, prato principal e sobremesa' },
      { nome: 'Menu Executivo', descricao: 'Almoço rápido com qualidade de restaurante' },
      { nome: 'Porções', descricao: 'Ideais para compartilhar no happy hour' },
      { nome: 'Bebidas', descricao: 'Cervejas, sucos naturais, refrigerantes e drinks' },
    ],
  };
  return servicos[nicho] || [
    { nome: 'Serviço Principal', descricao: 'Nossa especialidade com qualidade garantida' },
    { nome: 'Serviço Complementar', descricao: 'Opção adicional para completar sua experiência' },
    { nome: 'Pacote Especial', descricao: 'Combinação de serviços com desconto' },
  ];
}

function gerarMensagemAbordagem(
  lead: { nomeEmpresa: string; segmento: string; cidade: string; notaGoogle: number | null; numeroAvaliacoes: number; instagram: string | null },
  usuarioNome: string,
  preco: number,
  siteUrl: string,
  tom: 'amigavel' | 'direto' | 'formal',
  tipo: 'abordagem' | 'followup'
): string {
  const precoFormatado = preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const elogio = lead.notaGoogle && lead.notaGoogle >= 4.5
    ? `Parabéns pelas ${lead.notaGoogle} estrelas nas ${lead.numeroAvaliacoes} avaliações do Google!`
    : lead.instagram
      ? `Vi o Instagram de vocês e adorei o trabalho!`
      : `Vi que a ${lead.nomeEmpresa} é referência em ${lead.segmento} na região.`;

  const templates = {
    abordagem: {
      amigavel: `Oi! Tudo bem? ${elogio} 😊

Sou ${usuarioNome} e criei um site de demonstração GRATUITO para a ${lead.nomeEmpresa} mostrar como ficaria profissional na internet.

👉 Dá uma olhada: ${siteUrl}

Seus clientes procuram no Google e não encontram vocês. Um site resolve isso e custa apenas ${precoFormatado} (pagamento único, sem mensalidade).

O que acha de conversar?`,
      direto: `Olá, ${lead.nomeEmpresa}. ${elogio}

Criei um site demonstrativo gratuito para o seu negócio: ${siteUrl}

Muitos clientes buscam por "${lead.segmento} em ${lead.cidade}" e não encontram vocês. O site custa ${precoFormatado} (único, sem mensalidade).

Tenho interesse?`,
      formal: `Prezados, ${elogio}

Apresento um site de demonstração desenvolvido para a ${lead.nomeEmpresa}: ${siteUrl}

A ausência de presença digital faz com que clientes em potencial não localizem seu negócio. A solução custa ${precoFormatado} (pagamento único).

Fico à disposição para esclarecimentos.`,
    },
    followup: {
      amigavel: `Oi! Passando só para saber se tiveram tempo de olhar o site que criei para a ${lead.nomeEmpresa}? 😊

O link continua aqui: ${siteUrl}

Qualquer dúvida, é só chamar!`,
      direto: `Olá, ${lead.nomeEmpresa}. Conseguiu ver o site demonstrativo? ${siteUrl}

Segue o link caso queira revisar. Qualquer coisa, responda aqui.`,
      formal: `Prezados, gostaria de saber se tiveram a oportunidade de revisar o site demonstrativo da ${lead.nomeEmpresa}.

Link: ${siteUrl}

Coloco-me à disposição.`,
    },
  };

  return templates[tipo][tom].trim();
}