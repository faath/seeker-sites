'use client';

import { useState, useEffect } from 'react';
import { leadsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, formatPhone } from '@/lib/utils';
import { Search, Filter, Download, MapPin, Star, MessageCircle, Globe, CheckCircle, AlertCircle, Plus, Loader2 } from 'lucide-react';
import { NICHOS_PREDEFINIDOS, ESTADOS_BR, LEAD_STATUS_LABELS, LEAD_STATUS_COLORS } from '@seeker-sites/shared';
import { toast } from '@/hooks/use-toast';

export default function BuscarClientesPage() {
  const [filtros, setFiltros] = useState({
    nicho: '',
    estado: '',
    cidade: '',
    avaliacaoMinima: '',
    minAvaliacoes: '',
    somenteSemSite: true,
    somenteComInstagram: false,
    somenteComWhatsApp: false,
    ordenacao: 'melhor_avaliacao',
    pagina: 1,
    porPagina: 20,
  });

  const [resultados, setResultados] = useState<any[]>([]);
  const [meta, setMeta] = useState({ total: 0, totalPaginas: 1 });
  const [loading, setLoading] = useState(false);
  const [salvos, setSalvos] = useState<Set<string>>(new Set());

  const buscar = async () => {
    setLoading(true);
    try {
      const response = await leadsApi.buscar(filtros);
      if (response.success) {
        setResultados(response.data);
        setMeta(response.meta);
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleGerarSite = async (lead: any) => {
    try {
      const response = await leadsApi.gerarSite(lead.id);
      if (response.success) {
        toast({ title: 'Site gerado!', description: 'O site de demonstração foi criado com sucesso.' });
        buscar();
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  const handleExportar = async () => {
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
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Buscar Clientes</h1>
          <p className="text-muted-foreground">Encontre empresas sem site e gere demonstrações em segundos</p>
        </div>
        <Button onClick={handleExportar} variant="outline" disabled={meta.total === 0}>
          <Download className="mr-2 h-4 w-4" />
          Exportar CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros de Busca</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="nicho">Nicho *</Label>
              <Select value={filtros.nicho} onValueChange={(v) => setFiltros({ ...filtros, nicho: v, pagina: 1 })}>
                <SelectTrigger id="nicho"><SelectValue placeholder="Selecione o nicho" /></SelectTrigger>
                <SelectContent>
                  {NICHOS_PREDEFINIDOS.map((n) => <SelectItem key={n} value={n}>{n.charAt(0).toUpperCase() + n.slice(1)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="estado">Estado *</Label>
              <Select value={filtros.estado} onValueChange={(v) => setFiltros({ ...filtros, estado: v, pagina: 1 })}>
                <SelectTrigger id="estado"><SelectValue placeholder="Selecione o estado" /></SelectTrigger>
                <SelectContent>
                  {ESTADOS_BR.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="cidade">Cidade</Label>
              <Input id="cidade" placeholder="Ex: São Paulo" value={filtros.cidade} onChange={(e) => setFiltros({ ...filtros, cidade: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="ordenacao">Ordenar por</Label>
              <Select value={filtros.ordenacao} onValueChange={(v) => setFiltros({ ...filtros, ordenacao: v, pagina: 1 })}>
                <SelectTrigger id="ordenacao"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="melhor_avaliacao">Melhor avaliação</SelectItem>
                  <SelectItem value="mais_avaliacoes">Mais avaliações</SelectItem>
                  <SelectItem value="nome_az">Nome (A-Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Label htmlFor="avaliacaoMinima">Avaliação mínima</Label>
              <Select value={filtros.avaliacaoMinima} onValueChange={(v) => setFiltros({ ...filtros, avaliacaoMinima: v, pagina: 1 })}>
                <SelectTrigger id="avaliacaoMinima"><SelectValue placeholder="Todas" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas</SelectItem>
                  <SelectItem value="4.0">4.0+</SelectItem>
                  <SelectItem value="4.5">4.5+</SelectItem>
                  <SelectItem value="4.8">4.8+</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="minAvaliacoes">Mín. avaliações</Label>
              <Input id="minAvaliacoes" type="number" placeholder="Ex: 20" value={filtros.minAvaliacoes} onChange={(e) => setFiltros({ ...filtros, minAvaliacoes: e.target.value })} />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={filtros.somenteSemSite} onChange={(e) => setFiltros({ ...filtros, somenteSemSite: e.target.checked, pagina: 1 })} className="rounded border-input" />
                <span className="text-sm">Somente sem site</span>
              </label>
            </div>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={filtros.somenteComInstagram} onChange={(e) => setFiltros({ ...filtros, somenteComInstagram: e.target.checked, pagina: 1 })} className="rounded border-input" />
                <span className="text-sm">Com Instagram</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={filtros.somenteComWhatsApp} onChange={(e) => setFiltros({ ...filtros, somenteComWhatsApp: e.target.checked, pagina: 1 })} className="rounded border-input" />
                <span className="text-sm">Com WhatsApp</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={buscar} disabled={!filtros.nicho || !filtros.estado || loading}>
              <Search className="mr-2 h-4 w-4" />
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Buscar'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {meta.total > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{meta.total} empresas encontradas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Empresa</TableHead>
                    <TableHead>Segmento</TableHead>
                    <TableHead>Cidade/Bairro</TableHead>
                    <TableHead className="text-center">Avaliação</TableHead>
                    <TableHead>Contatos</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultados.map((lead) => (
                    <TableRow key={lead.id}>
                      <TableCell className="font-medium">{lead.nomeEmpresa}</TableCell>
                      <TableCell>{lead.segmento}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <span>{lead.cidade}/{lead.estado} - {lead.bairro}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {lead.notaGoogle ? (
                          <div className="flex items-center justify-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium">{lead.notaGoogle}</span>
                            <span className="text-muted-foreground">({lead.numeroAvaliacoes})</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {lead.whatsapp && <Badge variant="outline" className="gap-1"><MessageCircle className="h-3 w-3" /> WhatsApp</Badge>}
                          {lead.instagram && <Badge variant="outline" className="gap-1"><Globe className="h-3 w-3" /> Instagram</Badge>}
                          {lead.telefone && <Badge variant="outline" className="gap-1">📞 {formatPhone(lead.telefone)}</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        {lead.temSite ? (
                          <Badge variant="destructive"><AlertCircle className="mr-1 h-3 w-3" /> Tem site</Badge>
                        ) : (
                          <Badge variant="success"><CheckCircle className="mr-1 h-3 w-3" /> Sem site</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleGerarSite(lead)}>
                            <Plus className="mr-1 h-3 w-3" />
                            Criar Site
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {meta.totalPaginas > 1 && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">Página {meta.pagina} de {meta.totalPaginas}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina - 1 })} disabled={meta.pagina === 1}>Anterior</Button>
                  <Button variant="outline" size="sm" onClick={() => setFiltros({ ...filtros, pagina: meta.pagina + 1 })} disabled={meta.pagina === meta.totalPaginas}>Próxima</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {filtros.nicho && filtros.estado && !loading && meta.total === 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <AlertCircle className="mx-auto h-12 w-12 text-yellow-500" />
              <h3 className="mt-4 text-lg font-medium">Nenhuma empresa encontrada</h3>
              <p className="mt-2 text-muted-foreground">Tente ampliar a região, diminuir a avaliação mínima ou trocar o nicho.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}