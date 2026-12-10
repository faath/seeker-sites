'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { sitesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { MessageCircle, MapPin, Clock, Star, Check, Phone, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SitePublicoPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [site, setSite] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const carregar = async () => {
      try {
        const response = await sitesApi.publico(slug);
        if (response.success) setSite(response.data);
        else setError(true);
      } catch { setError(true); }
      finally { setLoading(false); }
    };
    carregar();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (error || !site) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Site não encontrado</h1>
          <p className="mt-2 text-gray-500">Este site de demonstração não existe ou foi removido.</p>
        </div>
      </div>
    );
  }

  const lead = site.lead;
  const secoes = site.secoes || {};
  const fotos = site.fotos || [];
  const paleta = { primary: site.corPrimary, secondary: site.corSecondary, accent: site.corAccent };

  const fotoHero = fotos.find((f: any) => f.secao === 'HERO')?.url || fotos[0]?.url;
  const fotosGaleria = fotos.filter((f: any) => f.secao === 'GALERIA' || f.secao === 'SOBRE').slice(0, 6);
  const servicos = secoes.SERVICOS?.servicos || [];
  const avaliacoes = lead.avaliacoesImportadas || [];

  return (
    <div className="min-h-screen bg-white" style={{ '--color-primary': paleta.primary, '--color-secondary': paleta.secondary }}>
      {site.isDemo && (
        <div className="bg-amber-100 border-b border-amber-200 px-4 py-2 text-center text-sm text-amber-800">
          🎁 Site de demonstração criado por Seeker Sites • <a href="https://seekersites.app" target="_blank" rel="noopener" className="underline hover:text-amber-900">Quero um site para meu negócio</a>
        </div>
      )}

      <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-[var(--color-primary)] flex items-center justify-center text-white font-bold text-lg">
                {lead.nomeEmpresa.charAt(0)}
              </div>
              <span className="font-semibold text-xl">{lead.nomeEmpresa}</span>
            </div>
            <a href={`https://wa.me/${lead.whatsapp?.replace(/\D/g, '') || lead.telefone?.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="relative h-[60vh] min-h-[400px] flex items-center" style={{ backgroundImage: fotoHero ? `url(${fotoHero})` : 'none', backgroundSize: 'cover', backgroundPosition: 'center' }}>
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-white">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">{secoes.HERO?.titulo || lead.nomeEmpresa}</h1>
            <p className="text-xl sm:text-2xl mb-8 max-w-2xl">{secoes.HERO?.subtitulo || `${lead.segmento.charAt(0).toUpperCase() + lead.segmento.slice(1)} em ${lead.cidade}`}</p>
            <a href={`https://wa.me/${lead.whatsapp?.replace(/\D/g, '') || lead.telefone?.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-white text-gray-900 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors">
              <MessageCircle className="h-6 w-6" />
              {secoes.HERO?.cta || 'Agendar pelo WhatsApp'}
            </a>
          </div>
        </section>

        {secoes.SOBRE?.descricao && (
          <section className="py-20 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid md:grid-cols-2 gap-12 items-center">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-4">Sobre a {lead.nomeEmpresa}</h2>
                  <p className="text-gray-600 text-lg leading-relaxed">{secoes.SOBRE.descricao}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {fotos.filter((f: any) => f.secao === 'SOBRE').slice(0, 2).map((foto: any, i: number) => (
                    <img key={i} src={foto.url} alt={foto.legenda || 'Sobre'} className="w-full h-48 object-cover rounded-xl" />
                  ))}
                  {fotos.filter((f: any) => f.secao === 'SOBRE').length < 2 && (
                    <div className="col-span-2 h-48 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">Imagem indisponível</div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {servicos.length > 0 && (
          <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Nossos Serviços</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {servicos.map((servico: any, i: number) => (
                  <div key={i} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{servico.nome}</h3>
                    <p className="text-gray-600">{servico.descricao}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {fotosGaleria.length > 0 && (
          <section className="py-20 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Galeria</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {fotosGaleria.map((foto: any, i: number) => (
                  <div key={i} className="aspect-square overflow-hidden rounded-xl group">
                    <img src={foto.url} alt={foto.legenda || `Galeria ${i + 1}`} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {avaliacoes.length > 0 && (
          <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Avaliações de Clientes</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {avaliacoes.slice(0, 6).map((av: any, i: number) => (
                  <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex">
                        {[...Array(5)].map((_, j) => (
                          <Star key={j} className={cn('h-5 w-5', j < (av.estrelas || 5) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300')} />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600 mb-4">"{av.texto}"</p>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-medium">
                        {av.autor?.charAt(0) || 'C'}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{av.autor}</p>
                        <p className="text-xs text-gray-500">{new Date(av.dataAvaliacao).toLocaleDateString('pt-BR')}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-3 gap-8">
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Contato</h3>
                <div className="space-y-4">
                  <a href={`https://wa.me/${lead.whatsapp?.replace(/\D/g, '') || lead.telefone?.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-600 hover:text-gray-900 transition-colors">
                    <MessageCircle className="h-6 w-6 text-green-600" />
                    <span>WhatsApp: {lead.whatsapp || lead.telefone}</span>
                  </a>
                  <div className="flex items-center gap-3 text-gray-600">
                    <MapPin className="h-6 w-6" style={{ color: 'var(--color-primary)' }} />
                    <address className="not-italic">{lead.rua}, {lead.numero} - {lead.bairro}, {lead.cidade} - {lead.estado}</address>
                  </div>
                  {lead.email && (
                    <a href={`mailto:${lead.email}`} className="flex items-center gap-3 text-gray-600 hover:text-gray-900 transition-colors">
                      <Mail className="h-6 w-6" style={{ color: 'var(--color-primary)' }} />
                      <span>{lead.email}</span>
                    </a>
                  )}
                </div>
              </div>
              <div className="md:col-span-2">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Localização</h3>
                <div className="aspect-video rounded-xl overflow-hidden border border-gray-200">
                  <iframe
                    title="Mapa da localização"
                    src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyDUMMY&q=${encodeURIComponent(`${lead.rua}, ${lead.numero} - ${lead.bairro}, ${lead.cidade} - ${lead.estado}`)}`}
                    className="w-full h-full border-0"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-[var(--color-primary)] flex items-center justify-center font-bold text-lg">{lead.nomeEmpresa.charAt(0)}</div>
                <span className="font-semibold text-xl">{lead.nomeEmpresa}</span>
              </div>
              <p className="text-gray-400">{secoes.FOOTER?.copyright || `© ${new Date().getFullYear()} ${lead.nomeEmpresa}. Todos os direitos reservados.`}</p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Serviços</h4>
              <ul className="space-y-2 text-gray-400">
                {servicos.slice(0, 4).map((s: any, i: number) => <li key={i}>{s.nome}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contato</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href={`https://wa.me/${lead.whatsapp?.replace(/\D/g, '') || lead.telefone?.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">WhatsApp</a></li>
                <li>{lead.cidade} - {lead.estado}</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>Desenvolvido por <a href="https://seekersites.app" target="_blank" rel="noopener" className="text-primary hover:underline">Seeker Sites</a></p>
          </div>
        </div>
      </footer>

      <a href={`https://wa.me/${lead.whatsapp?.replace(/\D/g, '') || lead.telefone?.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="fixed bottom-6 right-6 z-50 bg-green-600 text-white p-4 rounded-full shadow-lg hover:bg-green-700 transition-colors animate-bounce">
        <MessageCircle className="h-7 w-7" />
      </a>
    </div>
  );
}