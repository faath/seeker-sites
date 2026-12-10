import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { usuarioUpdateSchema, mensagemTomSchema } from '@seeker-sites/shared';
import bcrypt from 'bcryptjs';

export async function configuracoesRoutes(app: FastifyInstance) {
  app.get('/perfil', {
    preHandler: app.authenticate,
    schema: {
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.object({
            id: z.string(), nome: z.string(), email: z.string(), whatsapp: z.string(),
            foto: z.string().nullable(), cidade: z.string().nullable(), estado: z.string().nullable(),
            precoPadraoOferta: z.number(), metaMensal: z.number(), plano: z.string(), createdAt: z.string(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const usuario = await prisma.usuario.findUnique({
      where: { id: request.user.sub },
      select: { id: true, nome: true, email: true, whatsapp: true, foto: true, cidade: true, estado: true, precoPadraoOferta: true, metaMensal: true, plano: true, createdAt: true },
    });
    if (!usuario) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Usuário não encontrado' } });
    return { success: true, data: { ...usuario, precoPadraoOferta: Number(usuario.precoPadraoOferta), metaMensal: Number(usuario.metaMensal) } };
  });

  app.patch('/perfil', {
    preHandler: app.authenticate,
    schema: {
      body: usuarioUpdateSchema,
      response: { 200: z.object({ success: z.boolean(), data: z.object({ id: z.string(), nome: z.string(), email: z.string(), whatsapp: z.string(), foto: z.string().nullable(), cidade: z.string().nullable(), estado: z.string().nullable(), precoPadraoOferta: z.number(), metaMensal: z.number() }) }) },
    },
  }, async (request, reply) => {
    const { senhaAtual, novaSenha, confirmarSenha, ...data } = request.body;
    const usuarioId = request.user.sub;

    if (novaSenha) {
      const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
      if (!usuario) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Usuário não encontrado' } });
      const valid = await bcrypt.compare(senhaAtual!, usuario.senhaHash);
      if (!valid) return reply.status(400).send({ success: false, error: { code: 'INVALID_PASSWORD', message: 'Senha atual incorreta' } });
      data.senhaHash = await bcrypt.hash(novaSenha, 12);
    }

    const updated = await prisma.usuario.update({ where: { id: usuarioId }, data, select: { id: true, nome: true, email: true, whatsapp: true, foto: true, cidade: true, estado: true, precoPadraoOferta: true, metaMensal: true } });
    return { success: true, data: { ...updated, precoPadraoOferta: Number(updated.precoPadraoOferta), metaMensal: Number(updated.metaMensal) } };
  });

  app.delete('/conta', {
    preHandler: app.authenticate,
    schema: { body: z.object({ confirmar: z.literal('CONFIRMO'), senha: z.string() }), response: { 200: z.object({ success: z.boolean(), message: z.string() }) } },
  }, async (request, reply) => {
    const { confirmar, senha } = request.body;
    const usuarioId = request.user.sub;

    if (confirmar !== 'CONFIRMO') return reply.status(400).send({ success: false, error: { code: 'CONFIRMATION_REQUIRED', message: 'Digite CONFIRMO para confirmar a exclusão' } });

    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Usuário não encontrado' } });

    const valid = await bcrypt.compare(senha, usuario.senhaHash);
    if (!valid) return reply.status(400).send({ success: false, error: { code: 'INVALID_PASSWORD', message: 'Senha incorreta' } });

    await prisma.usuario.delete({ where: { id: usuarioId } });
    return { success: true, message: 'Conta excluída com sucesso. Todos os seus dados foram removidos.' };
  });

  app.get('/modelos-mensagem', {
    preHandler: app.authenticate,
    schema: { response: { 200: z.object({ success: z.boolean(), data: z.array(z.object({ id: z.string(), nome: z.string(), conteudo: z.string(), tom: z.string(), variaveis: z.array(z.string()), createdAt: z.string() })) }) } },
  }, async (request, reply) => {
    const modelos = await prisma.modeloMensagem.findMany({ where: { usuarioId: request.user.sub }, orderBy: { createdAt: 'desc' } });
    return { success: true, data: modelos };
  });

  app.post('/modelos-mensagem', {
    preHandler: app.authenticate,
    schema: { body: z.object({ nome: z.string().min(1).max(100), conteudo: z.string().min(1).max(2000), tom: mensagemTomSchema, variaveis: z.array(z.string()).default([]) }), response: { 201: z.object({ success: z.boolean(), data: z.object({ id: z.string() }) }) } },
  }, async (request, reply) => {
    const modelo = await prisma.modeloMensagem.create({ data: { ...request.body, usuarioId: request.user.sub } });
    return reply.status(201).send({ success: true, data: { id: modelo.id } });
  });

  app.delete('/modelos-mensagem/:id', {
    preHandler: app.authenticate,
    schema: { params: z.object({ id: z.string().uuid() }), response: { 200: z.object({ success: z.boolean() }) } },
  }, async (request, reply) => {
    await prisma.modeloMensagem.deleteMany({ where: { id: request.params.id, usuarioId: request.user.sub } });
    return { success: true };
  });

  app.get('/preferencias', {
    preHandler: app.authenticate,
    schema: { response: { 200: z.object({ success: z.boolean(), data: z.object({ precoPadraoOferta: z.number(), tomPadraoMensagem: z.string(), metaMensal: z.number(), emailResumoSemanal: z.boolean(), pushFollowup: z.boolean(), pushMetaAtingida: z.boolean(), googleConectado: z.boolean(), googleEmail: z.string().nullable(), instagramConectado: z.boolean(), instagramUsername: z.string().nullable() }) }) } },
  }, async (request, reply) => {
    const config = await prisma.configuracoesUsuario.findUnique({ where: { usuarioId: request.user.sub } });
    if (!config) {
      const created = await prisma.configuracoesUsuario.create({ data: { usuarioId: request.user.sub } });
      return { success: true, data: { precoPadraoOferta: Number(created.precoPadraoOferta), tomPadraoMensagem: created.tomPadraoMensagem, metaMensal: Number(created.metaMensal), emailResumoSemanal: created.emailResumoSemanal, pushFollowup: created.pushFollowup, pushMetaAtingida: created.pushMetaAtingida, googleConectado: created.googleConectado, googleEmail: created.googleEmail, instagramConectado: created.instagramConectado, instagramUsername: created.instagramUsername } };
    }
    return { success: true, data: { precoPadraoOferta: Number(config.precoPadraoOferta), tomPadraoMensagem: config.tomPadraoMensagem, metaMensal: Number(config.metaMensal), emailResumoSemanal: config.emailResumoSemanal, pushFollowup: config.pushFollowup, pushMetaAtingida: config.pushMetaAtingida, googleConectado: config.googleConectado, googleEmail: config.googleEmail, instagramConectado: config.instagramConectado, instagramUsername: config.instagramUsername } };
  });

  app.patch('/preferencias', {
    preHandler: app.authenticate,
    schema: { body: z.object({ precoPadraoOferta: z.number().positive().optional(), tomPadraoMensagem: mensagemTomSchema.optional(), metaMensal: z.number().positive().optional(), emailResumoSemanal: z.boolean().optional(), pushFollowup: z.boolean().optional(), pushMetaAtingida: z.boolean().optional() }), response: { 200: z.object({ success: z.boolean() }) } },
  }, async (request, reply) => {
    await prisma.configuracoesUsuario.upsert({ where: { usuarioId: request.user.sub }, update: request.body, create: { usuarioId: request.user.sub, ...request.body } });
    return { success: true };
  });

  app.get('/notificacoes', {
    preHandler: app.authenticate,
    schema: { querystring: z.object({ lida: z.boolean().optional(), pagina: z.coerce.number().int().positive().default(1), porPagina: z.coerce.number().int().min(1).max(100).default(20) }), response: { 200: z.object({ success: z.boolean(), data: z.array(z.object({ id: z.string(), tipo: z.string(), titulo: z.string(), mensagem: z.string(), lida: z.boolean(), link: z.string().nullable(), dataCriacao: z.string() })), meta: z.object({ total: z.number(), pagina: z.number(), porPagina: z.number(), totalPaginas: z.number(), temProxima: z.boolean(), temAnterior: z.boolean() }) }) } },
  }, async (request, reply) => {
    const { lida, pagina, porPagina } = request.query;
    const where: Record<string, unknown> = { usuarioId: request.user.sub };
    if (lida !== undefined) where.lida = lida;

    const [notificacoes, total] = await Promise.all([
      prisma.notificacao.findMany({ where, orderBy: { dataCriacao: 'desc' }, skip: (pagina - 1) * porPagina, take: porPagina }),
      prisma.notificacao.count({ where }),
    ]);
    return { success: true, data: notificacoes, meta: { total, pagina, porPagina, totalPaginas: Math.ceil(total / porPagina), temProxima: pagina * porPagina < total, temAnterior: pagina > 1 } };
  });

  app.patch('/notificacoes/:id/ler', {
    preHandler: app.authenticate,
    schema: { params: z.object({ id: z.string().uuid() }), response: { 200: z.object({ success: z.boolean() }) } },
  }, async (request, reply) => {
    await prisma.notificacao.updateMany({ where: { id: request.params.id, usuarioId: request.user.sub }, data: { lida: true } });
    return { success: true };
  });

  app.patch('/notificacoes/ler-todas', {
    preHandler: app.authenticate,
    schema: { response: { 200: z.object({ success: z.boolean() }) } },
  }, async (request, reply) => {
    await prisma.notificacao.updateMany({ where: { usuarioId: request.user.sub, lida: false }, data: { lida: true } });
    return { success: true };
  });
}