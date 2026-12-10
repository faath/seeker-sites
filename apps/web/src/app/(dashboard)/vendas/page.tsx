'use client';

import { useState, useEffect } from 'react';
import { vendasApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, formatDate, formatRelativeTime } from '@/lib/utils';
import { Download, Loader2, ChevronLeft, ChevronRight, DollarSign, TrendingUp, Target, Calendar } from 'lucide-react';
import { FORMA_PAGAMENTO_LABELS, PAGAMENTO_STATUS_LABELS } from '@seeker-sites/shared';
import { toast } from '@/hooks/use-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function VendasPage() {
  const [vendas, setVendas] = useState<any[]>([]);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState({ pagina: 1, porPagina: 20, statusPagamento: '', dataInicio: '', dataFim: '' });
  const [meta, setMeta] = useState({ total: 0, totalPaginas: 1 });
  const [periodo, setPeriodo] = useState<'mes_atual' | '30dias' | '12meses'>('mes_atual');

  useEffect(() => { carregarVendas(); carregarDashboard(); }, [filtros, periodo]);

  const carregarVendas = async () => {
    setLoading(true);
    try {
      const response = await vendasApi.listar(filtros);
      if (response.success) { setVendas(response.data); setMeta(response.meta); }
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
    finally { setLoading(false); }
  };

  const carregarDashboard = async () => {
    try {
      const response = await vendasApi.dashboard({ periodo });
      if (response.success) setDashboard(response.data);
    } catch (error) { console.error(error); }
  };

  const handleExportar = async () => {
    try {
      const response = await vendasApi.exportarCSV(filtros);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vendas-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
  };

  if (loading && !dashboard) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Vendas</h1>
          <p className="text-muted-foreground">Acompanhe suas vendas e métricas financeiras</p>
        </div>
        <div className="flex gap-2">
          <Select value={periodo} onValueChange={(v) => setPeriodo(v as any)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="mes_atual">Mês Atual</SelectItem>
              <SelectItem value="30dias">Últimos 30 dias</SelectItem>
              <SelectItem value="12meses">Últimos 12 meses</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleExportar} disabled={meta.total === 0} variant="outline"><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
        </div>
      </div>

      {dashboard && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card><CardHeader><CardTitle>Vendido no Mês</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{formatCurrency(dashboard.totalVendidoMes)}</div></CardContent></Card>
          <Card><CardHeader><CardTitle>Total Histórico</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{formatCurrency(dashboard.totalVendidoTotal)}</div></CardContent></Card>
          <Card><CardHeader><CardTitle>Ticket Médio</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{formatCurrency(dashboard.ticketMedio)}</div></CardContent></Card>
          <Card><CardHeader><CardTitle>Taxa Conversão</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold text-green-600">{dashboard.taxaConversao.toFixed(1)}%</div></CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Meta Mensal</CardTitle><Badge variant="outline">{Math.round(dashboard.progressoMeta)}%</Badge></CardHeader><CardContent><Progress value={dashboard.progressoMeta} className="h-2" /><p className="text-sm text-muted-foreground mt-1">{formatCurrency(dashboard.totalVendidoMes)} de {formatCurrency(dashboard.metaMensal)}</p></CardContent></Card>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="md:col-span-4 lg:col-span-4">
          <CardHeader><CardTitle>Vendas - Últimos 30 dias</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dashboard?.vendasUltimos30Dias || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="data" tickFormatter={(v) => new Date(v).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} />
                  <YAxis tickFormatter={(v) => formatCurrency(v)} />
                  <Tooltip formatter={(v: number) => [formatCurrency(v), 'Vendas']} />
                  <Line type="monotone" dataKey="valor" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3 lg:col-span-3">
          <CardHeader><CardTitle>Evolução Anual</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard?.vendasUltimos12Meses || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={(v) => formatCurrency(v)} />
                  <YAxis dataKey="mes" type="category" tickFormatter={(v) => new Date(v + '-01').toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })} width={80} />
                  <Tooltip formatter={(v: number) => [formatCurrency(v), 'Vendas']} />
                  <Bar dataKey="valor" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Lista de Vendas</CardTitle>
          <div className="flex gap-2">
            <Input placeholder="Data início" type="date" value={filtros.dataInicio} onChange={(e) => setFiltros({ ...filtros, dataInicio: e.target.value, pagina: 1 })} className="w-40" />
            <Input placeholder="Data fim" type="date" value={filtros.dataFim} onChange={(e) => setFiltros({ ...filtros, dataFim: e.target.value, pagina: 1 })} className="w-40" />
            <Select value={filtros.statusPagamento} onValueChange={(v) => setFiltros({ ...filtros, statusPagamento: v, pagina: 1 })}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent><SelectItem value="">Todos</SelectItem><SelectItem value="a_receber">A Receber</SelectItem><SelectItem value="recebido">Recebido</SelectItem></SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Cliente</TableHead><TableHead>Cidade</TableHead><TableHead>Segmento</TableHead><TableHead className="text-right">Valor</TableHead><TableHead>Pagamento</TableHead><TableHead className="text-center">Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {vendas.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>{formatDate(v.dataFechamento)}</TableCell>
                  <TableCell className="font-medium">{v.lead.nomeEmpresa}</TableCell>
                  <TableCell>{v.lead.cidade}/{v.lead.estado}</TableCell>
                  <TableCell>{v.lead.segmento}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(Number(v.valor))}</TableCell>
                  <TableCell>{FORMA_PAGAMENTO_LABELS[v.formaPagamento]}</TableCell>
                  <TableCell className="text-center"><Badge variant={v.statusPagamento === 'recebido' ? 'success' : 'warning'}>{PAGAMENTO_STATUS_LABELS[v.statusPagamento]}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {meta.totalPaginas > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">Página {meta.pagina} de {meta.totalPaginas} • Total: {meta.total}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina - 1 })} disabled={meta.pagina === 1}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina + 1 })} disabled={meta.pagina === meta.totalPaginas}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}