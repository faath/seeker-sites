import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { env } from '../utils/env.js';

export async function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.log.error({ err: error }, 'Erro não tratado');

  if (error.validation) {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados de entrada inválidos',
        details: error.validation.map(v => ({
          field: v.instancePath.replace('/', '') || v.schemaPath,
          message: v.message,
        })),
      },
    });
  }

  if (error instanceof ZodError) {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados de entrada inválidos',
        details: error.flatten().fieldErrors,
      },
    });
  }

  if (error.code === 'FST_JWT_BAD_REQUEST' || error.code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED' || error.code === 'FST_JWT_AUTHORIZATION_TOKEN_INVALID') {
    return reply.status(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Token inválido ou expirado' },
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = (error.meta?.target as string[])?.join(', ') || 'campo';
      return reply.status(409).send({
        success: false,
        error: { code: 'DUPLICATE_ENTRY', message: `${target} já existe` },
      });
    }
    if (error.code === 'P2025') {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Registro não encontrado' },
      });
    }
    if (error.code === 'P2003') {
      return reply.status(400).send({
        success: false,
        error: { code: 'FOREIGN_KEY_CONSTRAINT', message: 'Referência inválida' },
      });
    }
  }

  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? 'Erro interno do servidor' : error.message;

  return reply.status(statusCode).send({
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message,
      ...(env.NODE_ENV === 'development' && { stack: error.stack }),
    },
  });
}