import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { getPaletaByNicho } from '@seeker-sites/shared';

const prisma = new PrismaClient();

const NICHOS = ['estética', 'barbearia', 'restaurante'];
const ESTADOS = { estética: 'SP', barbearia: 'RJ', restaurante: 'CE' };
const CIDADES = { SP: 'São Paulo', RJ: 'Rio de Janeiro', CE: 'Fortaleza' };

async function main() {
  console.log('🌱 Iniciando seed...');

  await prisma.notificacao.deleteMany();
  await prisma.historicoLead.deleteMany();
  await prisma.venda.deleteMany();
  await prisma.mensagem.deleteMany();
  await prisma.siteSecaoConteudo.deleteMany();
  await prisma.siteFoto.deleteMany();
  await prisma.siteGerado.deleteMany();
  await prisma.avaliacaoImportada.deleteMany();
  await prisma.postImportado.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.modeloMensagem.deleteMany();
  await prisma.configuracoesUsuario.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.usuario.deleteMany();

  const senhaHash = await bcrypt.hash('12345678', 12);

  const usuario = await prisma.usuario.create({
    data: {
      nome: 'João Silva',
      email: 'joao@exemplo.com',
      senhaHash,
      whatsapp: '+5511999998888',
      cidade: 'São Paulo',
      estado: 'SP',
      precoPadraoOferta: 250,
      metaMensal: 2000,
      plano: 'PRO',
    },
  });

  await prisma.configuracoesUsuario.create({
    data: {
      usuarioId: usuario.id,
      precoPadraoOferta: 250,
      tomPadraoMensagem: 'AMIGAVEL',
      metaMensal: 2000,
      emailResumoSemanal: true,
      pushFollowup: true,
      pushMetaAtingida: true,
    },
  });

  await prisma.modeloMensagem.createMany({
    data: [
      { usuarioId: usuario.id, nome: 'Amigável Padrão', conteudo: 'Oi! Tudo bem? Vi que a {empresa} tem {nota} estrelas no Google! 😊\n\nCriei um site demo grátis para mostrar como ficaria: {link}\n\nSeus clientes buscam no Google e não acham vocês. Site por {preco} (único, sem mensalidade).\n\nBora conversar?', tom: 'AMIGAVEL', variaveis: ['empresa', 'nota', 'link', 'preco'] },
      { usuarioId: usuario.id, nome: 'Direto', conteudo: 'Olá, {empresa}. {nota} estrelas no Google - parabéns!\n\nSite demo: {link}\n\nClientes procuram "{segmento} em {cidade}" e não encontram. Site por {preco} (pagamento único).\n\nInteresse?', tom: 'DIRETO', variaveis: ['empresa', 'nota', 'link', 'segmento', 'cidade', 'preco'] },
    ],
  });

  const empresasEstetica = [
    { nome: 'Ac Estética – Itaquera', bairro: 'Itaquera', nota: 4.8, reviews: 120, instagram: '@acestetica', telefone: '+5511987654321', temSite: false },
    { nome: 'Bela Vista Estética – Mooca', bairro: 'Mooca', nota: 4.7, reviews: 95, instagram: '@belavistaestetica', telefone: '+5511977776666', temSite: false },
    { nome: 'Renovare Estética – Tatuapé', bairro: 'Tatuapé', nota: 4.9, reviews: 210, instagram: '@renovareestetica', telefone: '+5511966665555', temSite: false },
    { nome: 'Lumi Estética – Vila Prudente', bairro: 'Vila Prudente', nota: 4.6, reviews: 78, instagram: '@lumiestetica', telefone: '+5511955554444', temSite: false },
    { nome: 'Viva Estética – Santana', bairro: 'Santana', nota: 4.7, reviews: 134, instagram: '@vivestetica', telefone: '+5511944443333', temSite: false },
    { nome: 'Pureza Estética – Jardins', bairro: 'Jardins', nota: 4.8, reviews: 189, instagram: '@purezaestetica', telefone: '+5511933332222', temSite: false },
    { nome: 'Harmonia Estética – Pinheiros', bairro: 'Pinheiros', nota: 4.5, reviews: 67, instagram: '@harmoniaestetica', telefone: '+5511922221111', temSite: false },
    { nome: 'Essence Estética – Vila Madalena', bairro: 'Vila Madalena', nota: 4.6, reviews: 92, instagram: '@essenceestetica', telefone: '+5511911110000', temSite: false },
  ];

  const empresasBarbearia = [
    { nome: 'Barbearia do Zé – Copacabana', bairro: 'Copacabana', nota: 4.9, reviews: 156, instagram: '@barbeariazecopacabana', telefone: '+5521999998888', temSite: false },
    { nome: 'Corte & Barba – Ipanema', bairro: 'Ipanema', nota: 4.8, reviews: 203, instagram: '@cortebarbaipanema', telefone: '+5521988887777', temSite: false },
    { nome: 'Barbearia Clássica – Leblon', bairro: 'Leblon', nota: 4.7, reviews: 89, instagram: '@barbeariaclassicaleblon', telefone: '+5521977776666', temSite: false },
    { nome: 'Barba & Navalha – Barra da Tijuca', bairro: 'Barra da Tijuca', nota: 4.6, reviews: 142, instagram: '@barabanavalhabarra', telefone: '+5521966665555', temSite: false },
  ];

  const empresasRestaurante = [
    { nome: 'Restaurante Sabor Caseiro – Aldeota', bairro: 'Aldeota', nota: 4.8, reviews: 267, instagram: '@saborcaseirofor', telefone: '+5585999998888', temSite: false },
    { nome: 'Cantina da Nona – Meireles', bairro: 'Meireles', nota: 4.9, reviews: 312, instagram: '@cantinadanona', telefone: '+5585988887777', temSite: false },
    { nome: 'Restaurante Temperos – Centro', bairro: 'Centro', nota: 4.7, reviews: 189, instagram: '@restaurantetemperos', telefone: '+5585977776666', temSite: false },
    { nome: 'Sabor & Arte – Benfica', bairro: 'Benfica', nota: 4.6, reviews: 134, instagram: '@saborartefor', telefone: '+5585966665555', temSite: false },
  ];

  async function criarLeads(empresas: typeof empresasEstetica, nicho: string, estado: string, cidade: string) {
    const leads = [];
    for (const emp of empresas) {
      const lead = await prisma.lead.create({
        data: {
          usuarioId: usuario.id,
          nomeEmpresa: emp.nome,
          segmento: nicho,
          rua: 'Rua das Flores',
          numero: String(Math.floor(Math.random() * 999) + 1),
          bairro: emp.bairro,
          cidade,
          estado,
          cep: '00000-000',
          telefone: emp.telefone,
          whatsapp: emp.telefone,
          instagram: `https://instagram.com/${emp.instagram}`,
          notaGoogle: emp.nota,
          numeroAvaliacoes: emp.reviews,
          temSite: emp.temSite,
          status: 'NOVO',
          valorOferta: 250,
        },
      });
      leads.push(lead);

      await prisma.avaliacaoImportada.createMany({
        data: Array.from({ length: Math.min(5, emp.reviews) }, (_, i) => ({
          leadId: lead.id,
          autor: ['Maria Silva', 'João Santos', 'Ana Oliveira', 'Pedro Costa', 'Lucia Ferreira'][i],
          texto: ['Atendimento excelente!', 'Melhor da região', 'Super recomendo', 'Profissionais incríveis', 'Voltarei com certeza'][i],
          estrelas: Math.min(5, Math.max(4, emp.nota + (Math.random() - 0.5))),
          dataAvaliacao: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        })),
      });

      await prisma.postImportado.createMany({
        data: Array.from({ length: 6 }, (_, i) => ({
          leadId: lead.id,
          tipo: i % 3 === 0 ? 'VIDEO' : 'FOTO',
          urlMidia: `https://picsum.photos/seed/${emp.nome.replace(/\s+/g, '')}${i}/1080/1080`,
          legenda: ['Atendimento top! ✨', 'Novidade da semana 🌟', 'Agende seu horário 📲', 'Transformação incrível 💫', 'Equipe preparada 👏', 'Promoção especial 🎁'][i],
          dataPost: new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000),
        })),
      });
    }
    return leads;
  }

  const leadsEstetica = await criarLeads(empresasEstetica, 'estética', 'SP', 'São Paulo');
  const leadsBarbearia = await criarLeads(empresasBarbearia, 'barbearia', 'RJ', 'Rio de Janeiro');
  const leadsRestaurante = await criarLeads(empresasRestaurante, 'restaurante', 'CE', 'Fortaleza');

  const leadComSite = leadsEstetica[0];
  const paletaEstetica = getPaletaByNicho('estética');
  const slug1 = 'ac-estetica-itaquera-sao-paulo-sp-a1b2c3d4';

  const site1 = await prisma.siteGerado.create({
    data: {
      leadId: leadComSite.id,
      slug: slug1,
      titulo: 'Ac Estética | Estética em Itaquera – São Paulo',
      descricao: 'Estética de qualidade em São Paulo. Agende agora!',
      corPrimary: paletaEstetica.primary,
      corSecondary: paletaEstetica.secondary,
      corAccent: paletaEstetica.accent,
      secoesAtivas: ['header', 'hero', 'sobre', 'servicos', 'galeria', 'avaliacoes', 'contato', 'footer'],
      status: 'publicado',
      dataPublicacao: new Date(),
    },
  });

  await prisma.siteFoto.createMany({
    data: [
      { siteGeradoId: site1.id, url: 'https://picsum.photos/seed/acestetica1/1080/1080', secao: 'HERO', legenda: 'Nossa clínica', ordem: 0 },
      { siteGeradoId: site1.id, url: 'https://picsum.photos/seed/acestetica2/1080/1080', secao: 'SOBRE', legenda: 'Equipe', ordem: 1 },
      { siteGeradoId: site1.id, url: 'https://picsum.photos/seed/acestetica3/1080/1080', secao: 'GALERIA', legenda: 'Tratamento facial', ordem: 2 },
      { siteGeradoId: site1.id, url: 'https://picsum.photos/seed/acestetica4/1080/1080', secao: 'GALERIA', legenda: 'Ambiente', ordem: 3 },
    ],
  });

  await prisma.siteSecaoConteudo.createMany({
    data: [
      { siteGeradoId: site1.id, secao: 'HEADER', conteudo: { logo: 'Ac Estética', telefone: '+5511987654321' }, ativo: true },
      { siteGeradoId: site1.id, secao: 'HERO', conteudo: { titulo: 'Ac Estética', subtitulo: 'Estética em Itaquera', cta: 'Agendar pelo WhatsApp' }, ativo: true },
      { siteGeradoId: site1.id, secao: 'SOBRE', conteudo: { descricao: 'A Ac Estética é referência em estética na região de Itaquera. Com 120 avaliações e nota 4.8, oferecemos qualidade e atendimento personalizado.' }, ativo: true },
      { siteGeradoId: site1.id, secao: 'SERVICOS', conteudo: { servicos: [{ nome: 'Limpeza de Pele', descricao: 'Higienização profunda' }, { nome: 'Peeling Químico', descricao: 'Renovação celular' }, { nome: 'Radiofrequência', descricao: 'Estímulo de colágeno' }, { nome: 'Depilação a Laser', descricao: 'Redução permanente' }] }, ativo: true },
      { siteGeradoId: site1.id, secao: 'GALERIA', conteudo: { titulo: 'Nossos Trabalhos' }, ativo: true },
      { siteGeradoId: site1.id, secao: 'AVALIACOES', conteudo: { titulo: 'O que dizem nossos clientes' }, ativo: true },
      { siteGeradoId: site1.id, secao: 'CONTATO', conteudo: { endereco: 'Rua das Flores, 123 - Itaquera, São Paulo - SP', telefone: '+5511987654321', whatsapp: '+5511987654321', horarioFuncionamento: [] }, ativo: true },
      { siteGeradoId: site1.id, secao: 'FOOTER', conteudo: { copyright: '© 2024 Ac Estética. Todos os direitos reservados.', desenvolvidoPor: 'Seeker Sites' }, ativo: true },
    ],
  });

  await prisma.lead.update({ where: { id: leadComSite.id }, data: { status: 'SITE_GERADO' } });

  const leadContactado = leadsEstetica[1];
  await prisma.lead.update({ where: { id: leadContactado.id }, data: { status: 'CONTACTADO', dataPrimeiraAbordagem: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), dataUltimoContato: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) } });
  await prisma.mensagem.create({ data: { leadId: leadContactado.id, usuarioId: usuario.id, tipo: 'ABORDAGEM', conteudo: 'Oi! Vi que a Bela Vista Estética tem 4.7 estrelas...', tom: 'AMIGAVEL', dataGeracao: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), dataEnvio: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) } });
  await prisma.historicoLead.create({ data: { leadId: leadContactado.id, acao: 'WHATSAPP_ENVIADO', descricao: 'Mensagem de abordagem enviada', createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) } });

  const leadNegociacao = leadsEstetica[2];
  await prisma.lead.update({ where: { id: leadNegociacao.id }, data: { status: 'NEGOCIACAO', dataPrimeiraAbordagem: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), dataUltimoContato: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), valorOferta: 300 } });
  await prisma.mensagem.create({ data: { leadId: leadNegociacao.id, usuarioId: usuario.id, tipo: 'ABORDAGEM', conteudo: 'Olá! Tudo bem? A Renovare Estética...', tom: 'AMIGAVEL', dataGeracao: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), dataEnvio: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) } });
  await prisma.mensagem.create({ data: { leadId: leadNegociacao.id, usuarioId: usuario.id, tipo: 'FOLLOWUP', conteudo: 'Oi! Conseguiu ver o site?', tom: 'AMIGAVEL', dataGeracao: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), dataEnvio: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) } });

  const leadFechado1 = leadsBarbearia[0];
  await prisma.lead.update({ where: { id: leadFechado1.id }, data: { status: 'FECHADO', dataPrimeiraAbordagem: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), dataUltimoContato: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), valorOferta: 250 } });
  await prisma.venda.create({ data: { leadId: leadFechado1.id, usuarioId: usuario.id, valor: 250, dataFechamento: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), formaPagamento: 'PIX', statusPagamento: 'RECEBIDO' } });
  await prisma.historicoLead.create({ data: { leadId: leadFechado1.id, acao: 'VENDA_REGISTRADA', descricao: 'Venda de R$ 250,00 registrada', dadosNovos: { valor: 250, formaPagamento: 'PIX' } } });

  const leadFechado2 = leadsRestaurante[0];
  await prisma.lead.update({ where: { id: leadFechado2.id }, data: { status: 'FECHADO', dataPrimeiraAbordagem: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000), dataUltimoContato: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), valorOferta: 400 } });
  await prisma.venda.create({ data: { leadId: leadFechado2.id, usuarioId: usuario.id, valor: 400, dataFechamento: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), formaPagamento: 'CARTAO', statusPagamento: 'RECEBIDO' } });
  await prisma.historicoLead.create({ data: { leadId: leadFechado2.id, acao: 'VENDA_REGISTRADA', descricao: 'Venda de R$ 400,00 registrada', dadosNovos: { valor: 400, formaPagamento: 'CARTAO' } } });

  const leadPerdido = leadsBarbearia[1];
  await prisma.lead.update({ where: { id: leadPerdido.id }, data: { status: 'PERDIDO', anotacoes: 'Cliente informou que já tem site próprio' } });
  await prisma.historicoLead.create({ data: { leadId: leadPerdido.id, acao: 'DESCARTADO', descricao: 'Lead descartado: ja_tem_site' } });

  console.log('✅ Seed concluído!');
  console.log(`👤 Usuário demo: joao@exemplo.com / 12345678`);
  console.log(`📊 ${empresasEstetica.length + empresasBarbearia.length + empresasRestaurante.length} leads criados`);
  console.log(`💰 2 vendas: R$ 250,00 + R$ 400,00 = R$ 650,00`);
  console.log(`🌐 1 site publicado: ${slug1}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });