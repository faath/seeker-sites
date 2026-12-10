'use client';

import { useState, useEffect } from 'react';
import { configuracoesApi, authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatCurrency } from '@/lib/utils';
import { Loader2, Save, User, Bell, DollarSign, MessageSquare, Shield, Trash2, AlertCircle } from 'lucide-react';
import { MENSAGEM_TOM_LABELS } from '@seeker-sites/shared';
import { toast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export default function ConfiguracoesPage() {
  const { user, setUser, accessToken, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState('perfil');
  const [saving, setSaving] = useState(false);
  const [perfil, setPerfil] = useState({ nome: '', whatsapp: '', cidade: '', estado: '', precoPadraoOferta: 250, metaMensal: 2000 });
  const [preferencias, setPreferencias] = useState({ tomPadraoMensagem: 'amigavel', emailResumoSemanal: true, pushFollowup: true, pushMetaAtingida: true });
  const [modelos, setModelos] = useState<any[]>([]);
  const [novoModelo, setNovoModelo] = useState({ nome: '', conteudo: '', tom: 'amigavel' });
  const [modeloDialogOpen, setModeloDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  useEffect(() => {
    if (user) {
      setPerfil({ nome: user.nome, whatsapp: user.whatsapp, cidade: user.cidade || '', estado: user.estado || '', precoPadraoOferta: user.precoPadraoOferta, metaMensal: user.metaMensal });
    }
    carregarPreferencias();
    carregarModelos();
  }, [user]);

  const carregarPreferencias = async () => {
    try {
      const response = await configuracoesApi.obterPreferencias();
      if (response.success) setPreferencias(response.data);
    } catch (error) { console.error(error); }
  };

  const carregarModelos = async () => {
    try {
      const response = await configuracoesApi.listarModelos();
      if (response.success) setModelos(response.data);
    } catch (error) { console.error(error); }
  };

  const handleSalvarPerfil = async () => {
    setSaving(true);
    try {
      const response = await configuracoesApi.atualizarPerfil(perfil);
      if (response.success) {
        setUser({ ...user!, ...response.data });
        toast({ title: 'Salvo', description: 'Perfil atualizado com sucesso' });
      }
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
    finally { setSaving(false); }
  };

  const handleSalvarPreferencias = async () => {
    try {
      await configuracoesApi.atualizarPreferencias(preferencias);
      toast({ title: 'Salvo', description: 'Preferências atualizadas' });
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
  };

  const handleCriarModelo = async () => {
    try {
      const response = await configuracoesApi.criarModelo(novoModelo);
      if (response.success) {
        setModelos(prev => [{ id: response.data.id, ...novoModelo, createdAt: new Date().toISOString() }, ...prev]);
        setNovoModelo({ nome: '', conteudo: '', tom: 'amigavel' });
        setModeloDialogOpen(false);
        toast({ title: 'Criado', description: 'Modelo salvo com sucesso' });
      }
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
  };

  const handleExcluirModelo = async (id: string) => {
    try {
      await configuracoesApi.excluirModelo(id);
      setModelos(prev => prev.filter(m => m.id !== id));
      toast({ title: 'Excluído', description: 'Modelo removido' });
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
  };

  const handleAlterarSenha = async () => {
    if (novaSenha !== confirmarSenha) { toast({ title: 'Erro', description: 'Senhas não conferem', variant: 'destructive' }); return; }
    try {
      await configuracoesApi.atualizarPerfil({ senhaAtual, novaSenha, confirmarSenha });
      toast({ title: 'Alterado', description: 'Senha atualizada com sucesso' });
      setSenhaAtual(''); setNovaSenha(''); setConfirmarSenha('');
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
  };

  const handleExcluirConta = async () => {
    try {
      await configuracoesApi.excluirConta('CONFIRMO'); // Simplificado
      logout();
      toast({ title: 'Conta excluída', description: 'Sua conta foi removida permanentemente' });
    } catch (error: any) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground">Gerencie sua conta e preferências</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="perfil"><User className="mr-2 h-4 w-4" />Perfil</TabsTrigger>
          <TabsTrigger value="preferencias"><Bell className="mr-2 h-4 w-4" />Preferências</TabsTrigger>
          <TabsTrigger value="modelos"><MessageSquare className="mr-2 h-4 w-4" />Modelos de Mensagem</TabsTrigger>
          <TabsTrigger value="seguranca"><Shield className="mr-2 h-4 w-4" />Segurança</TabsTrigger>
        </TabsList>

        <TabsContent value="perfil">
          <Card><CardHeader><CardTitle>Dados Pessoais</CardTitle></CardHeader><CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div><Label>Nome Completo</Label><Input value={perfil.nome} onChange={(e) => setPerfil({ ...perfil, nome: e.target.value })} /></div>
              <div><Label>WhatsApp (com DDD)</Label><Input value={perfil.whatsapp} onChange={(e) => setPerfil({ ...perfil, whatsapp: e.target.value })} placeholder="+5511999998888" /></div>
              <div><Label>Cidade</Label><Input value={perfil.cidade} onChange={(e) => setPerfil({ ...perfil, cidade: e.target.value })} /></div>
              <div><Label>Estado</Label><Select value={perfil.estado} onValueChange={(v) => setPerfil({ ...perfil, estado: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA', 'CE', 'PE', 'DF', 'GO', 'ES', 'MA', 'MT', 'MS', 'PA', 'PB', 'RN', 'AL', 'PI', 'SE', 'TO', 'RO', 'AC', 'AM', 'RR', 'AP'].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select></div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div><Label>Preço Padrão da Oferta (R$)</Label><Input type="number" step="0.01" min="0" value={perfil.precoPadraoOferta} onChange={(e) => setPerfil({ ...perfil, precoPadraoOferta: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label>Meta Mensal de Vendas (R$)</Label><Input type="number" step="0.01" min="0" value={perfil.metaMensal} onChange={(e) => setPerfil({ ...perfil, metaMensal: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <Button onClick={handleSalvarPerfil} disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ''}Salvar Alterações</Button>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="preferencias">
          <Card><CardHeader><CardTitle>Preferências do Sistema</CardTitle></CardHeader><CardContent className="space-y-6">
            <div>
              <Label>Tom Padrão das Mensagens</Label>
              <Select value={preferencias.tomPadraoMensagem} onValueChange={(v) => setPreferencias({ ...preferencias, tomPadraoMensagem: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(MENSAGEM_TOM_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-4">
              <Label className="font-medium">Notificações</Label>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center justify-between"><div><p className="font-medium">Resumo Semanal por E-mail</p><p className="text-sm text-muted-foreground">Receba relatório semanal de vendas e leads</p></div><Switch checked={preferencias.emailResumoSemanal} onCheckedChange={(v) => setPreferencias({ ...preferencias, emailResumoSemanal: v })} /></div>
                <div className="flex items-center justify-between"><div><p className="font-medium">Follow-up de Leads</p><p className="text-sm text-muted-foreground">Aviso quando lead não responde em 3 dias</p></div><Switch checked={preferencias.pushFollowup} onCheckedChange={(v) => setPreferencias({ ...preferencias, pushFollowup: v })} /></div>
                <div className="flex items-center justify-between"><div><p className="font-medium">Meta Mensal Atingida</p><p className="text-sm text-muted-foreground">Notificação quando atingir a meta de vendas</p></div><Switch checked={preferencias.pushMetaAtingida} onCheckedChange={(v) => setPreferencias({ ...preferencias, pushMetaAtingida: v })} /></div>
              </div>
            </div>
            <Button onClick={handleSalvarPreferencias}><Save className="mr-2 h-4 w-4" />Salvar Preferências</Button>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="modelos">
          <div className="flex items-center justify-between mb-4">
            <CardTitle>Modelos de Mensagem</CardTitle>
            <Button onClick={() => setModeloDialogOpen(true)}><Plus className="mr-2 h-4 w-4" />Novo Modelo</Button>
          </div>
          <Card><CardContent>
            {modelos.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">Nenhum modelo criado ainda. Crie seu primeiro modelo para agilizar as abordagens.</div>
            ) : (
              <div className="space-y-3">
                {modelos.map((m) => (
                  <div key={m.id} className="flex items-start justify-between p-4 bg-muted/50 rounded-lg">
                    <div className="flex-1 pr-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{m.nome}</span>
                        <Badge variant="outline" className="text-xs">{MENSAGEM_TOM_LABELS[m.tom as keyof typeof MENSAGEM_TOM_LABELS] || m.tom}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{m.conteudo}</p>
                      {m.variaveis?.length && <p className="text-xs text-muted-foreground mt-1">Variáveis: {m.variaveis.join(', ')}</p>}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleExcluirModelo(m.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent></Card>

          <Dialog open={modeloDialogOpen} onOpenChange={setModeloDialogOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>Novo Modelo de Mensagem</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div><Label>Nome do Modelo</Label><Input value={novoModelo.nome} onChange={(e) => setNovoModelo({ ...novoModelo, nome: e.target.value })} placeholder="Ex: Abordagem Amigável" /></div>
                <div><Label>Tom</Label><Select value={novoModelo.tom} onValueChange={(v) => setNovoModelo({ ...novoModelo, tom: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(MENSAGEM_TOM_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select></div>
                <div><Label>Conteúdo (use variáveis: {empresa}, {nota}, {link}, {preco}, {segmento}, {cidade})</Label>
                  <Textarea value={novoModelo.conteudo} onChange={(e) => setNovoModelo({ ...novoModelo, conteudo: e.target.value })} rows={6} placeholder="Oi! Tudo bem? Vi que a {empresa} tem {nota} estrelas..." />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setModeloDialogOpen(false)}>Cancelar</Button>
                <Button onClick={handleCriarModelo} disabled={!novoModelo.nome || !novoModelo.conteudo}>Criar Modelo</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="seguranca">
          <Card><CardHeader><CardTitle>Alterar Senha</CardTitle></CardHeader><CardContent className="space-y-4">
            <div><Label>Senha Atual</Label><Input type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} /></div>
            <div><Label>Nova Senha</Label><Input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} minLength={8} /></div>
            <div><Label>Confirmar Nova Senha</Label><Input type="password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} /></div>
            <Button onClick={handleAlterarSenha} disabled={!senhaAtual || !novaSenha || !confirmarSenha}>Alterar Senha</Button>
          </CardContent></Card>

          <Card className="border-destructive"><CardHeader><CardTitle className="text-destructive">Excluir Conta</CardTitle></CardHeader><CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3"><AlertCircle className="h-6 w-6 text-destructive" /><div><p className="font-medium">Esta ação é irreversível</p><p className="text-sm text-muted-foreground">Todos os seus leads, sites, vendas e dados serão permanentemente removidos.</p></div></div>
              <Button variant="destructive" onClick={handleExcluirConta}><Trash2 className="mr-2 h-4 w-4" />Excluir Minha Conta Permanentemente</Button>
            </div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}