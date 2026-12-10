import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { siteGeradoUpdateSchema, siteStatusSchema, siteSecaoSchema } from '@seeker-sites/shared';
import { getPaletaByNicho } from '@seeker-sites/shared';

export async function sitesRoutes(app: FastifyInstance) {
  app.get('/meus', {
    preHandler: app.authenticate,
    schema: {
      querystring: z.object({
        status: siteStatusSchema.optional(),
        pagina: z.coerce.number().int().positive().default(1),
        porPagina: z.coerce.number().int().min(1).max(100).default(20),
      }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.array(z.object({
            id: z.string(), slug: z.string(), titulo: z.string(), status: z.string(),
            lead: z.object({ id: z.string(), nomeEmpresa: z.string(), cidade: z.string() }),
            dataGeracao: z.string(), dataPublicacao: z.string().nullable(),
          })),
          meta: z.object({ total: z.number(), pagina: z.number(), porPagina: z.number(), totalPaginas: z.number(), temProxima: z.boolean(), temAnterior: z.boolean() }),
        }),
      },
    },
  }, async (request, reply) => {
    const { status, pagina, porPagina } = request.query;
    const usuarioId = request.user.sub;

    const where: Record<string, unknown> = { lead: { usuarioId } };
    if (status) where.status = status;

    const [sites, total] = await Promise.all([
      prisma.siteGerado.findMany({
        where,
        orderBy: { dataGeracao: 'desc' },
        skip: (pagina - 1) * porPagina,
        take: porPagina,
        include: { lead: { select: { id: true, nomeEmpresa: true, cidade: true } } },
      }),
      prisma.siteGerado.count({ where }),
    ]);

    return { success: true, data: sites, meta: { total, pagina, porPagina, totalPaginas: Math.ceil(total / porPagina), temProxima: pagina * porPagina < total, temAnterior: pagina > 1 } };
  });

  app.get('/:id', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.object({
            id: z.string(), slug: z.string(), titulo: z.string(), descricao: z.string().nullable(),
            secoesAtivas: z.array(z.string()),
            corPrimary: z.string(), corSecondary: z.string(), corAccent: z.string(),
            status: z.string(), dataGeracao: z.string(), dataPublicacao: z.string().nullable(),
            fotos: z.array(z.object({ id: z.string(), url: z.string(), secao: z.string(), legenda: z.string().nullable(), ordem: z.number() })),
            secoesConteudo: z.array(z.object({ id: z.string(), secao: z.string(), conteudo: z.any(), ativo: z.boolean() })),
            lead: z.object({ id: z.string(), nomeEmpresa: z.string(), segmento: z.string(), cidade: z.string(), estado: z.string(), telefone: z.string(), whatsapp: z.string(), instagram: z.string().nullable(), notaGoogle: z.number().nullable(), numeroAvaliacoes: z.number() }),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const usuarioId = request.user.sub;

    const site = await prisma.siteGerado.findFirst({
      where: { id, lead: { usuarioId } },
      include: {
        fotos: { orderBy: { ordem: 'asc' } },
        secoesConteudo: true,
        lead: { select: { id: true, nomeEmpresa: true, segmento: true, cidade: true, estado: true, telefone: true, whatsapp: true, instagram: true, notaGoogle: true, numeroAvaliacoes: true } },
      },
    });

    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    return { success: true, data: site };
  });

  app.patch('/:id', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: siteGeradoUpdateSchema,
      response: { 200: z.object({ success: z.boolean(), data: z.object({ id: z.string() }) }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const usuarioId = request.user.sub;
    const data = request.body;

    const site = await prisma.siteGerado.findFirst({ where: { id, lead: { usuarioId } } });
    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    await prisma.siteGerado.update({ where: { id }, data: { ...data, updatedAt: new Date() } });

    return { success: true, data: { id } };
  });

  app.patch('/:id/secao/:secao', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid(), secao: siteSecaoSchema }),
      body: z.object({ conteudo: z.any(), ativo: z.boolean().optional() }),
      response: { 200: z.object({ success: z.boolean() }) },
    },
  }, async (request, reply) => {
    const { id, secao } = request.params;
    const { conteudo, ativo } = request.body;
    const usuarioId = request.user.sub;

    const site = await prisma.siteGerado.findFirst({ where: { id, lead: { usuarioId } } });
    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    await prisma.siteSecaoConteudo.upsert({
      where: { siteGeradoId_secao: { siteGeradoId: id, secao } },
      update: { conteudo, ativo: ativo ?? true, updatedAt: new Date() },
      create: { siteGeradoId: id, secao, conteudo, ativo: ativo ?? true },
    });

    return { success: true };
  });

  app.post('/:id/fotos', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({ url: z.string().url(), secao: siteSecaoSchema, legenda: z.string().optional(), ordem: z.number().int().nonnegative().optional() }),
      response: { 201: z.object({ success: z.boolean(), data: z.object({ id: z.string() }) }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { url, secao, legenda, ordem } = request.body;
    const usuarioId = request.user.sub;

    const site = await prisma.siteGerado.findFirst({ where: { id, lead: { usuarioId } } });
    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    const maxOrdem = await prisma.siteFoto.aggregate({ where: { siteGeradoId: id, secao }, _max: { ordem: true } });
    const novaOrdem = ordem ?? (maxOrdem._max.ordem ?? -1) + 1;

    const foto = await prisma.siteFoto.create({ data: { siteGeradoId: id, url, secao, legenda, ordem: novaOrdem } });

    return reply.status(201).send({ success: true, data: { id: foto.id } });
  });

  app.delete('/:id/fotos/:fotoId', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid(), fotoId: z.string().uuid() }),
      response: { 200: z.object({ success: z.boolean() }) },
    },
  }, async (request, reply) => {
    const { id, fotoId } = request.params;
    const usuarioId = request.user.sub;

    const site = await prisma.siteGerado.findFirst({ where: { id, lead: { usuarioId } } });
    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    await prisma.siteFoto.deleteMany({ where: { id: fotoId, siteGeradoId: id } });

    return { success: true };
  });

  app.patch('/:id/status', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({ status: siteStatusSchema }),
      response: { 200: z.object({ success: z.boolean(), data: z.object({ id: z.string(), status: z.string(), urlPublica: z.string().nullable() }) }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { status } = request.body;
    const usuarioId = request.user.sub;

    const site = await prisma.siteGerado.findFirst({ where: { id, lead: { usuarioId } } });
    if (!site) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    const updateData: Record<string, unknown> = { status };
    if (status === 'PUBLICADO' && !site.dataPublicacao) updateData.dataPublicacao = new Date();

    const updated = await prisma.siteGerado.update({ where: { id }, data: updateData });

    const urlPublica = status === 'PUBLICADO' ? `https://${updated.slug}.${process.env.SITE_BASE_DOMAIN || 'seekersites.app'}` : null;

    return { success: true, data: { id: updated.id, status: updated.status, urlPublica } };
  });

  app.post('/:id/duplicar', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({ leadId: z.string().uuid() }),
      response: { 201: z.object({ success: z.boolean(), data: z.object({ siteId: z.string(), slug: z.string() }) }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { leadId } = request.body;
    const usuarioId = request.user.sub;

    const siteOriginal = await prisma.siteGerado.findFirst({ where: { id, lead: { usuarioId } }, include: { fotos: true, secoesConteudo: true } });
    if (!siteOriginal) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site original não encontrado' } });
    }

    const lead = await prisma.lead.findFirst({ where: { id: leadId, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead de destino não encontrado' } });
    }

    const slug = `${lead.nomeEmpresa.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

    const novoSite = await prisma.siteGerado.create({
      data: {
        leadId,
        slug,
        titulo: `${lead.nomeEmpresa} | ${lead.segmento} em ${lead.cidade}`,
        descricao: siteOriginal.descricao,
        secoesAtivas: siteOriginal.secoesAtivas,
        corPrimary: siteOriginal.corPrimary,
        corSecondary: siteOriginal.corSecondary,
        corAccent: siteOriginal.corAccent,
        status: 'rascunho',
      },
    });

    await prisma.siteFoto.createMany({ data: siteOriginal.fotos.map(f => ({ siteGeradoId: novoSite.id, url: f.url, secao: f.secao, legenda: f.legenda, ordem: f.ordem })) });
    await prisma.siteSecaoConteudo.createMany({ data: siteOriginal.secoesConteudo.map(s => ({ siteGeradoId: novoSite.id, secao: s.secao, conteudo: s.conteudo, ativo: s.ativo })) });

    return reply.status(201).send({ success: true, data: { siteId: novoSite.id, slug: novoSite.slug } });
  });

  app.get('/publico/:slug', {
    schema: {
      params: z.object({ slug: z.string() }),
      response: { 200: z.object({ success: z.boolean(), data: z.any() }) },
    },
  }, async (request, reply) => {
    const { slug } = request.params;

    const site = await prisma.siteGerado.findUnique({
      where: { slug },
      include: {
        fotos: { orderBy: { ordem: 'asc' } },
        secoesConteudo: true,
        lead: { select: { nomeEmpresa: true, segmento: true, cidade: true, estado: true, telefone: true, whatsapp: true, instagram: true, notaGoogle: true, numeroAvaliacoes: true, rua: true, numero: true, bairro: true, cep: true, lat: true, lng: true } },
      },
    });

    if (!site || site.status !== 'PUBLICADO') {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Site não encontrado' } });
    }

    const secoes = site.secoesConteudo.reduce((acc, s) => { if (s.ativo) acc[s.secao] = s.conteudo; return acc; }, {} as Record<string, unknown>);

    return { success: true, data: { ...site, secoes, fotos: site.fotos, lead: site.lead, isDemo: true } };
  });
}