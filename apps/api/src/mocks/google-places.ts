import type { GooglePlaceResult, GoogleReview } from '@seeker-sites/shared';

const NICHOS_MAP: Record<string, string[]> = {
  estética: ['beauty_salon', 'spa'],
  barbearia: ['barber_shop', 'hair_care'],
  'salão de beleza': ['hair_care', 'beauty_salon'],
  restaurante: ['restaurant'],
  lanchonete: ['meal_takeaway', 'restaurant'],
  pizzaria: ['restaurant', 'meal_takeaway'],
  academia: ['gym'],
  'pet shop': ['pet_store', 'veterinary_care'],
  farmácia: ['pharmacy', 'drugstore'],
  advocacia: ['lawyer', 'attorney'],
  contabilidade: ['accounting', 'finance'],
  'clínica odontológica': ['dentist', 'doctor'],
  'loja de roupas': ['clothing_store'],
  mecânica: ['car_repair', 'auto_parts_store'],
  imobiliária: ['real_estate_agency'],
};

const CIDADES_POR_ESTADO: Record<string, string[]> = {
  SP: ['São Paulo', 'Campinas', 'Santos', 'São José dos Campos', 'Ribeirão Preto', 'Sorocaba', 'Osasco', 'Guarulhos'],
  RJ: ['Rio de Janeiro', 'Niterói', 'Duque de Caxias', 'São Gonçalo', 'Nova Iguaçu', 'Campos dos Goytacazes'],
  MG: ['Belo Horizonte', 'Uberlândia', 'Contagem', 'Juiz de Fora', 'Betim', 'Montes Claros'],
  RS: ['Porto Alegre', 'Caxias do Sul', 'Pelotas', 'Canoas', 'Santa Maria'],
  PR: ['Curitiba', 'Londrina', 'Maringá', 'Ponta Grossa', 'Cascavel'],
  SC: ['Florianópolis', 'Joinville', 'Blumenau', 'São José', 'Criciúma'],
  BA: ['Salvador', 'Feira de Santana', 'Vitória da Conquista', 'Camaçari', 'Itabuna'],
  CE: ['Fortaleza', 'Caucaia', 'Juazeiro do Norte', 'Maracanaú', 'Sobral'],
  PE: ['Recife', 'Jaboatão dos Guararapes', 'Olinda', 'Caruaru', 'Petrolina'],
  DF: ['Brasília'],
  GO: ['Goiânia', 'Aparecida de Goiânia', 'Anápolis', 'Rio Verde'],
  ES: ['Vitória', 'Vila Velha', 'Serra', 'Cariacica'],
  MA: ['São Luís', 'Imperatriz', 'Timon'],
  MT: ['Cuiabá', 'Várzea Grande', 'Rondonópolis'],
  MS: ['Campo Grande', 'Dourados', 'Três Lagoas'],
  PA: ['Belém', 'Ananindeua', 'Santarém'],
  PB: ['João Pessoa', 'Campina Grande', 'Santa Rita'],
  PE: ['Recife', 'Jaboatão dos Guararapes'],
  RN: ['Natal', 'Mossoró', 'Parnamirim'],
  AL: ['Maceió', 'Arapiraca', 'Rio Largo'],
  PI: ['Teresina', 'Parnaíba'],
  SE: ['Aracaju', 'Nossa Senhora do Socorro'],
  TO: ['Palmas', 'Araguaína'],
  RO: ['Porto Velho', 'Ji-Paraná'],
  AC: ['Rio Branco', 'Cruzeiro do Sul'],
  AM: ['Manaus', 'Parintins', 'Manacapuru'],
  RR: ['Boa Vista', 'Rorainópolis'],
  AP: ['Macapá', 'Santana'],
};

const NOMES_EMPRESAS: Record<string, string[]> = {
  estética: ['Ac Estética', 'Bela Vista Estética', 'Renovare Estética', 'Lumi Estética', 'Viva Estética', 'Pureza Estética', 'Harmonia Estética', 'Essence Estética'],
  barbearia: ['Barbearia do Zé', 'Corte & Barba', 'Barbearia Clássica', 'Barba & Navalha', 'Estilo Homem', 'Barbearia Vintage', 'Corte Certo', 'Barbearia São Jorge'],
  'salão de beleza': ['Salão Beleza Pura', 'Studio Hair', 'Salão Diva', 'Beleza & Arte', 'Salão Encanto', 'Cabelos & Cia', 'Salão Glamour', 'Visual Hair'],
  restaurante: ['Restaurante Sabor Caseiro', 'Cantina da Nona', 'Restaurante Temperos', 'Sabor & Arte', 'Restaurante Vale do Sol', 'Casa do Chef', 'Restaurante Primavera', 'Sabor Brasileiro'],
  lanchonete: ['Lanchonete do Bairro', 'Burger House', 'Lanche & Cia', 'Point do Lanche', 'Lanchonete Central', 'Sabor Burguer', 'Lanche Rápido', 'Burger Point'],
  pizzaria: ['Pizzaria Forno a Lenha', 'Pizza Bella', 'Pizzaria Napoli', 'Forno & Massa', 'Pizzaria Da Vinci', 'Pizza & Cia', 'Pizzaria Tradizione', 'Pizza Express'],
  academia: ['Academia Fit', 'Iron Gym', 'Academia Corpo & Mente', 'Power Fitness', 'Academia Vida Ativa', 'Strong Gym', 'Academia Equilíbrio', 'Fit Zone'],
  'pet shop': ['Pet Shop Amigo Fiel', 'Mundo Pet', 'Pet & Cia', 'Pet Shop AuAu', 'Amigos de Quatro Patas', 'Pet Love', 'Pet Shop Bicho Bom', 'Vida Pet'],
  farmácia: ['Farmácia Saúde', 'Drogaria Bem Estar', 'Farmácia Central', 'Farma Vida', 'Drogaria Popular', 'Farmácia Confiança', 'Vita Farma', 'Farmácia do Povo'],
  advocacia: ['Escritório Silva & Associados', 'Advocacia Costa', 'Martins Advogados', 'Souza & Oliveira', 'Escritório Jurídico Central', 'Almeida Advocacia', 'Rocha & Advogados', 'Ferreira Legal'],
  contabilidade: ['Contabilidade Exata', 'Contábil Prime', 'Escritório Contábil São José', 'Contabilidade & Gestão', 'Contábil Confiança', 'Números Contabilidade', 'Exatas Contábil', 'Gestão Contábil'],
  'clínica odontológica': ['Clínica Sorriso', 'Odonto Prime', 'Clínica Dental', 'Sorriso Perfeito', 'Odonto Care', 'Clínica Bucal', 'Dentes & Cia', 'Odonto Total'],
  'loja de roupas': ['Moda & Estilo', 'Loja Tendência', 'Boutique Charme', 'Estilo Único', 'Moda Atual', 'Loja Fashion', 'Look do Dia', 'Estilo Livre'],
  mecânica: ['Mecânica do Zé', 'Auto Center', 'Mecânica Confiança', 'Oficina Brasil', 'Mecânica Rápida', 'Auto Peças & Serviços', 'Mecânica Total', 'Oficina do Motor'],
  imobiliária: ['Imóveis Prime', 'Imobiliária Casa & Lar', 'Imóveis do Bairro', 'Imobiliária Confiança', 'Casa Certa Imóveis', 'Imóveis & Negócios', 'Imobiliária Lar Doce Lar', 'Viva Imóveis'],
};

const RUAS = [
  'Rua das Flores', 'Avenida Principal', 'Rua do Comércio', 'Rua Central', 'Avenida Brasil',
  'Rua São João', 'Rua da Paz', 'Avenida das Nações', 'Rua das Palmeiras', 'Rua do Sol',
  'Avenida Getúlio Vargas', 'Rua 7 de Setembro', 'Rua XV de Novembro', 'Avenida Paulista', 'Rua Augusta',
];

const BAIRROS_POR_CIDADE: Record<string, string[]> = {
  'São Paulo': ['Itaquera', 'Mooca', 'Tatuapé', 'Vila Prudente', 'Santana', 'Jardins', 'Pinheiros', 'Vila Madalena', 'Consolação', 'Bela Vista'],
  'Rio de Janeiro': ['Copacabana', 'Ipanema', 'Leblon', 'Barra da Tijuca', 'Botafogo', 'Flamengo', 'Centro', 'Tijuca', 'Méier', 'Madureira'],
  'Belo Horizonte': ['Savassi', 'Lourdes', 'Funcionários', 'Centro', 'Pampulha', 'Belvedere', 'Santo Antônio', 'Cidade Nova', 'Buritis', 'Cachoeirinha'],
  'Fortaleza': ['Aldeota', 'Meireles', 'Centro', 'Benfica', 'Papicu', 'Cocó', 'Dionísio Torres', 'Varjota', 'Parquelândia', 'Jacarecanga'],
  'Curitiba': ['Batel', 'Centro Cívico', 'Água Verde', 'Bom Retiro', 'Cabral', 'Jardim Botânico', 'Mercês', 'Portão', 'Santa Felicidade', 'Boqueirão'],
  'Porto Alegre': ['Moinhos de Vento', 'Centro Histórico', 'Bom Fim', 'Rio Branco', 'Auxiliadora', 'Petrópolis', 'Três Figueiras', 'Chácara das Pedras', 'Belém Novo', 'Ipanema'],
};

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generatePhone(ddd: string): string {
  return `+55${ddd}9${randomInt(10000000, 99999999)}`;
}

function generateWhatsApp(ddd: string): string {
  return `+55${ddd}9${randomInt(10000000, 99999999)}`;
}

function generateReviews(count: number, rating: number): GoogleReview[] {
  const nomes = ['Maria Silva', 'João Santos', 'Ana Oliveira', 'Pedro Costa', 'Lucia Ferreira', 'Carlos Almeida', 'Fernanda Lima', 'Roberto Souza', 'Juliana Pereira', 'Marcos Rodrigues'];
  const textos = [
    'Atendimento excelente, profissionais muito capacitados!',
    'Gostei muito do serviço, voltarei com certeza.',
    'Ótimo custo-benefício, recomendo a todos.',
    'Ambiente agradável e equipe atenciosa.',
    'Serviço de qualidade, superou minhas expectativas.',
    'Profissionais experientes e muito educados.',
    'Melhor lugar da região, sem dúvidas.',
    'Atendimento personalizado, me senti muito bem acolhido.',
    'Equipe competente e preços justos.',
    'Experiência incrível, indico de olhos fechados.',
  ];

  return Array.from({ length: count }, (_, i) => ({
    author_name: nomes[i % nomes.length],
    author_url: `https://www.google.com/maps/contrib/${100000000000000000000 + i}`,
    language: 'pt',
    original_language: 'pt',
    profile_photo_url: `https://lh3.googleusercontent.com/a/ACg8oc${randomInt(100000, 999999)}`,
    rating: Math.min(5, Math.max(1, rating + randomInt(-1, 1))),
    relative_time_description: `${randomInt(1, 30)} dias atrás`,
    text: textos[i % textos.length],
    time: Date.now() / 1000 - randomInt(86400, 2592000),
    translated: false,
  }));
}

function generateOpeningHours() {
  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  return days.map((day, i) => {
    const fechado = i === 6 && Math.random() > 0.5;
    return {
      diaSemana: i,
      abre: fechado ? undefined : '09:00',
      fecha: fechado ? undefined : '18:00',
      fechado,
    };
  });
}

export async function mockBuscarEmpresas(params: {
  nicho: string;
  estado: string;
  cidade?: string;
  avaliacaoMinima?: number;
  minAvaliacoes?: number;
  somenteSemSite?: boolean;
  somenteComInstagram?: boolean;
  somenteComWhatsApp?: boolean;
  pagina: number;
  porPagina: number;
}) {
  const { nicho, estado, cidade, avaliacaoMinima = 0, minAvaliacoes = 0, somenteSemSite = true, pagina = 1, porPagina = 20 } = params;

  const cidades = cidade ? [cidade] : (CIDADES_POR_ESTADO[estado] || ['São Paulo']);
  const tipos = NICHOS_MAP[nicho.toLowerCase()] || ['establishment'];
  const nomes = NOMES_EMPRESAS[nicho.toLowerCase()] || ['Empresa Local'];

  const todasEmpresas: GooglePlaceResult[] = [];

  for (const cid of cidades) {
    const bairros = BAIRROS_POR_CIDADE[cid] || ['Centro'];
    const qtdEmpresas = randomInt(15, 40);

    for (let i = 0; i < qtdEmpresas; i++) {
      const nomeBase = randomItem(nomes);
      const nome = `${nomeBase} ${cid.includes(' ') ? '- ' + cid.split(' ')[0] : ''} - ${randomItem(bairros)}`;
      const temSite = Math.random() > 0.7;
      const rating = Math.round((3.5 + Math.random() * 1.5) * 10) / 10;
      const numReviews = randomInt(5, 300);
      const temInstagram = Math.random() > 0.3;
      const temWhatsApp = Math.random() > 0.1;

      if (somenteSemSite && temSite) continue;
      if (rating < avaliacaoMinima) continue;
      if (numReviews < minAvaliacoes) continue;

      const ddd = estado === 'SP' ? '11' : estado === 'RJ' ? '21' : estado === 'MG' ? '31' : estado === 'RS' ? '51' : '11';
      const telefone = generatePhone(ddd);
      const whatsapp = temWhatsApp ? generateWhatsApp(ddd) : telefone;

      todasEmpresas.push({
        place_id: `mock_${nicho}_${estado}_${cid}_${i}`,
        name: nome,
        formatted_address: `${randomItem(RUAS)}, ${randomInt(1, 999)} - ${randomItem(bairros)}, ${cid} - ${estado}, Brasil`,
        geometry: {
          location: { lat: -23.5505 + (Math.random() - 0.5) * 0.5, lng: -46.6333 + (Math.random() - 0.5) * 0.5 },
        },
        formatted_phone_number: telefone.replace('+55', '').replace('9', ' 9 '),
        international_phone_number: telefone,
        website: temSite ? `https://${nome.toLowerCase().replace(/[^a-z0-9]/g, '')}.com.br` : undefined,
        rating,
        user_ratings_total: numReviews,
        reviews: generateReviews(Math.min(numReviews, 10), rating),
        opening_hours: {
          open_now: Math.random() > 0.3,
          periods: generateOpeningHours().filter(h => !h.fechado).map(h => ({
            open: { day: h.diaSemana, time: h.abre?.replace(':', '') || '0900' },
            close: { day: h.diaSemana, time: h.fecha?.replace(':', '') || '1800' },
          })),
          weekday_text: generateOpeningHours().map(h => `${h.diaSemana === 6 ? 'Domingo' : h.diaSemana === 0 ? 'Segunda' : ''}: ${h.fechado ? 'Fechado' : `${h.abre} - ${h.fecha}`}`),
        },
        photos: temInstagram ? Array.from({ length: randomInt(3, 12) }, (_, j) => ({
          photo_reference: `mock_photo_${nicho}_${i}_${j}`,
          width: 1080,
          height: 1080,
        })) : [],
        types: tipos,
        business_status: 'OPERATIONAL',
      });
    }
  }

  todasEmpresas.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const total = todasEmpresas.length;
  const inicio = (pagina - 1) * porPagina;
  const fim = inicio + porPagina;
  const data = todasEmpresas.slice(inicio, fim);

  return {
    data,
    meta: {
      total,
      pagina,
      porPagina,
      totalPaginas: Math.ceil(total / porPagina),
      temProxima: fim < total,
      temAnterior: pagina > 1,
    },
  };
}

export async function mockBuscarDetalhesEmpresa(placeId: string): Promise<GooglePlaceResult | null> {
  const [, nicho, estado, cidade, idx] = placeId.split('_');
  const cidadeReal = CIDADES_POR_ESTADO[estado]?.[0] || 'São Paulo';
  const nomes = NOMES_EMPRESAS[nicho] || ['Empresa Local'];
  const bairros = BAIRROS_POR_CIDADE[cidadeReal] || ['Centro'];
  const nomeBase = randomItem(nomes);
  const nome = `${nomeBase} - ${randomItem(bairros)}`;
  const temSite = Math.random() > 0.7;
  const rating = Math.round((3.5 + Math.random() * 1.5) * 10) / 10;
  const numReviews = randomInt(20, 200);
  const temInstagram = Math.random() > 0.3;

  return {
    place_id,
    name: nome,
    formatted_address: `${randomItem(RUAS)}, ${randomInt(1, 999)} - ${randomItem(bairros)}, ${cidadeReal} - ${estado}, Brasil`,
    geometry: { location: { lat: -23.5505, lng: -46.6333 } },
    formatted_phone_number: '(11) 99999-9999',
    international_phone_number: '+5511999999999',
    website: temSite ? `https://${nome.toLowerCase().replace(/[^a-z0-9]/g, '')}.com.br` : undefined,
    rating,
    user_ratings_total: numReviews,
    reviews: generateReviews(Math.min(numReviews, 15), rating),
    opening_hours: {
      open_now: true,
      periods: generateOpeningHours().filter(h => !h.fechado).map(h => ({
        open: { day: h.diaSemana, time: h.abre?.replace(':', '') || '0900' },
        close: { day: h.diaSemana, time: h.fecha?.replace(':', '') || '1800' },
      })),
      weekday_text: generateOpeningHours().map(h => `${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][h.diaSemana]}: ${h.fechado ? 'Fechado' : `${h.abre} - ${h.fecha}`}`),
    },
    photos: temInstagram ? Array.from({ length: randomInt(5, 15) }, (_, j) => ({
      photo_reference: `mock_photo_${nicho}_${idx}_${j}`,
      width: 1080,
      height: 1080,
    })) : [],
    types: NICHOS_MAP[nicho] || ['establishment'],
    business_status: 'OPERATIONAL',
  };
}

export function getMockPhotoUrl(photoReference: string, maxWidth = 800): string {
  return `https://picsum.photos/seed/${photoReference}/${maxWidth}/${maxWidth}`;
}