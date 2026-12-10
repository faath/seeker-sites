import type { InstagramProfile, InstagramMedia } from '@seeker-sites/shared';

const LEGENDAS_POR_NICHO: Record<string, string[]> = {
  estética: [
    'Cuidando da sua beleza com carinho ✨',
    'Sua pele merece o melhor tratamento 💆‍♀️',
    'Agende sua avaliação gratuita!',
    'Novidade: tratamento rejuvenescedor 🌟',
    'Equipe especializada pronta para te atender 💕',
  ],
  barbearia: [
    'Corte clássico, estilo moderno 💈',
    'Sua barba merece respeito 🧔',
    'Agende seu horário!',
    'Tradicional com toque contemporâneo ✂️',
    'O melhor corte da região 🏆',
  ],
  'salão de beleza': [
    'Transformando seu visual ✨',
    'Cabelo novo, vida nova 💇‍♀️',
    'Especialistas em coloração e corte 🎨',
    'Seu salão de confiança 💖',
    'Venha se sentir linda! 🌸',
  ],
  restaurante: [
    'Sabor caseiro feito com amor ❤️',
    'Prato do dia: especial da casa 🍽️',
    'Venha almoçar conosco! 🍴',
    'Ingredientes frescos todos os dias 🥗',
    'O melhor da culinária brasileira 🇧🇷',
  ],
  lanchonete: [
    'O melhor burger da cidade 🍔',
    'Batata frita crocante 🍟',
    'Lanche artesanal feito na hora 👨‍🍳',
    'Delivery rápido e quente 🛵',
    'Combo imperdível hoje! 🎁',
  ],
  pizzaria: [
    'Pizza no forno a lenha 🍕',
    'Massa fina e crocante ✨',
    'Peça a sua favorita! 📞',
    'Ingredientes selecionados 🧀',
    'Tradição italiana na sua mesa 🇮🇹',
  ],
  academia: [
    'Seu treino, sua evolução 💪',
    'Foco, força e determinação 🏋️‍♂️',
    'Aula nova essa semana! 📅',
    'Personal trainers à disposição 🎯',
    'Vem treinar com a gente! 🔥',
  ],
  'pet shop': [
    'Seu pet merece o melhor 🐾',
    'Banho e tosa com carinho 🛁',
    'Ração premium e acessórios 🦴',
    'Seu melhor amigo agradece ❤️',
    'Promoção da semana! 🎉',
  ],
  farmácia: [
    'Sua saúde em primeiro lugar 💊',
    'Medicamentos e dermocosméticos 🧴',
    'Farmácia de manipulação 🔬',
    'Entrega grátis acima de R$ 50 🚚',
    'Cuide-se bem! 💚',
  ],
  advocacia: [
    'Direito com ética e excelência ⚖️',
    'Consultoria jurídica especializada 📋',
    'Seus direitos protegidos 🛡️',
    'Atendimento humanizado 🤝',
    'Agende sua consulta 📞',
  ],
  contabilidade: [
    'Sua empresa em dia com o fisco 📊',
    'Contabilidade consultiva 💡',
    'Declarações sem estresse 📝',
    'Planejamento tributário inteligente 🧠',
    'Parceiro do seu negócio 🤝',
  ],
  'clínica odontológica': [
    'Sorriso saudável, vida feliz 😁',
    'Implantes e ortodontia 🦷',
    'Clareamento dental ✨',
    'Atendimento infantil especializado 👶',
    'Sua saúde bucal em boas mãos 🤲',
  ],
  'loja de roupas': [
    'Chegou coleção nova! ✨',
    'Look do dia para você 👗',
    'Moda com preço justo 💰',
    'Tamanhos do PP ao GG 📏',
    'Frete grátis acima de R$ 199 🚚',
  ],
  mecânica: [
    'Seu carro em boas mãos 🔧',
    'Revisão completa com garantia ✅',
    'Troca de óleo e filtros 🛢️',
    'Diagnóstico computadorizado 💻',
    'Oficina de confiança 🏆',
  ],
  imobiliária: [
    'Seu novo lar te espera 🏠',
    'Imóveis para todos os bolsos 💰',
    'Financiamento facilitado 🏦',
    'Visita agendada sem compromisso 📅',
    'A melhor negociação para você 🤝',
  ],
};

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateProfile(username: string, nicho: string): InstagramProfile {
  const nomes = {
    estética: ['Estética Bella', 'Studio Beleza', 'Clínica Estética', 'Espaço Renovar'],
    barbearia: ['Barbearia do Zé', 'Barba & Estilo', 'Corte Certo', 'Barbearia Clássica'],
    'salão de beleza': ['Salão Diva', 'Studio Hair', 'Beleza Pura', 'Salão Encanto'],
    restaurante: ['Restaurante Sabor', 'Cantina da Nona', 'Casa do Chef', 'Temperos'],
    lanchonete: ['Burger House', 'Lanche & Cia', 'Point do Lanche', 'Sabor Burguer'],
    pizzaria: ['Pizzaria Napoli', 'Forno a Lenha', 'Pizza Bella', 'Tradição Italiana'],
    academia: ['Fit Zone', 'Iron Gym', 'Power Fitness', 'Academia Vida'],
    'pet shop': ['Mundo Pet', 'Pet Love', 'Amigo Fiel', 'Vida Pet'],
    farmácia: ['Farmácia Saúde', 'Drogaria Bem Estar', 'Farma Vida', 'Vita Farma'],
    advocacia: ['Silva Advogados', 'Costa & Associados', 'Martins Legal', 'Escritório Central'],
    contabilidade: ['Contábil Prime', 'Exatas Contabilidade', 'Gestão Contábil', 'Números & Cia'],
    'clínica odontológica': ['Clínica Sorriso', 'Odonto Prime', 'Dental Care', 'Sorriso Perfeito'],
    'loja de roupas': ['Moda & Estilo', 'Boutique Charme', 'Look do Dia', 'Estilo Único'],
    mecânica: ['Auto Center', 'Mecânica Confiança', 'Oficina Brasil', 'Mecânica Total'],
    imobiliária: ['Imóveis Prime', 'Casa & Lar', 'Imobiliária Confiança', 'Viva Imóveis'],
  };

  const nomeBase = randomItem(nomes[nicho as keyof typeof nomes] || ['Empresa Local']);
  return {
    id: `mock_ig_${username}`,
    username,
    full_name: nomeBase,
    biography: `${nicho.charAt(0).toUpperCase() + nicho.slice(1)} de qualidade em sua região. Agende agora! 📲`,
    profile_picture_url: `https://picsum.photos/seed/${username}/320/320`,
    media_count: randomInt(50, 500),
    followers_count: randomInt(100, 10000),
    follows_count: randomInt(50, 500),
    website: `https://${username}.com.br`,
  };
}

function generateMedia(username: string, nicho: string, count: number): InstagramMedia[] {
  const legendas = LEGENDAS_POR_NICHO[nicho] || ['Conteúdo de qualidade! ✨'];
  const tipos: ('IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM')[] = ['IMAGE', 'IMAGE', 'IMAGE', 'VIDEO', 'CAROUSEL_ALBUM'];

  return Array.from({ length: count }, (_, i) => {
    const tipo = randomItem(tipos);
    const seed = `${username}_${i}`;
    return {
      id: `mock_media_${seed}`,
      media_type: tipo,
      media_url: `https://picsum.photos/seed/${seed}/1080/1080`,
      permalink: `https://www.instagram.com/p/${seed}/`,
      caption: randomItem(legendas) + ` #${nicho.replace(/\s+/g, '')} #local`,
      timestamp: new Date(Date.now() - randomInt(0, 30) * 86400000).toISOString(),
      children: tipo === 'CAROUSEL_ALBUM' ? Array.from({ length: 3 }, (_, j) => ({
        id: `mock_media_${seed}_${j}`,
        media_type: 'IMAGE' as const,
        media_url: `https://picsum.photos/seed/${seed}_${j}/1080/1080`,
        permalink: `https://www.instagram.com/p/${seed}_${j}/`,
      })) : undefined,
    };
  });
}

export async function mockBuscarPerfilInstagram(username: string, nicho: string): Promise<InstagramProfile> {
  return generateProfile(username, nicho);
}

export async function mockBuscarMidiasInstagram(username: string, nicho: string, limit = 20): Promise<InstagramMedia[]> {
  return generateMedia(username, nicho, limit);
}

export async function mockBuscarPerfilPorNome(nomeEmpresa: string, nicho: string): Promise<{ username: string; profile: InstagramProfile } | null> {
  const username = nomeEmpresa.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 30);
  if (Math.random() > 0.3) {
    return { username, profile: await mockBuscarPerfilInstagram(username, nicho) };
  }
  return null;
}