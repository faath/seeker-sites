'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { Loader2, Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';

export default function RedefinirSenhaPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  const [tokenValid, setTokenValid] = useState(true);

  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      toast({ title: 'Token inválido', description: 'Link de redefinição inválido ou expirado', variant: 'destructive' });
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (senha !== confirmarSenha) {
      toast({ title: 'Erro', description: 'Senhas não conferem', variant: 'destructive' });
      return;
    }
    if (senha.length < 8) {
      toast({ title: 'Erro', description: 'A senha deve ter pelo menos 8 caracteres', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword(token, senha, confirmarSenha);
      setSuccess(true);
      toast({ title: 'Senha alterada!', description: 'Sua senha foi redefinida com sucesso' });
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (!tokenValid) {
    return (
      <Card>
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-destructive/10 flex items-center justify-center">
            <Lock className="h-7 w-7 text-destructive" />
          </div>
          <CardTitle>Link Inválido</CardTitle>
          <CardDescription>Este link de redefinição expirou ou é inválido</CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <Link href="/auth/esqueci-senha" className="text-primary hover:underline">Solicitar novo link</Link>
        </CardContent>
      </Card>
    );
  }

  if (success) {
    return (
      <Card>
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center">
            <CheckCircle className="h-7 w-7 text-green-600" />
          </div>
          <CardTitle>Senha Redefinida!</CardTitle>
          <CardDescription>Sua nova senha foi salva com sucesso</CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <Link href="/auth/login" className="text-primary hover:underline font-medium">Fazer Login</Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto h-12 w-12 rounded-xl bg-primary flex items-center justify-center">
          <Lock className="h-7 w-7 text-primary-foreground" />
        </div>
        <CardTitle>Nova Senha</CardTitle>
        <CardDescription>Digite sua nova senha (mínimo 8 caracteres)</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="senha">Nova Senha</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="senha" type={showPassword ? 'text' : 'password'} placeholder="Nova senha" value={senha} onChange={(e) => setSenha(e.target.value)} className="pl-10 pr-10" required autoComplete="new-password" minLength={8} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmarSenha">Confirmar Nova Senha</Label>
            <Input id="confirmarSenha" type={showPassword ? 'text' : 'password'} placeholder="Repita a nova senha" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} required autoComplete="new-password" />
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ''}Redefinir Senha
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col space-y-3">
        <p className="text-sm text-muted-foreground text-center">
          <Link href="/auth/login" className="text-primary hover:underline">Voltar para o login</Link>
        </p>
      </CardFooter>
    </Card>
  );
}