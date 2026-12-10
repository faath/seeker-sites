import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { vendaCreateSchema, formaPagamentoSchema, pagamentoStatusSchema } from '@seeker-sites/shared';
import { leadStatusSchema } from '@seeker-sites/shared';

export async function vendasRoutes(app: FastifyInstance) {
  app.post('/', {
    preHandler: app.authenticate,
    schema: {
      body: vendaCreateSchema,
      response: {
        201: z.object({
          success: z.boolean(),
          data: z.object({ id: z.string(), leadId: z.string(), valor: z.number() }),
        }),
      },
    },
  }, async (request, reply) => {
    const { leadId, valor, dataFechamento, formaPagamento, statusPagamento } = request.body;
    const usuarioId = request.user.sub;

    const lead = await prisma.lead.findFirst({ where: { id: leadId, usuarioId } });
    if (!lead) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Lead não encontrado' } });
    }

    if (!['NEGOCIACAO', 'FECHADO'].includes(lead.status)) {
      return reply.status(400).send({ success: false, error: { code: 'INVALID_STATUS', message: 'Venda só pode ser registrada para leads em Negociação ou Fechado' } });
    }

    const venda = await prisma.venda.create({
      data: {
        leadId,
        usuarioId,
        valor,
        dataFechamento: dataFechamento ? new Date(dataFechamento) : new Date(),
        formaPagamento,
        statusPagamento: statusPagamento || 'a_receber',
      },
    });

    await prisma.lead.update({ where: { id: leadId }, data: { status: 'FECHADO', updatedAt: new Date() } });

    await prisma.historicoLead.create({
      data: { leadId, acao: 'VENDA_REGISTRADA', descricao: `Venda de ${valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} registrada`, dadosNovos: { vendaId: venda.id, valor, formaPagamento } },
    });

    const configuracoes = await prisma.configuracoesUsuario.findUnique({ where: { usuarioId } });
    if (configuracoes?.pushMetaAtingida) {
      const totalMes = await prisma.venda.aggregate({
        where: { usuarioId, dataFechamento: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } },
        _sum: { valor: true },
      });
      if (Number(totalMes._sum.valor || 0) >= Number(configuracoes.metaMensal)) {
        await prisma.notificacao.create({
          data: { usuarioId, tipo: 'META_ATINGIDA', titulo: 'Meta mensal atingida! 🎉', mensagem: `Você atingiu a meta de ${Number(configuracoes.metaMensal).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} este mês!` },
        });
      }
    }

    return reply.status(201).send({ success: true, data: { id: venda.id, leadId: venda.leadId, valor: Number(venda.valor) } });
  });

  app.get('/', {
    preHandler: app.authenticate,
    schema: {
      querystring: z.object({
        pagina: z.coerce.number().int().positive().default(1),
        porPagina: z.coerce.number().int().min(1).max(100).default(20),
        statusPagamento: pagamentoStatusSchema.optional(),
        dataInicio: z.string().datetime().optional(),
        dataFim: z.string().datetime().optional(),
      }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.array(z.object({
            id: z.string(), valor: z.number(), dataFechamento: z.string(), formaPagamento: z.string(), statusPagamento: z.string(),
            lead: z.object({ id: z.string(), nomeEmpresa: z.string(), cidade: z.string(), segmento: z.string() }),
          })),
          meta: z.object({ total: z.number(), pagina: z.number(), porPagina: z.number(), totalPaginas: z.number(), temProxima: z.boolean(), temAnterior: z.boolean() }),
        }),
      },
    },
  }, async (request, reply) => {
    const { pagina, porPagina, statusPagamento, dataInicio, dataFim } = request.query;
    const usuarioId = request.user.sub;

    const where: Record<string, unknown> = { usuarioId };
    if (statusPagamento) where.statusPagamento = statusPagamento;
    if (dataInicio || dataFim) {
      where.dataFechamento = {};
      if (dataInicio) where.dataFechamento = { ...where.dataFechamento, gte: new Date(dataInicio) };
      if (dataFim) where.dataFechamento = { ...where.dataFechamento, lte: new Date(dataFim) };
    }

    const [vendas, total] = await Promise.all([
      prisma.venda.findMany({ where, orderBy: { dataFechamento: 'desc' }, skip: (pagina - 1) * porPagina, take: porPagina, include: { lead: { select: { id: true, nomeEmpresa: true, cidade: true, segmento: true } } } }),
      prisma.venda.count({ where }),
    ]);

    return { success: true, data: vendas.map(v => ({ ...v, valor: Number(v.valor) })), meta: { total, pagina, porPagina, totalPaginas: Math.ceil(total / porPagina), temProxima: pagina * porPagina < total, temAnterior: pagina > 1 } };
  });

  app.get('/dashboard', {
    preHandler: app.authenticate,
    schema: {
      querystring: z.object({ periodo: z.enum(['hoje', '7dias', '30dias', 'mes_atual', 'personalizado']).default('mes_atual'), dataInicio: z.string().datetime().optional(), dataFim: z.string().datetime().optional() }),
      response: {
        200: z.object({
          success: z.boolean(),
          data: z.object({
            totalVendidoMes: z.number(), totalVendidoTotal: z.number(), leadsContactadosMes: z.number(),
            sitesGerados: z.number(), taxaConversao: z.number(), ticketMedio: z.number(),
            melhorNicho: z.string().nullable(), vendasUltimos30Dias: z.array(z.object({ data: z.string(), valor: z.number() })),
            vendasUltimos12Meses: z.array(z.object({ mes: z.string(), valor: z.number() })),
            funil: z.record(z.number()), proximasAcoes: z.array(z.object({ leadId: z.string(), nomeEmpresa: z.string(), status: z.string(), diasParado: z.number(), dataUltimoContato: z.string() })),
            metaMensal: z.number(), progressoMeta: z.number(),
          }),
        }),
      },
    },
  }, async (request, reply) => {
    const { periodo, dataInicio, dataFim } = request.query;
    const usuarioId = request.user.sub;

    let inicio: Date, fim: Date = new Date();
    const now = new Date();
    switch (periodo) {
      case 'hoje': inicio = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
      case '7dias': inicio = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); break;
      case '30dias': inicio = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
      case 'mes_atual': inicio = new Date(now.getFullYear(), now.getMonth(), 1); break;
      case 'personalizado': inicio = dataInicio ? new Date(dataInicio) : new Date(now.getFullYear(), now.getMonth(), 1); fim = dataFim ? new Date(dataFim) : now; break;
      default: inicio = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const [totalVendidoMes, totalVendidoTotal, leadsContactadosMes, sitesGerados, vendasPeriodo, leadsFunil, configuracoes] = await Promise.all([
      prisma.venda.aggregate({ where: { usuarioId, dataFechamento: { gte: inicio, lte: fim } }, _sum: { valor: true } }),
      prisma.venda.aggregate({ where: { usuarioId }, _sum: { valor: true } }),
      prisma.lead.count({ where: { usuarioId, status: { in: ['CONTACTADO', 'NEGOCIACAO', 'FECHADO'] }, dataPrimeiraAbordagem: { gte: inicio, lte: fim } } }),
      prisma.siteGerado.count({ where: { lead: { usuarioId }, dataGeracao: { gte: inicio, lte: fim } } }),
      prisma.venda.findMany({ where: { usuarioId, dataFechamento: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) } }, select: { valor: true, dataFechamento: true } }),
      prisma.lead.groupBy({ by: ['status'], where: { usuarioId }, _count: { status: true } }),
      prisma.configuracoesUsuario.findUnique({ where: { usuarioId } }),
    ]);

    const funil: Record<string, number> = {};
    ['NOVO', 'SITE_GERADO', 'CONTACTADO', 'NEGOCIACAO', 'FECHADO', 'PERDIDO'].forEach(s => funil[s] = 0);
    leadsFunil.forEach(f => funil[f.status] = f._count.status);

    const fechados = funil.FECHADO || 0;
    const contactados = funil.CONTACTADO + funil.NEGOCIACAO + funil.FECHADO;
    const taxaConversao = contactados > 0 ? (fechados / contactados) * 100 : 0;

    const vendasPorDia: Record<string, number> = {};
    vendasPeriodo.forEach(v => { const dia = v.dataFechamento.toISOString().split('T')[0]; vendasPorDia[dia] = (vendasPorDia[dia] || 0) + Number(v.valor); });
    const vendasUltimos30Dias = Object.entries(vendasPorDia).map(([data, valor]) => ({ data, valor })).sort((a, b) => a.data.localeCompare(b.data));

    const vendasPorMes: Record<string, number> = {};
    const vendasAno = await prisma.venda.findMany({ where: { usuarioId, dataFechamento: { gte: new Date(now.getFullYear() - 1, 0, 1) } }, select: { valor: true, dataFechamento: true } });
    vendasAno.forEach(v => { const mes = v.dataFechamento.toISOString().slice(0, 7); vendasPorMes[mes] = (vendasPorMes[mes] || 0) + Number(v.valor); });
    const vendasUltimos12Meses = Object.entries(vendasPorMes).map(([mes, valor]) => ({ mes, valor })).sort((a, b) => a.mes.localeCompare(b.mes));

    const nichoVendas = await prisma.venda.groupBy({ by: ['leadId'], where: { usuarioId, dataFechamento: { gte: inicio } }, _sum: { valor: true } });
    const leadsNicho = await prisma.lead.findMany({ where: { id: { in: nichoVendas.map(n => n.leadId) } }, select: { id: true, segmento: true } });
    const nichoMap = new Map(leadsNicho.map(l => [l.id, l.segmento]));
    const nichoTotals: Record<string, number> = {};
    nichoVendas.forEach(n => { const nicho = nichoMap.get(n.leadId) || 'Outro'; nichoTotals[nicho] = (nichoTotals[nicho] || 0) + Number(n._sum.valor); });
    const melhorNicho = Object.entries(nichoTotals).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const proximasAcoesLeads = await prisma.lead.findMany({
      where: { usuarioId, status: 'CONTACTADO', dataUltimoContato: { lte: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) } },
      orderBy: { dataUltimoContato: 'asc' }, take: 10,
      select: { id: true, nomeEmpresa: true, status: true, dataUltimoContato: true },
    });
    const proximasAcoes = proximasAcoesLeads.map(l => ({ leadId: l.id, nomeEmpresa: l.nomeEmpresa, status: l.status, diasParado: Math.floor((now.getTime() - new Date(l.dataUltimoContato).getTime()) / (24 * 60 * 60 * 1000)), dataUltimoContato: l.dataUltimoContato.toISOString() }));

    const metaMensal = Number(configuracoes?.metaMensal || 2000);
    const progressoMeta = metaMensal > 0 ? Math.min(100, (Number(totalVendidoMes._sum.valor || 0) / metaMensal) * 100) : 0;

    const ticketMedio = fechados > 0 ? Number(totalVendidoTotal._sum.valor || 0) / fechados : 0;

    return { success: true, data: { totalVendidoMes: Number(totalVendidoMes._sum.valor || 0), totalVendidoTotal: Number(totalVendidoTotal._sum.valor || 0), leadsContactadosMes, sitesGerados, taxaConversao: Math.round(taxaConversao * 100) / 100, ticketMedio: Math.round(ticketMedio * 100) / 100, melhorNicho, vendasUltimos30Dias, vendasUltimos12Meses, funil, proximasAcoes, metaMensal, progressoMeta: Math.round(progressoMeta * 100) / 100 } };
  });

  app.get('/export/csv', {
    preHandler: app.authenticate,
    schema: { querystring: z.object({ dataInicio: z.string().datetime().optional(), dataFim: z.string().datetime().optional() }) },
  }, async (request, reply) => {
    const { dataInicio, dataFim } = request.query;
    const usuarioId = request.user.sub;

    const where: Record<string, unknown> = { usuarioId };
    if (dataInicio || dataFim) {
      where.dataFechamento = {};
      if (dataInicio) where.dataFechamento = { ...where.dataFechamento, gte: new Date(dataInicio) };
      if (dataFim) where.dataFechamento = { ...where.dataFechamento, lte: new Date(dataFim) };
    }

    const vendas = await prisma.venda.findMany({ where, orderBy: { dataFechamento: 'desc' }, include: { lead: { select: { nomeEmpresa: true, cidade: true, segmento: true } } } });

    const headers = ['Data', 'Cliente', 'Cidade', 'Segmento', 'Valor', 'Forma Pagamento', 'Status Pagamento'];
    const rows = vendas.map(v => [v.dataFechamento.toISOString().split('T')[0], v.lead.nomeEmpresa, v.lead.cidade, v.lead.segmento, Number(v.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), v.formaPagamento, v.statusPagamento]);

    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

    reply.header('Content-Type', 'text/csv; charset=utf-8');
    reply.header('Content-Disposition', `attachment; filename="vendas-${new Date().toISOString().split('T')[0]}.csv"`);
    return reply.send(csv);
  });

  app.patch('/:id', {
    preHandler: app.authenticate,
    schema: {
      params: z.object({ id: z.string().uuid() }),
      body: z.object({ statusPagamento: pagamentoStatusSchema.optional(), formaPagamento: formaPagamentoSchema.optional(), valor: z.number().positive().optional() }),
      response: { 200: z.object({ success: z.boolean() }) },
    },
  }, async (request, reply) => {
    const { id } = request.params;
    const { statusPagamento, formaPagamento, valor } = request.body;
    const usuarioId = request.user.sub;

    const venda = await prisma.venda.findFirst({ where: { id, usuarioId } });
    if (!venda) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Venda não encontrada' } });
    }

    await prisma.venda.update({ where: { id }, data: { statusPagamento, formaPagamento, valor, updatedAt: new Date() } });

    return { success: true };
  });
}