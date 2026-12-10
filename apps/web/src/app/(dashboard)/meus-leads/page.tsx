'use client';

import { useState, useEffect } from 'react';
import { leadsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, formatRelativeTime, formatDate } from '@/lib/utils';
import { Search, Filter, Download, Plus, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { LEAD_STATUS, LEAD_STATUS_LABELS, LEAD_STATUS_COLORS, PERDIDO_MOTIVO_LABELS } from '@seeker-sites/shared';
import { toast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const STATUS_ORDER = ['NOVO', 'SITE_GERADO', 'CONTACTADO', 'NEGOCIACAO', 'FECHADO', 'PERDIDO'];

export default function MeusLeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filtros, setFiltros] = useState({ status: '', nicho: '', cidade: '', busca: '', pagina: 1, porPagina: 20 });
  const [meta, setMeta] = useState({ total: 0, totalPaginas: 1 });
  const [viewMode, setViewMode] = useState<'kanban' | 'tabela'>('kanban');
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [discardMotivo, setDiscardMotivo] = useState('');

  useEffect(() => { carregarLeads(); }, [filtros]);

  const carregarLeads = async () => {
    setLoading(true);
    try {
      const response = await leadsApi.listar(filtros);
      if (response.success) {
        setLeads(response.data);
        setMeta(response.meta);
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleMoverStatus = async (leadId: string, novoStatus: string) => {
    try {
      const response = await leadsApi.atualizarStatus(leadId, novoStatus);
      if (response.success) {
        toast({ title: 'Status atualizado', description: `Lead movido para ${LEAD_STATUS_LABELS[novoStatus as keyof typeof LEAD_STATUS_LABELS]}` });
        carregarLeads();
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  const handleAbrirDescartar = (lead: any) => {
    setSelectedLead(lead);
    setDiscardDialogOpen(true);
  };

  const handleConfirmarDescartar = async () => {
    if (!selectedLead || !discardMotivo) return;
    try {
      await leadsApi.descartar(selectedLead.id, discardMotivo);
      toast({ title: 'Lead descartado', description: 'O lead foi movido para Perdido' });
      setDiscardDialogOpen(false);
      setDiscardMotivo('');
      setSelectedLead(null);
      carregarLeads();
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  const leadsPorStatus = STATUS_ORDER.reduce((acc, status) => {
    acc[status] = leads.filter(l => l.status === status);
    return acc;
  }, {} as Record<string, any[]>);

  if (viewMode === 'kanban') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Meus Leads</h1>
            <p className="text-muted-foreground">Gerencie seu funil de vendas</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setViewMode('tabela')}>Visualizar Tabela</Button>
            <Button onClick={handleExportar} disabled={meta.total === 0}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
          </div>
        </div>

        <div className="flex gap-4 mb-4">
          <Input placeholder="Buscar por nome, telefone..." value={filtros.busca} onChange={(e) => setFiltros({ ...filtros, busca: e.target.value, pagina: 1 })} className="w-64" />
          <Select value={filtros.status} onValueChange={(v) => setFiltros({ ...filtros, status: v, pagina: 1 })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectItem value="">Todos</SelectItem>{LEAD_STATUS.map(s => <SelectItem key={s} value={s}>{LEAD_STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={filtros.nicho} onValueChange={(v) => setFiltros({ ...filtros, nicho: v, pagina: 1 })}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Nicho" /></SelectTrigger>
            <SelectContent><SelectItem value="">Todos</SelectItem>{['estética', 'barbearia', 'restaurante'].map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-4" style={{ minWidth: '100%' }}>
          {STATUS_ORDER.map((status) => (
            <div key={status} className="min-w-[300px] max-w-[300px] flex flex-col">
              <div className={cn('flex items-center justify-between px-3 py-2 rounded-t-lg', LEAD_STATUS_COLORS[status as keyof typeof LEAD_STATUS_COLORS])}>
                <h3 className="font-medium text-sm">{LEAD_STATUS_LABELS[status]}</h3>
                <Badge variant="outline" className="text-xs">{leadsPorStatus[status]?.length || 0}</Badge>
              </div>
              <div className="flex-1 bg-muted/30 rounded-b-lg p-3 space-y-3 min-h-[400px] overflow-y-auto">
                {leadsPorStatus[status]?.map((lead) => (
                  <div key={lead.id} className="bg-card border rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.location.href = `/dashboard/lead/${lead.id}`}>
                    <div className="font-medium text-sm">{lead.nomeEmpresa}</div>
                    <div className="text-xs text-muted-foreground">{lead.cidade}/{lead.estado} - {lead.segmento}</div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <span>{formatRelativeTime(lead.updatedAt)}</span>
                      {lead.valorOferta && <span className="font-medium text-green-600">{formatCurrency(Number(lead.valorOferta))}</span>}
                    </div>
                    {status === 'CONTACTADO' && lead.dataUltimoContato && (() => {
                      const dias = Math.floor((Date.now() - new Date(lead.dataUltimoContato).getTime()) / (1000 * 60 * 60 * 24));
                      if (dias > 3) return <Badge variant="destructive" className="mt-2 text-xs">Follow-up: {dias}d</Badge>;
                    })()}
                  </div>
                ))}
                {leadsPorStatus[status]?.length === 0 && (
                  <div className="text-center text-muted-foreground text-sm py-8">Arraste um lead para cá</div>
                )}
              </div>
            </div>
          ))}
        </div>

        {meta.totalPaginas > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Página {meta.pagina} de {meta.totalPaginas}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina - 1 })} disabled={meta.pagina === 1}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina + 1 })} disabled={meta.pagina === meta.totalPaginas}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meus Leads</h1>
          <p className="text-muted-foreground">Gerencie seu funil de vendas</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setViewMode('kanban')}>Visualizar Kanban</Button>
          <Button onClick={handleExportar} disabled={meta.total === 0}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <Input placeholder="Buscar por nome, telefone..." value={filtros.busca} onChange={(e) => setFiltros({ ...filtros, busca: e.target.value, pagina: 1 })} className="w-64" />
        <Select value={filtros.status} onValueChange={(v) => setFiltros({ ...filtros, status: v, pagina: 1 })}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent><SelectItem value="">Todos</SelectItem>{LEAD_STATUS.map(s => <SelectItem key={s} value={s}>{LEAD_STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={filtros.nicho} onValueChange={(v) => setFiltros({ ...filtros, nicho: v, pagina: 1 })}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Nicho" /></SelectTrigger>
          <SelectContent><SelectItem value="">Todos</SelectItem>{['estética', 'barbearia', 'restaurante'].map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Segmento</TableHead>
                <TableHead>Cidade</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Valor Oferta</TableHead>
                <TableHead>Último Contato</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-medium">{lead.nomeEmpresa}</TableCell>
                  <TableCell>{lead.segmento}</TableCell>
                  <TableCell>{lead.cidade}/{lead.estado}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn(LEAD_STATUS_COLORS[lead.status as keyof typeof LEAD_STATUS_COLORS])}>{LEAD_STATUS_LABELS[lead.status]}</Badge>
                  </TableCell>
                  <TableCell>{lead.valorOferta ? formatCurrency(Number(lead.valorOferta)) : '—'}</TableCell>
                  <TableCell>{lead.dataUltimoContato ? formatRelativeTime(lead.dataUltimoContato) : '—'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => window.location.href = `/dashboard/lead/${lead.id}`}>Ver</Button>
                      {['NOVO', 'SITE_GERADO', 'CONTACTADO', 'NEGOCIACAO'].includes(lead.status) && (
                        <Button variant="outline" size="sm" onClick={() => handleAbrirDescartar(lead)}>Descartar</Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {meta.totalPaginas > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Página {meta.pagina} de {meta.totalPaginas}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina - 1 })} disabled={meta.pagina === 1}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina + 1 })} disabled={meta.pagina === meta.totalPaginas}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      <Dialog open={discardDialogOpen} onOpenChange={setDiscardDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Descartar Lead</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Tem certeza que deseja descartar <strong>{selectedLead?.nomeEmpresa}</strong>?</p>
            <div>
              <Label>Motivo</Label>
              <Select value={discardMotivo} onValueChange={setDiscardMotivo}>
                <SelectTrigger><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PERDIDO_MOTIVO_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Label>Observações</Label>
            <Textarea placeholder="Detalhes adicionais..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscardDialogOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleConfirmarDescartar} disabled={!discardMotivo}>Confirmar Descarte</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

async function handleExportar() {
  try {
    const response = await leadsApi.exportarCSV(filtros);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  } catch (error: any) {
    toast({ title: 'Erro', description: error.message, variant: 'destructive' });
  }
}