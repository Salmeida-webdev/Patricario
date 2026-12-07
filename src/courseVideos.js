const videosByCourse = {
  'course-service': {
    id: 'bYK3NqvW6oo',
    title: 'Escuta ativa no atendimento',
    source: 'Sebrae Aqui SEDE',
  },
  'course-privacy': {
    id: '-T_DCqVmous',
    title: 'Guardar dados com proteção',
    source: 'Autoridade Nacional de Proteção de Dados',
  },
  'course-operations': {
    id: 'wK-CX8bm5PY',
    title: 'Verificações antes de iniciar uma atividade',
    source: 'Marcelo Boana · conteúdo educativo',
  },
  'course-leadership': {
    id: 'tIgn0Er7BhI',
    title: 'Como conduzir uma conversa de feedback',
    source: 'Sebrae Talks · Vanessa Menêses',
  },
  'course-onboarding': {
    id: 'MGqcNOaO9bM',
    title: 'Integração de novos colaboradores',
    source: 'RH Academy',
  },
  'course-sales': {
    id: 'lZK0nDV-ayA',
    title: 'Como criar conexão e abrir uma conversa de venda',
    source: 'Sebrae Paraná',
  },
};

const videoByLesson = {
  'lesson-service-01': {
    id: 'bYK3NqvW6oo',
    title: 'Escuta ativa no atendimento',
    source: 'Sebrae Aqui SEDE',
  },
  'lesson-service-02': {
    id: 'lZK0nDV-ayA',
    title: 'Como criar conexão e abrir uma conversa de venda',
    source: 'Sebrae Paraná',
  },
  'lesson-service-03': {
    id: 'xgYxtDrjWtU',
    title: '7 passos para gerar conexão e fidelizar o cliente',
    source: 'Sebrae Talks',
  },
  'lesson-privacy-01': {
    id: '7Seon_WmK9k',
    title: 'Compartilhamentos de dados pessoais',
    source: 'Epagri · minuto da proteção de dados',
  },
  'lesson-privacy-02': {
    id: 'KoimlJYKiHE',
    title: 'Não clique em links desconhecidos',
    source: 'Cidadão na Rede · NIC.br',
  },
  'lesson-privacy-03': {
    id: '-T_DCqVmous',
    title: 'Guardar dados',
    source: 'Autoridade Nacional de Proteção de Dados',
  },
  'lesson-operations-01': {
    id: 'wK-CX8bm5PY',
    title: 'Verificações antes de iniciar uma atividade',
    source: 'Marcelo Boana · conteúdo educativo',
  },
  'lesson-operations-02': {
    id: 'TwznLO58U2Q',
    title: 'Ato inseguro no trabalho: o que leva alguém a ignorar a segurança?',
    source: 'JT Segurança do Trabalho e Treinamentos',
  },
  'lesson-operations-03': {
    id: 'f-C_8PNkyr4',
    title: 'Formulário de Investigação de Acidentes Para Você Usar em Sua Empresa',
    source: 'EDL Segurança do Trabalho',
  },
  'lesson-leadership-01': {
    id: 'Oxnmuv6IGIs',
    title: 'Como dar feedback efetivo?',
    source: 'Murilo Manzano',
  },
  'lesson-leadership-02': {
    id: 'tIgn0Er7BhI',
    title: 'Como conduzir uma conversa de feedback',
    source: 'Sebrae Talks · Vanessa Menêses',
  },
  'lesson-leadership-03': {
    id: '7ONaieLUMR4',
    title: 'Delegar tarefas com eficiência e acompanhar acordos',
    source: 'Sebrae Paraná',
  },
  'lesson-onboarding-01': {
    id: 'MGqcNOaO9bM',
    title: 'Integração de novos colaboradores',
    source: 'RH Academy',
  },
  'lesson-onboarding-02': {
    id: 't1N9wliTj1s',
    title: 'Dicas práticas para integrar novos colaboradores',
    source: 'Conteúdo educativo de RH',
  },
  'lesson-sales-01': {
    id: 'Rybs4b7Ahog',
    title: 'Como vender mais entendendo seu cliente',
    source: 'Sebrae Talks · Carolina Ribeiro',
  },
  'lesson-sales-02': {
    id: 'lZK0nDV-ayA',
    title: 'Como criar conexão e abrir uma conversa de venda',
    source: 'Sebrae Paraná',
  },
  'lesson-sales-03': {
    id: 'lkJ9fOKhH6o',
    title: 'O passo a passo da reunião comercial que converte',
    source: 'Conteúdo educativo de vendas',
  },
};

function readYouTubeId(value = '') {
  const input = String(value).trim();
  if (/^[\w-]{11}$/.test(input)) return input;
  try {
    const url = new URL(input);
    if (url.hostname === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
    if (url.hostname.endsWith('youtube.com')) {
      return url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts)\/([\w-]{11})/)?.[1] || '';
    }
  } catch {
    return '';
  }
  return '';
}

export function getLessonVideo(lesson, course) {
  const lessonVideo = videoByLesson[lesson?.id];
  if (lessonVideo) return lessonVideo;

  const storedId = readYouTubeId(lesson?.youtube_url || lesson?.video_asset);
  if (storedId) {
    return {
      id: storedId,
      title: lesson?.title || 'Vídeo da aula',
      source: 'Vídeo adicionado ao curso',
    };
  }

  return videosByCourse[course?.image_key] || videosByCourse['course-onboarding'];
}
