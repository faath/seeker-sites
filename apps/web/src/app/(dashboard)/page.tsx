'use client';

import { useEffect, useState } from 'react';
import { vendasApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { TrendingUp, Users, Globe, Target, ArrowUpRight, DollarSign } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDashboard();
  }, []);

  const carregarDashboard = async () => {
    try {
      const response = await vendasApi.dashboard({ periodo: 'mes_atual' });
      if (response.success) setMetrics(response.data);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Visão geral do seu negócio</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}><CardContent className="h-24 animate-pulse" /></Card>
          ))}
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const cards = [
    { title: 'Vendido no Mês', value: formatCurrency(metrics.totalVendidoMes), icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Total Vendido', value: formatCurrency(metrics.totalVendidoTotal), icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Leads Contactados', value: metrics.leadsContactadosMes.toString(), icon: Users, color: 'text-purple-600', bg: 'bg-purple-100' },
    { title: 'Sites Gerados', value: metrics.sitesGerados.toString(), icon: Globe, color: 'text-orange-600', bg: 'bg-orange-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral do seu negócio</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className={cn('h-4 w-4', card.color)} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Vendas - Últimos 30 dias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.vendasUltimos30Dias}>
                  <defs>
                    <linearGradient id="colorVendas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="data" tickFormatter={(v) => new Date(v).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} />
                  <YAxis tickFormatter={(v) => formatCurrency(v)} />
                  <Tooltip formatter={(v: number) => [formatCurrency(v), 'Vendas']} />
                  <Area type="monotone" dataKey="valor" stroke="#3b82f6" fillOpacity={1} fill="url(#colorVendas)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Funil de Vendas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: 'NOVO', label: 'Novos', color: 'bg-blue-500' },
              { key: 'SITE_GERADO', label: 'Site Gerado', color: 'bg-purple-500' },
              { key: 'CONTACTADO', label: 'Contactados', color: 'bg-yellow-500' },
              { key: 'NEGOCIACAO', label: 'Negociação', color: 'bg-orange-500' },
              { key: 'FECHADO', label: 'Fechados', color: 'bg-green-500' },
              { key: 'PERDIDO', label: 'Perdidos', color: 'bg-red-500' },
            ].map((stage) => {
              const count = metrics.funil[stage.key] || 0;
              return (
                <div key={stage.key} className="flex items-center gap-3">
                  <div className="w-24 text-sm font-medium">{stage.label}</div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full transition-all', stage.color)} style={{ width: `${metrics.funil.NOVO > 0 ? (count / metrics.funil.NOVO) * 100 : 0}%` }} />
                  </div>
                  <Badge variant="outline" className="w-16 text-right">{count}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Próximas Ações (Follow-up)</CardTitle>
          </CardHeader>
          <CardContent>
            {metrics.proximasAcoes.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Nenhum lead aguardando follow-up</p>
            ) : (
              <div className="space-y-3">
                {metrics.proximasAcoes.slice(0, 5).map((lead: any) => (
                  <div key={lead.leadId} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div>
                      <p className="font-medium">{lead.nomeEmpresa}</p>
                      <p className="text-sm text-muted-foreground">Contactado há {lead.diasParado} dias</p>
                    </div>
                    <Badge variant={lead.diasParado > 7 ? 'destructive' : 'warning'}>
                      {lead.diasParado}d
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Meta Mensal</CardTitle>
            <Badge variant="outline">{Math.round(metrics.progressoMeta)}%</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Vendido: {formatCurrency(metrics.totalVendidoMes)}</span>
                <span>Meta: {formatCurrency(metrics.metaMensal)}</span>
              </div>
              <Progress value={metrics.progressoMeta} className="h-3" />
              <p className="text-sm text-muted-foreground">
                {metrics.totalVendidoMes >= metrics.metaMensal ? '🎉 Meta atingida!' : `Faltam ${formatCurrency(metrics.metaMensal - metrics.totalVendidoMes)}`}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Taxa de Conversão</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-green-600">{metrics.taxaConversao.toFixed(1)}%</div>
            <p className="text-sm text-muted-foreground">{metrics.funil.FECHADO} de {metrics.funil.CONTACTADO + metrics.funil.NEGOCIACAO + metrics.funil.FECHADO} contactados fecharam</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ticket Médio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold">{formatCurrency(metrics.ticketMedio)}</div>
            <p className="text-sm text-muted-foreground">Valor médio por venda fechada</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Melhor Nicho</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.melhorNicho || '—'}</div>
            <p className="text-sm text-muted-foreground">Nicho com maior faturamento no período</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}