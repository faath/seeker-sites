import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';
import { env } from '../utils/env.js';
import { authRegisterSchema, authLoginSchema, authForgotPasswordSchema, authResetPasswordSchema } from '@seeker-sites/shared';
import { randomBytes } from 'crypto';

const TOKEN_EXPIRY = '15m';
const REFRESH_EXPIRY = '7d';
const RESET_TOKEN_EXPIRY = 3600000; // 1 hora

function generateResetToken() {
  return randomBytes(32).toString('hex');
}

async function sendResetEmail(email: string, token: string) {
  const resetUrl = `${env.FRONTEND_URL}/redefinir-senha?token=${token}`;
  console.log(`📧 E-mail de recuperação para ${email}: ${resetUrl}`);
}

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', {
    schema: {
      body: authRegisterSchema,
      response: {
        201: z.object({
          success: z.boolean(),
          data: z.object({
            user: z.object({
              id: z.string(),
              nome: z.string(),
              email: z.string(),
              whatsapp: z.string(),
            }),
            accessToken: z.string(),
            refreshToken: z.string(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const { nome, email, senha, whatsapp, cidade, estado, precoPadraoOferta, metaMensal } = request.body;

    const existing = await prisma.usuario.findUnique({ where: { email } });
    if (existing) {
      return reply.status(409).send({
        success: false,
        error: { code: 'EMAIL_EXISTS', message: 'E-mail já cadastrado' },
      });
    }

    const senhaHash = await bcrypt.hash(senha, 12);

    const usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senhaHash,
        whatsapp,
        cidade,
        estado,
        precoPadraoOferta: precoPadraoOferta ?? 250,
        metaMensal: metaMensal ?? 2000,
      },
      select: { id: true, nome: true, email: true, whatsapp: true },
    });

    await prisma.configuracoesUsuario.create({
      data: { usuarioId: usuario.id },
    });

    const accessToken = app.jwt.sign({ sub: usuario.id, email: usuario.email, nome: usuario.nome, plano: 'FREE' }, { expiresIn: TOKEN_EXPIRY });
    const refreshToken = app.jwt.sign({ sub: usuario.id, type: 'refresh' }, { expiresIn: REFRESH_EXPIRY, secret: env.JWT_REFRESH_SECRET });

    await prisma.refreshToken.create({
      data: { usuarioId: usuario.id, token: refreshToken, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });

    return reply.status(201).send({
      success: true,
      data: { user: usuario, accessToken, refreshToken },
    });
  });

  app.post('/auth/login', {
    schema: {
      body: authLoginSchema,
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.object({
            user: z.object({
              id: z.string(),
              nome: z.string(),
              email: z.string(),
              whatsapp: z.string(),
              foto: z.string().nullable(),
              cidade: z.string().nullable(),
              estado: z.string().nullable(),
              precoPadraoOferta: z.number(),
              metaMensal: z.number(),
              plano: z.string(),
            }),
            accessToken: z.string(),
            refreshToken: z.string(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const { email, senha, lembrar } = request.body;

    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario) {
      return reply.status(401).send({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos' } });
    }

    const valid = await bcrypt.compare(senha, usuario.senhaHash);
    if (!valid) {
      return reply.status(401).send({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos' } });
    }

    const accessToken = app.jwt.sign(
      { sub: usuario.id, email: usuario.email, nome: usuario.nome, plano: usuario.plano },
      { expiresIn: lembrar ? '30d' : TOKEN_EXPIRY }
    );
    const refreshToken = app.jwt.sign(
      { sub: usuario.id, type: 'refresh' },
      { expiresIn: lembrar ? '60d' : REFRESH_EXPIRY, secret: env.JWT_REFRESH_SECRET }
    );

    await prisma.refreshToken.create({
      data: { usuarioId: usuario.id, token: refreshToken, expiresAt: new Date(Date.now() + (lembrar ? 60 : 7) * 24 * 60 * 60 * 1000) },
    });

    return reply.send({
      success: true,
      data: {
        user: {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          whatsapp: usuario.whatsapp,
          foto: usuario.foto,
          cidade: usuario.cidade,
          estado: usuario.estado,
          precoPadraoOferta: Number(usuario.precoPadraoOferta),
          metaMensal: Number(usuario.metaMensal),
          plano: usuario.plano,
        },
        accessToken,
        refreshToken,
      },
    });
  });

  app.post('/auth/refresh', {
    schema: {
      body: z.object({ refreshToken: z.string() }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.object({ accessToken: z.string(), refreshToken: z.string() }),
        }),
      },
    },
  }, async (request, reply) => {
    const { refreshToken } = request.body;

    try {
      const decoded = app.jwt.verify(refreshToken, { secret: env.JWT_REFRESH_SECRET }) as { sub: string; type: string };
      if (decoded.type !== 'refresh') throw new Error('Invalid token type');

      const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
      if (!stored || stored.expiresAt < new Date()) {
        return reply.status(401).send({ success: false, error: { code: 'TOKEN_EXPIRED', message: 'Refresh token expirado' } });
      }

      const usuario = await prisma.usuario.findUnique({ where: { id: decoded.sub } });
      if (!usuario) {
        return reply.status(401).send({ success: false, error: { code: 'USER_NOT_FOUND', message: 'Usuário não encontrado' } });
      }

      await prisma.refreshToken.delete({ where: { token: refreshToken } });

      const newAccessToken = app.jwt.sign({ sub: usuario.id, email: usuario.email, nome: usuario.nome, plano: usuario.plano }, { expiresIn: TOKEN_EXPIRY });
      const newRefreshToken = app.jwt.sign({ sub: usuario.id, type: 'refresh' }, { expiresIn: REFRESH_EXPIRY, secret: env.JWT_REFRESH_SECRET });

      await prisma.refreshToken.create({
        data: { usuarioId: usuario.id, token: newRefreshToken, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      });

      return { success: true, data: { accessToken: newAccessToken, refreshToken: newRefreshToken } };
    } catch {
      return reply.status(401).send({ success: false, error: { code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token inválido' } });
    }
  });

  app.post('/auth/logout', {
    preHandler: app.authenticate,
    schema: {
      body: z.object({ refreshToken: z.string().optional() }),
      response: { 200: z.object({ success: z.boolean(), message: z.string() }) },
    },
  }, async (request, reply) => {
    const { refreshToken } = request.body;
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    } else {
      await prisma.refreshToken.deleteMany({ where: { usuarioId: request.user.sub } });
    }
    return { success: true, message: 'Logout realizado com sucesso' };
  });

  app.post('/auth/forgot-password', {
    schema: {
      body: authForgotPasswordSchema,
      response: { 200: z.object({ success: z.boolean(), message: z.string() }) },
    },
  }, async (request, reply) => {
    const { email } = request.body;

    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario) {
      return { success: true, message: 'Se o e-mail existir, você receberá instruções' };
    }

    const token = generateResetToken();
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY);

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { senhaHash: `${token}:${expiresAt.getTime()}` },
    });

    await sendResetEmail(email, token);

    return { success: true, message: 'Se o e-mail existir, você receberá instruções' };
  });

  app.post('/auth/reset-password', {
    schema: {
      body: authResetPasswordSchema,
      response: { 200: z.object({ success: z.boolean(), message: z.string() }) },
    },
  }, async (request, reply) => {
    const { token, senha } = request.body;

    const usuario = await prisma.usuario.findFirst({
      where: { senhaHash: { startsWith: `${token}:` } },
    });

    if (!usuario) {
      return reply.status(400).send({ success: false, error: { code: 'INVALID_TOKEN', message: 'Token inválido ou expirado' } });
    }

    const [, expiresAtStr] = usuario.senhaHash.split(':');
    const expiresAt = Number(expiresAtStr);
    if (Date.now() > expiresAt) {
      return reply.status(400).send({ success: false, error: { code: 'TOKEN_EXPIRED', message: 'Token expirado' } });
    }

    const senhaHash = await bcrypt.hash(senha, 12);
    await prisma.usuario.update({ where: { id: usuario.id }, data: { senhaHash } });
    await prisma.refreshToken.deleteMany({ where: { usuarioId: usuario.id } });

    return { success: true, message: 'Senha redefinida com sucesso' };
  });

  app.get('/auth/me', {
    preHandler: app.authenticate,
    schema: {
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.object({
            id: z.string(),
            nome: z.string(),
            email: z.string(),
            whatsapp: z.string(),
            foto: z.string().nullable(),
            cidade: z.string().nullable(),
            estado: z.string().nullable(),
            precoPadraoOferta: z.number(),
            metaMensal: z.number(),
            plano: z.string(),
            createdAt: z.string(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const usuario = await prisma.usuario.findUnique({
      where: { id: request.user.sub },
      select: {
        id: true, nome: true, email: true, whatsapp: true, foto: true,
        cidade: true, estado: true, precoPadraoOferta: true, metaMensal: true, plano: true, createdAt: true,
      },
    });

    if (!usuario) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Usuário não encontrado' } });
    }

    return { success: true, data: { ...usuario, precoPadraoOferta: Number(usuario.precoPadraoOferta), metaMensal: Number(usuario.metaMensal) } };
  });
}