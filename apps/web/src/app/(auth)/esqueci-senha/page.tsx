'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { Loader2, Mail, RotateCcw } from 'lucide-react';

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
      toast({ title: 'E-mail enviado', description: 'Verifique sua caixa de entrada para redefinir a senha' });
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <Card>
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center">
            <RotateCcw className="h-7 w-7 text-green-600" />
          </div>
          <CardTitle>E-mail Enviado!</CardTitle>
          <CardDescription>Enviamos instruções para {email}</CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground mb-4">Verifique sua caixa de entrada (e spam) e siga o link para redefinir sua senha.</p>
          <Link href="/auth/login" className="text-primary hover:underline">Voltar para o login</Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto h-12 w-12 rounded-xl bg-primary flex items-center justify-center">
          <Mail className="h-7 w-7 text-primary-foreground" />
        </div>
        <CardTitle>Recuperar Senha</CardTitle>
        <CardDescription>Digite seu e-mail para receber um link de redefinição</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="email" type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" required autoComplete="email" />
            </div>
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : ''}Enviar Link de Redefinição
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col space-y-3">
        <p className="text-sm text-muted-foreground text-center">
          Lembrou a senha? <Link href="/auth/login" className="text-primary hover:underline font-medium">Entrar</Link>
        </p>
      </CardFooter>
    </Card>
  );
}