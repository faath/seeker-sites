import { FastifyInstance } from 'fastify';
import { authRoutes } from './auth.js';
import { leadsRoutes } from './leads.js';
import { sitesRoutes } from './sites.js';
import { vendasRoutes } from './vendas.js';
import { configuracoesRoutes } from './configuracoes.js';

export async function routes(app: FastifyInstance) {
  await app.register(authRoutes);
  await app.register(leadsRoutes);
  await app.register(sitesRoutes);
  await app.register(vendasRoutes);
  await app.register(configuracoesRoutes);
}