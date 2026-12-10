'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { leadsApi, sitesApi, vendasApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCurrency, formatDateTime, formatRelativeTime } from '@/lib/utils';
import { MessageCircle, Send, DollarSign, Globe, Edit, Trash2, Loader2, ExternalLink, Plus, Save, Eye, QrCode } from 'lucide-react';
import { LEAD_STATUS_LABELS, LEAD_STATUS_COLORS, MENSAGEM_TOM_LABELS, FORMA_PAGAMENTO_LABELS, PAGAMENTO_STATUS_LABELS, SITE_STATUS_LABELS } from '@seeker-sites/shared';
import { toast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const leadId = params.id as string;

  const [lead, setLead] = useState<any>(null);
  const [site, setSite] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('detalhes');
  const [mensagemGerada, setMensagemGerada] = useState('');
  const [mensagemLoading, setMensagemLoading] = useState(false);
  const [siteLoading, setSiteLoading] = useState(false);
  const [vendaDialogOpen, setVendaDialogOpen] = useState(false);
  const [vendaData, setVendaData] = useState({ valor: '', formaPagamento: 'pix', statusPagamento: 'recebido' });

  useEffect(() => { carregarLead(); }, [leadId]);

  const carregarLead = async () => {
    setLoading(true);
    try {
      const response = await leadsApi.obter(leadId);
      if (response.success) {
        setLead(response.data);
        if (response.data.siteGerado) {
          await carregarSite(response.data.siteGerado.id);
        }
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      router.push('/dashboard/meus-leads');
    } finally {
      setLoading(false);
    }
  };

  const carregarSite = async (siteId: string) => {
    try {
      const response = await sitesApi.obter(siteId);
      if (response.success) setSite(response.data);
    } catch (error) { console.error(error); }
  };

  const handleGerarSite = async () => {
    if (!lead) return;
    setSiteLoading(true);
    try {
      const response = await leadsApi.gerarSite(lead.id);
      if (response.success) {
        toast({ title: 'Site gerado!', description: 'Site de demonstração criado com sucesso.' });
        await carregarSite(response.data.siteId);
        setLead(prev => ({ ...prev, status: 'SITE_GERADO', siteGerado: { id: response.data.siteId, slug: response.data.slug } }));
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setSiteLoading(false);
    }
  };

  const handleGerarMensagem = async (tom: string) => {
    if (!lead) return;
    setMensagemLoading(true);
    try {
      const preco = lead.valorOferta || 250;
      const response = await leadsApi.gerarMensagem(lead.id, { tom: tom as any, tipo: 'abordagem', preco });
      if (response.success) {
        setMensagemGerada(response.data.mensagem);
        toast({ title: 'Mensagem gerada', description: 'Copie e envie pelo WhatsApp' });
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setMensagemLoading(false);
    }
  };

  const handleEnviarWhatsApp = async () => {
    if (!lead || !mensagemGerada) return;
    try {
      const response = await leadsApi.gerarMensagem(lead.id, { tom: 'amigavel', tipo: 'abordagem' });
      if (response.success) {
        window.open(response.data.whatsappUrl, '_blank');
        await leadsApi.registrarWhatsAppEnviado(lead.id, response.data.mensagem);
        setLead(prev => ({ ...prev, status: 'CONTACTADO', dataUltimoContato: new Date().toISOString() }));
        toast({ title: 'WhatsApp aberto', description: 'Mensagem copiada para a conversa' });
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  const handleRegistrarVenda = async () => {
    if (!lead || !vendaData.valor) return;
    try {
      const response = await vendasApi.criar({ leadId: lead.id, valor: parseFloat(vendaData.valor), formaPagamento: vendaData.formaPagamento as any, statusPagamento: vendaData.statusPagamento as any });
      if (response.success) {
        toast({ title: 'Venda registrada!', description: `Venda de ${formatCurrency(parseFloat(vendaData.valor))} registrada.` });
        setVendaDialogOpen(false);
        setVendaData({ valor: '', formaPagamento: 'pix', statusPagamento: 'recebido' });
        router.refresh();
      }
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!lead) return null;

  const siteUrl = site ? `https://${site.slug}.seekersites.app` : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{lead.nomeEmpresa}</h1>
          <p className="text-muted-foreground">{lead.segmento} • {lead.cidade}/{lead.estado} • {formatRelativeTime(lead.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <Badge className={cn(LEAD_STATUS_COLORS[lead.status as keyof typeof LEAD_STATUS_COLORS])}>{LEAD_STATUS_LABELS[lead.status]}</Badge>
          {site && <Button variant="outline" asChild><a href={siteUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Ver Site</a></Button>}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
          <TabsTrigger value="site">Site ({site ? 'Gerado' : 'Criar'})</TabsTrigger>
          <TabsTrigger value="mensagem">Mensagem</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
          <TabsTrigger value="venda">Venda</TabsTrigger>
        </TabsList>

        <TabsContent value="detalhes">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle>Informações da Empresa</CardTitle></CardHeader><CardContent className="space-y-3">
              <div><Label>Nome</Label><p>{lead.nomeEmpresa}</p></div>
              <div><Label>Segmento</Label><p>{lead.segmento}</p></div>
              <div><Label>Endereço</Label><p>{lead.rua}, {lead.numero} - {lead.bairro}, {lead.cidade} - {lead.estado}</p></div>
              <div><Label>Telefone</Label><p>{lead.telefone}</p></div>
              <div><Label>WhatsApp</Label><p>{lead.whatsapp || '—'}</p></div>
              <div><Label>Instagram</Label><p>{lead.instagram ? <a href={lead.instagram} target="_blank" rel="noopener noreferrer" className="text-primary underline">{lead.instagram}</a> : '—'}</p></div>
              <div><Label>Avaliação Google</Label><p>{lead.notaGoogle ? `${lead.notaGoogle} (${lead.numeroAvaliacoes} avaliações)` : '—'}</p></div>
              <div><Label>Tem Site Próprio</Label><p>{lead.temSite ? 'Sim' : 'Não'}</p></div>
            </CardContent></Card>

            <Card><CardHeader><CardTitle>Status e Valores</CardTitle></CardHeader><CardContent className="space-y-3">
              <div><Label>Status Atual</Label><Badge className={cn(LEAD_STATUS_COLORS[lead.status as keyof typeof LEAD_STATUS_COLORS])}>{LEAD_STATUS_LABELS[lead.status]}</Badge></div>
              <div><Label>Valor da Oferta</Label><p>{lead.valorOferta ? formatCurrency(Number(lead.valorOferta)) : 'Não definido'}</p></div>
              <div><Label>Primeira Abordagem</Label><p>{lead.dataPrimeiraAbordagem ? formatDateTime(lead.dataPrimeiraAbordagem) : '—'}</p></div>
              <div><Label>Último Contato</Label><p>{lead.dataUltimoContato ? formatDateTime(lead.dataUltimoContato) : '—'}</p></div>
            </CardContent></Card>
          </div>

          <Card className="mt-4"><CardHeader><CardTitle>Anotações</CardTitle></CardHeader><CardContent>
            <Textarea value={lead.anotacoes || ''} placeholder="Adicione anotações sobre este lead..." rows={4} onChange={(e) => { /* TODO: save */ }} />
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="site">
          {!site ? (
            <div className="text-center py-12">
              <Globe className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">Nenhum site gerado</h3>
              <p className="mt-2 text-muted-foreground">Crie um site de demonstração para esta empresa em segundos</p>
              <Button onClick={handleGerarSite} disabled={siteLoading} className="mt-4" size="lg">
                {siteLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ''}Criar Site de Demonstração
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{site.titulo}</h3>
                  <p className="text-sm text-muted-foreground">{siteUrl}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" asChild><a href={siteUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Abrir Site</a></Button>
                  <Button variant="outline" asChild><a href={`${siteUrl}?qr=1`} target="_blank" rel="noopener noreferrer"><QrCode className="mr-2 h-4 w-4" />QR Code</a></Button>
                  <Button onClick={() => sitesApi.atualizarStatus(site.id, site.status === 'PUBLICADO' ? 'DESATIVADO' : 'PUBLICADO')}>
                    {site.status === 'PUBLICADO' ? 'Despublicar' : 'Publicar'}
                  </Button>
                </div>
              </div>
              <Badge className={cn(site.status === 'PUBLICADO' && 'bg-green-100 text-green-800', site.status === 'RASCUNHO' && 'bg-yellow-100 text-yellow-800', site.status === 'DESATIVADO' && 'bg-gray-100 text-gray-800')}>
                {SITE_STATUS_LABELS[site.status as keyof typeof SITE_STATUS_LABELS] || site.status}
              </Badge>
              <div className="text-sm text-muted-foreground">Gerado em {formatDateTime(site.dataGeracao)} {site.dataPublicacao ? `• Publicado em ${formatDateTime(site.dataPublicacao)}` : ''}</div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="mensagem">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle>Gerar Mensagem</CardTitle></CardHeader><CardContent className="space-y-4">
              <div>
                <Label>Tom da Mensagem</Label>
                <Select value="amigavel" onValueChange={(v) => handleGerarMensagem(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(MENSAGEM_TOM_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Preço da Oferta (R$)</Label>
                <Input type="number" step="0.01" min="0" value={lead.valorOferta || 250} onChange={(e) => { /* TODO */ }} />
              </div>
              <Button onClick={() => handleGerarMensagem('amigavel')} disabled={mensagemLoading} className="w-full">
                {mensagemLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ''}Gerar Mensagem
              </Button>
            </CardContent></Card>

            <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Pré-visualização</CardTitle></CardHeader><CardContent>
              <Textarea value={mensagemGerada} readOnly rows={12} className="font-mono text-sm" />
              <div className="flex gap-2 mt-3">
                <Button onClick={handleEnviarWhatsApp} disabled={!mensagemGerada} className="flex-1"><Send className="mr-2 h-4 w-4" />Enviar pelo WhatsApp</Button>
                <Button variant="outline" onClick={() => navigator.clipboard.writeText(mensagemGerada)} disabled={!mensagemGerada}><MessageCircle className="mr-2 h-4 w-4" />Copiar</Button>
              </div>
            </CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="historico">
          <Card><CardContent className="space-y-4">
            {lead.mensagens?.map((msg: any) => (
              <div key={msg.id} className="p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <Badge variant="outline">{msg.tipo === 'ABORDAGEM' ? 'Abordagem' : 'Follow-up'}</Badge>
                  <Badge variant="outline">{MENSAGEM_TOM_LABELS[msg.tom as keyof typeof MENSAGEM_TOM_LABELS] || msg.tom}</Badge>
                  <span>{msg.dataEnvio ? `Enviado em ${formatDateTime(msg.dataEnvio)}` : `Gerado em ${formatDateTime(msg.dataGeracao)}`}</span>
                </div>
                <p className="whitespace-pre-wrap">{msg.conteudo}</p>
              </div>
            ))}
            {lead.historico?.map((h: any) => (
              <div key={h.id} className="p-4 bg-muted/50 rounded-lg border-l-4 border-primary">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">{h.acao} • {formatDateTime(h.createdAt)}</div>
                <p>{h.descricao}</p>
              </div>
            ))}
            {!lead.mensagens?.length && !lead.historico?.length && <p className="text-center text-muted-foreground py-8">Nenhum histórico ainda</p>}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="venda">
          <Card><CardHeader><CardTitle>Registrar Venda</CardTitle></CardHeader><CardContent>
            {lead.status === 'FECHADO' && lead.vendas?.length ? (
              <div className="space-y-3">
                {lead.vendas.map((v: any) => (
                  <div key={v.id} className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex justify-between">
                      <div><span className="font-medium">{formatCurrency(Number(v.valor))}</span> <Badge variant="outline">{FORMA_PAGAMENTO_LABELS[v.formaPagamento]}</Badge> <Badge variant="outline">{PAGAMENTO_STATUS_LABELS[v.statusPagamento]}</Badge></div>
                      <span className="text-sm text-muted-foreground">{formatDateTime(v.dataFechamento)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div><Label>Valor (R$)</Label><Input type="number" step="0.01" min="0" value={vendaData.valor} onChange={(e) => setVendaData({ ...vendaData, valor: e.target.value })} /></div>
                  <div><Label>Forma de Pagamento</Label><Select value={vendaData.formaPagamento} onValueChange={(v) => setVendaData({ ...vendaData, formaPagamento: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(FORMA_PAGAMENTO_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                  </Select></div>
                  <div><Label>Status do Pagamento</Label><Select value={vendaData.statusPagamento} onValueChange={(v) => setVendaData({ ...vendaData, statusPagamento: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(PAGAMENTO_STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                  </Select></div>
                </div>
                <Button onClick={() => setVendaDialogOpen(true)} disabled={!vendaData.valor} className="w-full" size="lg"><DollarSign className="mr-2 h-4 w-4" />Registrar Venda</Button>
              </div>
            )}
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <Dialog open={vendaDialogOpen} onOpenChange={setVendaDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Venda</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div><Label>Valor (R$)</Label><Input type="number" step="0.01" min="0" value={vendaData.valor} onChange={(e) => setVendaData({ ...vendaData, valor: e.target.value })} /></div>
              <div><Label>Forma de Pagamento</Label><Select value={vendaData.formaPagamento} onValueChange={(v) => setVendaData({ ...vendaData, formaPagamento: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(FORMA_PAGAMENTO_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select></div>
              <div><Label>Status do Pagamento</Label><Select value={vendaData.statusPagamento} onValueChange={(v) => setVendaData({ ...vendaData, statusPagamento: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(PAGAMENTO_STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select></div>
            </div>
            <Button onClick={handleRegistrarVenda} disabled={!vendaData.valor || loading} className="w-full" size="lg"><DollarSign className="mr-2 h-4 w-4" />{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ''}Confirmar Venda</Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVendaDialogOpen(false)}>Cancelar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}