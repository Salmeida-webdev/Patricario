import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, Award, Bell, BookOpen,
  BriefcaseBusiness, CalendarClock, Check, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, ClipboardCheck, Clock3, Download, FileText, Filter, Flag,
  GraduationCap, LayoutDashboard, LogOut, Menu, Play, Plus, Search,
  ShieldCheck, Sparkles, Target, Users, X, AlertTriangle, RefreshCw, Building2,
  CircleUserRound, BookMarked, ChartNoAxesCombined, Settings2, Eye, ExternalLink,
} from 'lucide-react';
import { api, encodeQuery, getToken, setToken } from './api.js';
import { getLessonVideo } from './courseVideos.js';
import IconArtwork from './IconArtwork.jsx';
import { AlertsDrawer, AlertsPage, CatalogPage, CompanyPage, ReportsPage, TeamPage, TracksPage } from './AdminPages.jsx';

const ROLE_NAME = { employee: 'Colaborador', manager: 'Gestor', admin: 'Administrador' };
const STATUS = {
  completed: ['Concluída', 'success'], in_progress: ['Em andamento', 'warm'],
  not_started: ['Não iniciada', 'neutral'], due_soon: ['Vence em breve', 'warning'], overdue: ['Em atraso', 'danger'],
};
const IMAGE = {
  'course-service': '/assets/course-service.webp', 'course-privacy': '/assets/course-privacy.webp',
  'course-operations': '/assets/course-operations.webp', 'course-leadership': '/assets/course-leadership.webp',
  'course-onboarding': '/assets/course-onboarding.webp', 'course-sales': '/assets/course-sales.webp',
};
const ROLE_ICON = { employee: CircleUserRound, manager: Users, admin: ShieldCheck };
const NAV = {
  employee: [
    { id: 'home', label: 'Meu espaço', icon: LayoutDashboard },
    { id: 'learning', label: 'Minhas trilhas', icon: BookOpen },
    { id: 'certificates', label: 'Certificados', icon: Award },
    { id: 'alerts', label: 'Avisos', icon: Bell },
  ],
  manager: [
    { id: 'home', label: 'Visão da equipe', icon: LayoutDashboard },
    { id: 'team', label: 'Equipe', icon: Users },
    { id: 'reports', label: 'Relatórios', icon: ChartNoAxesCombined },
    { id: 'alerts', label: 'Avisos', icon: Bell },
  ],
  admin: [
    { id: 'home', label: 'Visão geral', icon: LayoutDashboard },
    { id: 'tracks', label: 'Trilhas e atribuições', icon: BookMarked },
    { id: 'catalog', label: 'Cursos', icon: GraduationCap },
    { id: 'company', label: 'Equipes e pessoas', icon: Building2 },
    { id: 'reports', label: 'Relatórios', icon: ChartNoAxesCombined },
    { id: 'alerts', label: 'Avisos', icon: Bell },
  ],
};

function cx(...values) { return values.filter(Boolean).join(' '); }
function shortName(name = '') { return name.split(' ')[0]; }
function initials(name = '') { return name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }
function dateLabel(value) {
  if (!value) return 'Sem prazo';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(`${String(value).slice(0, 10)}T12:00:00`)).replace('.', '');
}
function relativeDue(row) {
  if (row.status === 'overdue') return 'Prazo ultrapassado';
  if (row.status === 'completed') return 'Concluída';
  if (row.days_left === 0) return 'Vence hoje';
  if (row.days_left === 1) return 'Vence amanhã';
  if (row.days_left > 1) return `Vence em ${row.days_left} dias`;
  return `Vencia em ${Math.abs(row.days_left)} dias`;
}
function toastFor(setToast, message, tone = 'success') {
  setToast({ message, tone });
  window.setTimeout(() => setToast(null), 3600);
}

function Avatar({ name, color = '#b17b8d', size = 'md' }) {
  return <span className={cx('avatar', `avatar-${size}`)} style={{ '--avatar-color': color }}>{initials(name)}</span>;
}

function ProgressBar({ value = 0, tone = 'plum' }) {
  return <div className={cx('progress-track', `progress-${tone}`)}><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

function StatusPill({ status }) {
  const [label, tone] = STATUS[status] || ['Ativo', 'neutral'];
  return <span className={cx('status-pill', `status-${tone}`)}><i />{label}</span>;
}

function StatCard({ label, value, note, icon: Icon, tone = 'lilac', trend }) {
  return <article className={cx('stat-card', `stat-${tone}`)}>
    <div className="stat-head"><span>{label}</span><span className="stat-icon"><IconArtwork icon={Icon} size={42} /></span></div>
    <div className="stat-value">{value}</div>
    <div className="stat-note">{trend && <span className="trend"><Eye size={13} />{trend}</span>}{note}</div>
  </article>;
}

function EmptyState({ icon: Icon = BookOpen, title, body, action }) {
  return <div className="empty-state"><span className="empty-icon"><IconArtwork icon={Icon} size={48} /></span><strong>{title}</strong><p>{body}</p>{action}</div>;
}

function ErrorState({ message, retry }) {
  return <div className="error-state"><AlertTriangle size={21} /><div><strong>Algo não carregou</strong><p>{message}</p></div><button className="button button-soft" onClick={retry}><RefreshCw size={15} />Tentar de novo</button></div>;
}

function Modal({ title, subtitle, onClose, children, wide = false }) {
  useEffect(() => {
    const listener = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', listener);
    document.body.classList.add('modal-open');
    return () => { window.removeEventListener('keydown', listener); document.body.classList.remove('modal-open'); };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={cx('modal-panel', wide && 'modal-wide')} role="dialog" aria-modal="true" aria-label={title}>
      <header className="modal-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" aria-label="Fechar" onClick={onClose}><X size={18} /></button></header>
      {children}
    </section>
  </div>;
}

function Landing({ onExplore }) {
  const [activeCourseIndex, setActiveCourseIndex] = useState(0);
  const [activeJourneyIndex, setActiveJourneyIndex] = useState(0);
  const [activeRole, setActiveRole] = useState('employee');
  const [activeManagerView, setActiveManagerView] = useState('team');
  const featuredCourses = [
    { title: 'Atendimento que cria confiança', category: 'Experiência do cliente', image: IMAGE['course-service'], time: '18 min', format: 'Vídeo · prática · avaliação', description: 'Reconheça a necessidade, conduza a conversa com atenção e transforme o atendimento em uma solução bem encaminhada.' },
    { title: 'Privacidade na rotina', category: 'Segurança da informação', image: IMAGE['course-privacy'], time: '24 min', format: 'Leitura · vídeo · avaliação', description: 'Aprenda a proteger informações nas decisões pequenas que fazem parte de todo dia de trabalho.' },
    { title: 'Operação sem ruído', category: 'Excelência operacional', image: IMAGE['course-operations'], time: '32 min', format: 'Vídeo · material · avaliação', description: 'Organize passagens de turno, conferências e registros para que cada etapa chegue clara à próxima pessoa.' },
    { title: 'Liderança que desenvolve', category: 'Gestão de pessoas', image: IMAGE['course-leadership'], time: '26 min', format: 'Leitura · caso prático', description: 'Estruture conversas de acompanhamento que apontam caminhos, combinam expectativas e valorizam avanços.' },
    { title: 'Começar com confiança', category: 'Integração de equipes', image: IMAGE['course-onboarding'], time: '15 min', format: 'Vídeo · primeiros passos', description: 'Ajude cada nova pessoa a entender a cultura, as ferramentas e o que precisa acontecer na primeira semana.' },
    { title: 'Conversas que avançam', category: 'Vendas consultivas', image: IMAGE['course-sales'], time: '21 min', format: 'Leitura · simulação · avaliação', description: 'Conecte perguntas, necessidades e propostas em conversas comerciais com próximos passos definidos.' },
  ];
  const selectedCourse = featuredCourses[activeCourseIndex];
  const journeySteps = [
    { label: 'Atribuição', title: 'O conteúdo certo para a necessidade certa.', body: 'Atribua por função, equipe ou pessoa; defina obrigatoriedade e prazo. A trilha começa conectada ao trabalho que precisa acontecer.', icon: Target, chips: ['Público definido', 'Prazo combinado', 'Regra registrada'] },
    { label: 'Aprendizagem', title: 'Uma jornada organizada em etapas curtas.', body: 'Agrupe aulas em módulos e combine vídeo, texto e materiais para que o conhecimento possa ser retomado quando a rotina pedir.', icon: BookOpen, chips: ['Módulos', 'Aulas', 'Materiais'] },
    { label: 'Avaliação', title: 'O resultado mostra onde continuar.', body: 'Registre tentativas e nota. Abaixo do mínimo, a revisão destaca os assuntos que precisam de mais atenção antes de uma nova tentativa.', icon: ClipboardCheck, chips: ['80% para aprovar', 'Até 3 tentativas', 'Orientação de revisão'] },
    { label: 'Reconhecimento', title: 'A conclusão só chega depois dos requisitos.', body: 'Aulas e avaliações obrigatórias precisam estar concluídas e aprovadas. Então, o certificado fica disponível no espaço da pessoa.', icon: Award, chips: ['Conclusão validada', 'Progresso registrado', 'Certificado liberado'] },
  ];
  const selectedJourney = journeySteps[activeJourneyIndex];
  const roleStories = [
    { id: 'employee', label: 'Colaborador', icon: CircleUserRound, eyebrow: 'APRENDER E APLICAR', title: 'Minha jornada, meu próximo passo.', body: 'Continue da última aula, confira os prazos e veja o que falta para concluir cada trilha.', signal: 'Retomar conteúdo', detail: 'Aulas · prazos · certificados', sampleTitle: 'Atendimento que cria confiança', sampleCaption: 'Etapa 4 de 6 · prática guiada', sampleMeta: 'Continue de onde parou' },
    { id: 'manager', label: 'Gestor', icon: Users, eyebrow: 'ACOMPANHAR O TIME', title: 'A equipe em foco, sem perder ninguém.', body: 'Encontre vencimentos próximos, avaliações pendentes e pessoas que precisam de orientação.', signal: 'Agir no momento certo', detail: 'Equipe · pendências · resultados', sampleTitle: 'Pontos para acompanhar', sampleCaption: 'Prazos próximos · avaliações pendentes', sampleMeta: 'Abrir visão da equipe' },
    { id: 'admin', label: 'Administrador', icon: ShieldCheck, eyebrow: 'ESTRUTURAR APRENDIZAGEM', title: 'Organize o que cada função precisa aprender.', body: 'Monte cursos e trilhas, defina públicos e acompanhe a operação de aprendizagem da empresa.', signal: 'Da regra à atribuição', detail: 'Cursos · equipes · percursos', sampleTitle: 'Trilha de integração', sampleCaption: 'Público · prazo · obrigatoriedade', sampleMeta: 'Revisar regras da trilha' },
  ];
  const selectedRoleStory = roleStories.find((role) => role.id === activeRole) || roleStories[0];
  const managerView = {
    team: { tab: 'Equipe', label: 'RITMO DA EQUIPE', score: 72, note: 'progresso médio', rows: [['Em andamento', '08'], ['Vence em breve', '03'], ['Concluídas', '12']] },
    deadlines: { tab: 'Prazos', label: 'JANELA DE PRAZOS', score: 84, note: 'em dia', rows: [['Até 7 dias', '03'], ['Esta semana', '05'], ['Sem prazo', '02']] },
    results: { tab: 'Resultados', label: 'APROVEITAMENTO', score: 88, note: 'nota média', rows: [['Aprovadas', '11'], ['Em revisão', '02'], ['Tentativas restantes', '06']] },
  }[activeManagerView];

  return <div className="landing-page pr-rebuild">
    <header className="pr-nav">
      <a className="pr-logo" href="#inicio" aria-label="Praticário, início"><img src="/assets/praticario-logo.png" alt="Praticário" /><span>APRENDIZAGEM CORPORATIVA</span></a>
      <nav aria-label="Navegação da apresentação"><a href="#metodo">Método</a><a href="#acompanhamento">Gestão</a><a href="#percursos">Biblioteca</a><a href="#perfis">Perfis</a></nav>
      <button className="pr-button pr-button-dark pr-nav-cta" onClick={() => onExplore(activeRole)}>Acessar a plataforma <ArrowDownRight size={16}/></button>
    </header>

    <main id="inicio">
      <section className="pr-hero">
        <div className="pr-hero-copy">
          <span className="pr-kicker"><i/> FORMAÇÃO FEITA PARA A ROTINA REAL</span>
          <h1><span>O aprendizado</span><span>não fica na aula.</span><em>Chega ao trabalho.</em></h1>
          <p>O Praticário liga o que a empresa precisa ensinar ao que cada pessoa precisa fazer — com trilhas, prazos e evolução no mesmo percurso.</p>
          <div className="pr-hero-actions"><button className="pr-button pr-button-dark" onClick={() => onExplore(activeRole)}>Explorar a plataforma <ArrowDownRight size={17}/></button><a href="#metodo">Entenda o método <span>↓</span></a></div>
          <div className="pr-proof"><span><b>01</b> Conteúdo com contexto</span><span><b>02</b> Prática acompanhada</span><span><b>03</b> Evolução registrada</span></div>
        </div>
        <div className="pr-hero-stage" aria-label="Uma trilha de aprendizagem do Praticário em andamento">
          <div className="pr-stage-photo"><img src="/assets/hero-team.webp" alt="Equipe compartilhando conhecimento durante uma atividade de trabalho"/><span className="pr-stage-photo-label"><Sparkles size={14}/> APRENDER EM MOVIMENTO</span><span className="pr-stage-photo-counter">01 <i>/</i> 04</span></div>
          <span className="pr-stage-side-note">APRENDER <i>·</i> APLICAR <i>·</i> EVOLUIR</span>
          <article className="pr-stage-progress" aria-label="Progresso da trilha Atendimento que cria confiança">
            <div className="pr-stage-card-top"><span>TRILHA DE APRENDIZAGEM <i>·</i> EM CURSO</span><span className="pr-stage-card-dot"/></div>
            <div className="pr-stage-course"><span className="pr-stage-course-mark"><BookOpen size={19}/></span><span><small>EXPERIÊNCIA DO CLIENTE</small><b>Atendimento que cria confiança</b></span></div>
            <div className="pr-stage-progress-meta"><span>Progresso da trilha</span><b>68%</b></div>
            <div className="pr-stage-progress-bar"><i/></div>
            <div className="pr-stage-progress-foot"><span>Etapa 4 de 6</span><strong>Próxima: simular uma conversa <ArrowDownRight size={13}/></strong></div>
          </article>
        </div>
      </section>

      <section className="pr-bridge" aria-label="O que conecta o Praticário"><div className="pr-bridge-intro"><span>UMA PLATAFORMA, UMA JORNADA</span><p>Do que precisa ser aprendido ao que foi aplicado.</p></div><div className="pr-bridge-step"><span>01</span><b>Direcionar</b><small>para a pessoa certa</small></div><i className="pr-bridge-line"/><div className="pr-bridge-step"><span>02</span><b>Desenvolver</b><small>no ritmo do trabalho</small></div><i className="pr-bridge-line"/><div className="pr-bridge-step"><span>03</span><b>Reconhecer</b><small>com evidência real</small></div></section>

      <section className="pr-method" id="metodo">
        <div className="pr-section-intro"><span className="pr-kicker"><i/> O MÉTODO</span><h2>Aprendizagem que tem <em>começo, percurso e resultado.</em></h2><p>Cada etapa tem uma função clara. Selecione uma para ver como o Praticário organiza o desenvolvimento.</p></div>
        <div className="pr-method-panel">
          <div className="pr-step-list" role="tablist" aria-label="Etapas da jornada de aprendizagem">{journeySteps.map((step,index)=>{const Icon=step.icon;return <button key={step.label} role="tab" aria-selected={activeJourneyIndex===index} className={activeJourneyIndex===index?'is-active':''} onClick={()=>setActiveJourneyIndex(index)}><span className="pr-step-number">0{index+1}</span><span className="pr-step-name"><small>{step.label}</small><b>{index===0?'Definir a necessidade':index===1?'Organizar a jornada':index===2?'Comprovar o avanço':'Reconhecer a conquista'}</b></span><span className="pr-step-icon"><Icon size={18}/></span></button>;})}</div>
          <article className="pr-method-detail" role="tabpanel" aria-live="polite"><div className="pr-method-detail-head"><span>ETAPA 0{activeJourneyIndex+1} <i>/</i> 04</span><selectedJourney.icon size={21}/></div><h3>{selectedJourney.title}</h3><p>{selectedJourney.body}</p><div className="pr-method-detail-footer"><span>O QUE FICA DEFINIDO</span><div>{selectedJourney.chips.map((chip)=><span key={chip}><Check size={13}/>{chip}</span>)}</div></div><div className="pr-method-progress"><span style={{width:`${(activeJourneyIndex+1)*25}%`}}/></div></article>
        </div>
      </section>

      <section className="pr-management" id="acompanhamento">
        <div className="pr-management-inner">
          <div className="pr-management-copy"><span className="pr-kicker pr-kicker-light"><i/> VISÃO DE QUEM LIDERA</span><h2>A equipe avança.<br/><em>Você vê onde agir.</em></h2><p>O gestor acompanha o desenvolvimento da equipe com indicadores que apontam onde intervir, reconhecer e organizar os próximos passos.</p><div className="pr-management-points"><span><CalendarClock size={17}/><b>Prazos sob controle</b></span><span><Users size={17}/><b>Equipe em perspectiva</b></span><span><ChartNoAxesCombined size={17}/><b>Resultados acionáveis</b></span></div><button className="pr-button pr-button-cream" onClick={()=>onExplore('manager')}>Ver visão do gestor <ArrowDownRight size={16}/></button></div>
          <div className="pr-manager-ui" aria-label="Painel de acompanhamento da equipe"><div className="pr-manager-top"><div><small>NORTEA <i>·</i> DESENVOLVIMENTO</small><h3>Visão da equipe</h3></div><span>Período atual <ChevronDown size={13}/></span></div><div className="pr-manager-tabs" role="tablist" aria-label="Visões do painel do gestor">{Object.entries({team:'Equipe',deadlines:'Prazos',results:'Resultados'}).map(([id,label])=><button key={id} role="tab" aria-selected={activeManagerView===id} className={activeManagerView===id?'is-active':''} onClick={()=>setActiveManagerView(id)}>{label}</button>)}</div><div className="pr-manager-metrics"><div className="pr-manager-score"><span className="pr-manager-ring" style={{'--score':`${managerView.score}%`}}><b>{managerView.score}<small>%</small></b></span><span><small>{managerView.label}</small><strong>{managerView.note}</strong><i>+8% neste período</i></span></div><div className="pr-manager-bars"><small>INDICADORES DO PERÍODO</small>{managerView.rows.map((row,index)=><span key={row[0]}><i className={`bar-${index+1}`}/><b>{row[0]}</b><strong>{row[1]}</strong></span>)}</div></div><div className="pr-manager-attention"><div><span><AlertTriangle size={14}/> PRECISA DE ATENÇÃO</span><b>2 pessoas</b></div><article><i>AL</i><span><b>André Lima</b><small>Privacidade na rotina · vence amanhã</small></span><em>Ver pessoa <ArrowDownRight size={13}/></em></article><article><i>BR</i><span><b>Bruna Reis</b><small>Avaliação pendente · atendimento</small></span><em>Ver pessoa <ArrowDownRight size={13}/></em></article></div></div>
        </div>
      </section>

      <section className="pr-library" id="percursos">
        <div className="pr-library-heading"><div><span className="pr-kicker"><i/> CONTEÚDO APLICÁVEL</span><h2>Menos conteúdo solto.<br/><em>Mais preparo para agir.</em></h2></div><p>Uma biblioteca organizada por situações reais, com aulas, práticas e avaliações em um único percurso.</p></div>
        <div className="pr-library-showcase"><div className="pr-library-visual"><img src={selectedCourse.image} alt={`Imagem de contexto: ${selectedCourse.category}`}/><div className="pr-library-image-overlay"><span>{selectedCourse.category}</span><h3>{selectedCourse.title}</h3><div><span><Clock3 size={14}/>{selectedCourse.time}</span><span><BookOpen size={14}/>{selectedCourse.format}</span></div></div><span className="pr-library-image-index">PRÁTICA <b>0{activeCourseIndex+1}</b> / 06</span></div><div className="pr-library-content"><div className="pr-library-content-head"><span>EM DESTAQUE</span><span>06 PERCURSOS</span></div><h3>{selectedCourse.title}</h3><p>{selectedCourse.description}</p><div className="pr-course-list" role="tablist" aria-label="Selecionar percurso">{featuredCourses.map((course,index)=><button key={course.title} role="tab" aria-selected={activeCourseIndex===index} className={activeCourseIndex===index?'is-active':''} onClick={()=>setActiveCourseIndex(index)}><span className="pr-course-number">0{index+1}</span><span><small>{course.category}</small><b>{course.title}</b></span><ChevronRight size={16}/></button>)}</div><button className="pr-button pr-button-dark" onClick={()=>onExplore(activeRole)}>Abrir biblioteca <ArrowDownRight size={16}/></button></div></div>
      </section>

      <section className="pr-profiles" id="perfis"><div className="pr-profiles-inner"><div className="pr-profile-intro"><span className="pr-kicker"><i/> UM AMBIENTE, TRÊS PERSPECTIVAS</span><h2>Uma jornada.<br/><em>O próximo passo de cada pessoa.</em></h2><p>O Praticário adapta a experiência à responsabilidade de cada perfil, mantendo todos conectados ao mesmo desenvolvimento.</p><div className="pr-profile-tabs" role="tablist" aria-label="Escolher perfil para explorar">{roleStories.map((role)=>{const Icon=role.icon;return <button key={role.id} role="tab" aria-selected={activeRole===role.id} className={activeRole===role.id?'is-active':''} onClick={()=>setActiveRole(role.id)}><Icon size={16}/>{role.label}</button>;})}</div></div><article className="pr-profile-showcase" role="tabpanel" aria-live="polite"><div className="pr-profile-window"><div className="pr-profile-window-top"><span>PRATICÁRIO <i>/</i> {selectedRoleStory.label.toUpperCase()}</span><span className="pr-profile-status"><i/> ONLINE</span></div><div className="pr-profile-window-body"><div className="pr-profile-welcome"><span>OLÁ, {activeRole==='employee'?'ANA':activeRole==='manager'?'CARLOS':'MARINA'}</span><b>{selectedRoleStory.title}</b><small>{selectedRoleStory.body}</small></div><div className="pr-profile-work"><div className="pr-profile-work-head"><span>{activeRole==='employee'?'MINHA PRÓXIMA AULA':activeRole==='manager'?'PRIORIDADE DA EQUIPE':'TRILHA EM EDIÇÃO'}</span><ArrowDownRight size={16}/></div><h4>{selectedRoleStory.sampleTitle}</h4><p>{selectedRoleStory.sampleCaption}</p><div className="pr-profile-work-progress"><i style={{width:activeRole==='employee'?'68%':activeRole==='manager'?'82%':'93%'}}/></div><span className="pr-profile-work-foot"><b>{selectedRoleStory.sampleMeta}</b><small>{activeRole==='employee'?'4 de 6 etapas':activeRole==='manager'?'2 pessoas para acompanhar':'3 equipes vinculadas'}</small></span></div><div className="pr-profile-quick"><span><small>{selectedRoleStory.detail.split(' · ')[0]}</small><b>{activeRole==='employee'?'02':activeRole==='manager'?'08':'12'}</b></span><span><small>{selectedRoleStory.detail.split(' · ')[1]}</small><b>{activeRole==='employee'?'04':activeRole==='manager'?'03':'06'}</b></span><span><small>{selectedRoleStory.detail.split(' · ')[2]}</small><b><ArrowDownRight size={15}/></b></span></div></div></div><div className="pr-profile-copy"><span>{selectedRoleStory.eyebrow}</span><h3>{selectedRoleStory.title}</h3><p>{selectedRoleStory.body}</p><button className="pr-button pr-button-cream" onClick={()=>onExplore(activeRole)}>Entrar como {selectedRoleStory.label.toLowerCase()} <ArrowDownRight size={16}/></button></div></article></div></section>

      <section className="pr-final"><div className="pr-final-mark"><span>P</span><i>PRATICÁRIO · FORMAÇÃO EM MOVIMENTO</i></div><div className="pr-final-copy"><span>PRONTO PARA EXPLORAR?</span><h2>Veja como o aprendizado<br/><em>acontece por dentro.</em></h2><p>Escolha um perfil e percorra uma experiência completa de aprendizagem corporativa.</p></div><button className="pr-button pr-button-dark" onClick={()=>onExplore(activeRole)}>Conhecer o Praticário <ArrowDownRight size={17}/></button><div className="pr-final-orbit"/></section>
    </main>
    <footer className="pr-footer"><a href="#inicio" className="pr-logo"><img src="/assets/praticario-logo.png" alt="Praticário"/></a><span>Ambiente de demonstração · Dados e pessoas fictícias</span><span>Desenvolvido por LMX Soluções Digitais / Segundo Almeida</span></footer>
  </div>;
}

function Login({ onLogin, onBack, initialRole = 'employee' }) {
  const [users, setUsers] = useState([]);
  const [company, setCompany] = useState('Nortea Serviços Integrados');
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [selectedUser, setSelectedUser] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const response = await api('/api/demo/users');
      setUsers(response.users || []); setCompany(response.company_name || company);
      const match = response.users?.find((user) => user.role === selectedRole);
      setSelectedUser((current) => response.users?.some((user) => user.id === current && user.role === selectedRole) ? current : match?.id || '');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [company, selectedRole]);

  useEffect(() => { loadUsers(); }, [loadUsers]);
  const choices = users.filter((user) => user.role === selectedRole);
  const selected = choices.find((user) => user.id === selectedUser);
  const signIn = async () => {
    if (!selectedUser) return;
    setBusy(true); setError('');
    try {
      const result = await api('/api/demo/login', { method: 'POST', body: JSON.stringify({ user_id: selectedUser }) });
      setToken(result.token); onLogin(result.user);
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return <main className="login-shell" aria-label="Acesso ao Praticário">
    <aside className="login-art" aria-label="Aprendizagem corporativa">
      <div className="login-art-top">
        <span className="login-art-label"><i /> FORMAÇÃO CORPORATIVA</span>
      </div>
      <div className="login-art-copy">
        <span className="eyebrow eyebrow-light">APRENDER TAMBÉM É TRABALHO</span>
        <h1>Conhecimento<br />que acompanha<br /><em>o ritmo real.</em></h1>
        <p>Formação que cabe na rotina de quem faz a empresa acontecer.</p>
      </div>
      <div className="login-photo-wrap">
        <img src="/assets/hero-team.webp" alt="Equipe colaborando em uma atividade de aprendizagem" />
        <div className="photo-caption"><span className="photo-caption-icon"><Sparkles size={15} /></span><span><strong>Aprender em movimento</strong><small>Gente real, conhecimento em prática</small></span></div>
      </div>
      <div className="login-art-footer"><span>FORMAR · ACOMPANHAR · RECONHECER</span><span>PRATICÁRIO</span></div>
    </aside>
    <section className="login-form-side" aria-labelledby="login-title">
      <header className="login-form-top">
        <a className="login-form-logo" href="#inicio" aria-label="Praticário, voltar ao início"><img src="/assets/praticario-logo.png" alt="Praticário" /></a>
        <button className="login-return" onClick={onBack}><ChevronLeft size={16} />Voltar à apresentação</button>
      </header>
      <div className="login-form-card">
        <div className="login-form-heading">
          <span className="eyebrow">PORTA DE ENTRADA</span>
          <h2 id="login-title">Seu próximo passo<br /><em>começa aqui.</em></h2>
          <p className="login-intro">Escolha o papel e a pessoa para percorrer a experiência correspondente.</p>
        </div>
        <div className="role-select" role="tablist" aria-label="Perfil de acesso">
          {Object.entries(ROLE_NAME).map(([role, label]) => { const Icon = ROLE_ICON[role]; return <button key={role} className={cx(selectedRole === role && 'selected')} role="tab" aria-selected={selectedRole === role} onClick={() => setSelectedRole(role)}><Icon size={16} /><span>{label}</span></button>; })}
        </div>
        <div className="login-user-field">
          <label className="field-label" htmlFor="demo-user">Pessoa para explorar</label>
          <div className="select-wrap"><select id="demo-user" value={selectedUser} onChange={(event) => setSelectedUser(event.target.value)} disabled={busy || !choices.length}><option value="">{busy ? 'Carregando perfis…' : 'Selecione uma pessoa'}</option>{choices.map((user) => <option key={user.id} value={user.id}>{user.full_name} · {user.job_title}</option>)}</select><ChevronDown size={16} /></div>
        </div>
        {selected && <div className="selected-profile"><Avatar name={selected.full_name} color={selected.avatar_color} /><div><strong>{selected.full_name}</strong><span>{selected.job_title}{selected.team_name ? ` · ${selected.team_name}` : ''}</span></div><CheckCircle2 size={18} /></div>}
        {error && <ErrorState message={error} retry={loadUsers} />}
        <button className="button button-primary button-full button-tall" onClick={signIn} disabled={busy || !selectedUser}>{busy ? <span className="spinner" /> : 'Entrar no meu espaço'}</button>
        <p className="login-tenant"><Building2 size={14} />{company}</p>
      </div>
      <footer className="login-foot"><span>Ambiente de demonstração · dados fictícios</span><strong>Desenvolvido por LMX Soluções Digitais / Segundo Almeida</strong></footer>
    </section>
  </main>;
}

function App() {
  const [user, setUser] = useState(null);
  const [entryScreen, setEntryScreen] = useState('landing');
  const [entryRole, setEntryRole] = useState('employee');
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [page, setPage] = useState('home');
  const [dashboard, setDashboard] = useState(null);
  const [dashboardBusy, setDashboardBusy] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [alertCount, setAlertCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [courseTarget, setCourseTarget] = useState(null);
  const [coursePreview, setCoursePreview] = useState(null);
  const [certificateTarget, setCertificateTarget] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!getToken()) { setProfileLoaded(true); return; }
    try { const result = await api('/api/me'); setUser(result.user); setPage('home'); }
    catch { setToken(''); setUser(null); }
    finally { setProfileLoaded(true); }
  }, []);

  useEffect(() => { loadProfile(); }, [loadProfile]);
  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setDashboardBusy(true); setDashboardError('');
    try { setDashboard(await api('/api/dashboard')); }
    catch (err) { setDashboardError(err.message); }
    finally { setDashboardBusy(false); }
  }, [user]);
  const loadAlerts = useCallback(async () => {
    if (!user) return;
    try { const result = await api('/api/alerts'); setAlerts(result.alerts || []); setAlertCount((result.alerts || []).filter((item) => !item.read_at).length); }
    catch { setAlerts([]); }
  }, [user]);
  useEffect(() => { loadDashboard(); loadAlerts(); }, [loadDashboard, loadAlerts]);

  const logout = async () => {
    try { await api('/api/demo/logout', { method: 'POST', body: '{}' }); } catch { /* demo sign-out remains local */ }
    setToken(''); setUser(null); setDashboard(null); setPage('home'); setAlertsOpen(false); setMobileNav(false); setEntryScreen('landing');
  };
  const openCourse = (assignment, course) => setCourseTarget({ assignment, course });
  const onCertificate = (certificate) => setCertificateTarget(certificate);

  if (!profileLoaded) return <div className="initial-loading"><span className="spinner spinner-dark" /><span>Preparando seu espaço…</span></div>;
  if (!user && entryScreen === 'login') return <Login initialRole={entryRole} onBack={() => setEntryScreen('landing')} onLogin={(profile) => { setUser(profile); setPage('home'); }} />;
  if (!user) return <Landing onExplore={(role = 'employee') => { setEntryRole(role); setEntryScreen('login'); }} />;

  const navItems = NAV[user.role] || NAV.employee;
  const currentLabel = navItems.find((item) => item.id === page)?.label || page;
  return <div className="app-shell">
    <aside className={cx('sidebar', mobileNav && 'sidebar-open')}>
      <div className="sidebar-brand"><a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('home'); }}><img src="/assets/praticario-logo-sidebar.png" alt="Praticário" /></a><button className="icon-button close-mobile" onClick={() => setMobileNav(false)} aria-label="Fechar navegação"><X size={19} /></button></div>
      <div className="workspace-chip" aria-label="Organização Nortea Serviços Integrados"><span className="workspace-mark">N</span><span className="workspace-copy"><small>ORGANIZAÇÃO</small><strong>Nortea</strong><span>Serviços Integrados</span></span></div>
      <div className="sidebar-section-label">ESPAÇO DE {user.role === 'employee' ? 'APRENDIZAGEM' : user.role === 'manager' ? 'GESTÃO' : 'ADMINISTRAÇÃO'}</div>
      <nav className="side-nav" aria-label="Navegação principal">
        {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={cx('nav-item', page === id && 'active')} onClick={() => { setPage(id); setMobileNav(false); if (id === 'alerts') setAlertsOpen(true); }}><span className="nav-icon"><IconArtwork icon={Icon} size={28} context={page === id ? 'light' : 'sidebar'} /></span><span className="nav-label">{label}</span>{id === 'alerts' && alertCount > 0 && <i className="nav-count">{alertCount}</i>}</button>)}
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-help"><span className="help-icon"><IconArtwork icon={CircleHelp} size={28} context="sidebar" /></span><div><strong>Precisa de ajuda?</strong><small>Consulte as orientações</small></div></div><div className="sidebar-profile"><Avatar name={user.full_name} color={user.avatar_color} /><div className="profile-meta"><strong>{user.full_name}</strong><span>{ROLE_NAME[user.role]}</span></div><button className="icon-button sidebar-logout" aria-label="Sair do Praticário" title="Sair do Praticário" onClick={logout}><IconArtwork icon={LogOut} size={27} context="sidebar" /></button></div></div>
    </aside>
    {mobileNav && <button className="mobile-scrim" aria-label="Fechar navegação" onClick={() => setMobileNav(false)} />}
    <div className="main-column">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button><span className="breadcrumb">Nortea <ChevronRight size={13} /> <strong>{currentLabel}</strong></span></div><div className="topbar-right"><span className="topbar-date">{new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'2-digit',month:'long'}).format(new Date()).toLocaleUpperCase('pt-BR')}</span><button className="topbar-bell" aria-label="Abrir avisos" onClick={() => setAlertsOpen(true)}><Bell size={18} />{alertCount > 0 && <i />}</button><button className="topbar-avatar" aria-label="Sair" onClick={logout}><Avatar name={user.full_name} color={user.avatar_color} size="sm" /></button></div></header>
      <main className="page-content">
        {dashboardError ? <ErrorState message={dashboardError} retry={loadDashboard} /> : dashboardBusy && !dashboard ? <PageLoading /> : (
          <>
            {page === 'home' && user.role === 'employee' && <EmployeeHome user={user} data={dashboard} openCourse={openCourse} changePage={setPage} />}
            {page === 'home' && user.role === 'manager' && <ManagerHome user={user} data={dashboard} changePage={setPage} />}
            {page === 'home' && user.role === 'admin' && <AdminHome user={user} data={dashboard} changePage={setPage} />}
            {page === 'learning' && <LearningPage user={user} openCourse={openCourse} />}
            {page === 'certificates' && <CertificatesPage user={user} openCertificate={onCertificate} />}
            {page === 'team' && <TeamPage user={user} changePage={setPage} />}
            {page === 'tracks' && user.role === 'admin' && <TracksPage changePage={setPage} onToast={(m) => toastFor(setToast, m)} />}
            {page === 'catalog' && user.role === 'admin' && <CatalogPage onToast={(m) => toastFor(setToast, m)} onPreview={setCoursePreview} />}
            {page === 'company' && user.role === 'admin' && <CompanyPage onToast={(m) => toastFor(setToast, m)} />}
            {page === 'reports' && <ReportsPage user={user} />}
            {page === 'alerts' && <AlertsPage alerts={alerts} refresh={loadAlerts} onToast={(m) => toastFor(setToast, m)} />}
          </>
        )}
        <footer className="app-footer"><span>Praticário <i>·</i> ambiente de demonstração com dados e registros fictícios</span><strong>Desenvolvido por LMX Soluções Digitais/Segundo Almeida</strong></footer>
      </main>
    </div>
    {alertsOpen && <AlertsDrawer alerts={alerts} onClose={() => setAlertsOpen(false)} refresh={loadAlerts} onToast={(m) => toastFor(setToast, m)} />}
    {courseTarget && <CourseModal target={courseTarget} onClose={() => setCourseTarget(null)} onRefresh={() => { loadDashboard(); loadAlerts(); }} onToast={(m) => toastFor(setToast, m)} />}
    {coursePreview && <CourseModal target={{ course: coursePreview }} preview onClose={() => setCoursePreview(null)} onRefresh={() => {}} onToast={(m) => toastFor(setToast, m)} />}
    {certificateTarget && <CertificateModal certificate={certificateTarget} onClose={() => setCertificateTarget(null)} />}
    {toast && <div className={cx('toast', `toast-${toast.tone}`)}><CheckCircle2 size={17} />{toast.message}<button onClick={() => setToast(null)} aria-label="Fechar"><X size={15} /></button></div>}
  </div>;
}

function PageLoading() { return <div className="page-loading"><span className="spinner spinner-dark" /><span>Atualizando os dados da sua área…</span></div>; }

function PageHeading({ eyebrow, title, subtitle, actions }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="heading-actions">{actions}</div>}</div>;
}

function EmployeeHome({ user, data, openCourse, changePage }) {
  const assignments = data?.assignments || [];
  const next = data?.next;
  const active = assignments.filter((item) => !item.completed).slice(0, 3);
  return <>
    <PageHeading eyebrow="SEU PERCURSO, NO SEU TEMPO" title={<>Bom dia, {shortName(user.full_name)}<span className="heading-spark">✳</span></>} subtitle="Um passo de cada vez já é movimento. Veja o que espera por você." actions={<button className="button button-soft" onClick={() => changePage('learning')}><BookOpen size={16} />Ver minhas trilhas</button>} />
    <section className="employee-hero">
      <div className="employee-hero-content"><span className="eyebrow eyebrow-light">CONTINUE DE ONDE PAROU</span><h2>{next?.title || 'Seu próximo aprendizado está aqui'}</h2><p>{next ? `${next.completed_lessons} de ${next.total_lessons} aulas vistas · ${relativeDue(next)}` : 'Explore as trilhas disponíveis para o seu perfil.'}</p><button className="button button-light" onClick={() => next ? openAssignment(next, openCourse) : changePage('learning')}><Play size={15} fill="currentColor" />{next ? 'Retomar trilha' : 'Explorar trilhas'}</button><div className="hero-progress-label"><span>PROGRESSO DA TRILHA</span><strong>{next?.progress ?? 0}%</strong></div><ProgressBar value={next?.progress || 0} tone="light" /></div>
      <div className="employee-hero-image"><img src={next ? IMAGE[next.courses?.[0]?.image_key] || '/assets/course-service.webp' : '/assets/hero-team.webp'} alt="Aprendizado no contexto do trabalho" /><span className="hero-sticker"><Sparkles size={14} />NA PRÁTICA</span></div>
    </section>
    <div className="stats-grid employee-stats"><StatCard label="Trilhas em andamento" value={data?.summary?.total - (data?.summary?.completed || 0) || 0} note="no seu percurso" icon={BookOpen} tone="lilac" /><StatCard label="Concluídas" value={data?.summary?.completed || 0} note="conhecimento aplicado" icon={CheckCircle2} tone="mint" /><StatCard label="Prazo próximo" value={data?.summary?.due_soon || 0} note="até os próximos 7 dias" icon={CalendarClock} tone="peach" /><StatCard label="Seu progresso médio" value={`${data?.summary?.average_progress || 0}%`} note="em todas as trilhas" icon={Activity} tone="butter" /></div>
    <section className="section-block"><div className="section-heading"><div><span className="eyebrow">CONTINUE APRENDENDO</span><h2>Suas trilhas</h2></div><button className="text-button" onClick={() => changePage('learning')}>Ver todas </button></div>
      {active.length ? <div className="track-cards">{active.map((assignment, index) => <TrackCard key={assignment.id} assignment={assignment} index={index} onCourse={openCourse} onOpen={() => openAssignment(assignment, openCourse)} />)}</div> : <EmptyState title="Nenhuma trilha pendente" body="Quando uma nova aprendizagem for atribuída, ela aparecerá por aqui." icon={Sparkles} />}
    </section>
    <section className="employee-lower"><div className="section-block notice-block"><div className="section-heading"><div><span className="eyebrow">PRAZOS NA SUA AGENDA</span><h2>Fique no ritmo</h2></div><CalendarClock size={19} /></div>{assignments.filter((item) => !item.completed).slice(0, 2).map((item) => <div className="deadline-row" key={item.id}><span className={cx('deadline-dot', item.status === 'overdue' && 'deadline-red')}><Clock3 size={15} /></span><div><strong>{item.title}</strong><small>{item.status === 'overdue' ? 'Precisa de atenção' : relativeDue(item)}</small></div><b>{dateLabel(item.due_at)}</b></div>)}{!assignments.some((item) => !item.completed) && <p className="muted-copy">Nenhum prazo pendente. Bom trabalho!</p>}</div>
      <div className="encouragement-card"><div className="encouragement-icon"><IconArtwork icon={Award} size={48} /></div><span className="eyebrow">CADA PASSO CONTA</span><h3>Aprender também é reconhecer o caminho.</h3><p>Conclua os requisitos de uma trilha para desbloquear seu certificado.</p><button className="text-button" onClick={() => changePage('certificates')}>Meus certificados </button><span className="encouragement-sun">✳</span></div></section>
  </>;
}

function openAssignment(assignment, openCourse) {
  const course = assignment.courses?.find((item) => item.next_lesson_id) || assignment.courses?.[0];
  if (course) openCourse(assignment, course);
}

function TrackCard({ assignment, index, onCourse, onOpen, compact = false }) {
  const first = assignment.courses?.[0];
  return <article className={cx('track-card', compact && 'track-card-compact')}>
    <button className="track-cover" onClick={onOpen} aria-label={`Abrir trilha ${assignment.title}`}><img src={IMAGE[first?.image_key] || '/assets/course-onboarding.webp'} alt="" /><span className={cx('cover-index', `cover-index-${index % 4}`)}>0{index + 1}</span><span className="cover-arrow"><Eye size={16} /></span></button>
    <div className="track-card-content"><div className="track-kicker"><span>{assignment.category}</span>{assignment.mandatory && <span className="mandatory-mark"><Flag size={12} fill="currentColor" />Obrigatório</span>}</div><h3>{assignment.title}</h3><p className="track-description">{assignment.description || 'Uma jornada de aprendizagem preparada para a sua rotina.'}</p><div className="track-meta"><span><BookOpen size={14} />{assignment.courses?.length || 0} cursos</span><span><Clock3 size={14} />{relativeDue(assignment)}</span></div><div className="track-progress-line"><ProgressBar value={assignment.progress} tone={assignment.status === 'overdue' ? 'coral' : 'plum'} /><span>{assignment.progress}%</span></div><div className="track-card-bottom"><StatusPill status={assignment.status} /><button className="button button-outline button-small" onClick={() => onOpen()}>{assignment.completed ? 'Revisar' : assignment.progress > 0 ? 'Continuar' : 'Começar'}</button></div></div>
  </article>;
}

function Ring({ value, label = 'conclusão' }) {
  return <div className="ring" style={{ '--ring-value': `${value}%` }}><div className="ring-center"><strong>{value}<small>%</small></strong><span>{label}</span></div></div>;
}

function ManagerHome({ user, data, changePage }) {
  const rows = data?.team_assignments || [];
  const atRisk = rows.filter((item) => ['overdue', 'due_soon'].includes(item.status)).slice(0, 4);
  const memberRows = data?.members || [];
  const memberProgress = memberRows.map((member) => {
    const records = rows.filter((item) => item.user_id === member.id);
    return { ...member, progress: records.length ? Math.round(records.reduce((sum, item) => sum + item.progress, 0) / records.length) : 0, completed: records.filter((item) => item.completed).length, overdue: records.some((item) => item.status === 'overdue') };
  });
  return <>
    <PageHeading eyebrow="PULSO DA EQUIPE" title={<>A equipe aprende junto,<br className="desktop-break" /> {shortName(user.full_name)}.</>} subtitle="Um retrato do que já avançou e do que pede atenção." actions={<button className="button button-soft" onClick={() => changePage('reports')}><ChartNoAxesCombined size={16} />Abrir relatórios</button>} />
    <section className="manager-overview"><div className="team-ring-card"><div className="ring-top"><div><span className="eyebrow">{data?.team_name || 'SUA EQUIPE'}</span><h2>O conhecimento<br />em movimento.</h2></div><button className="icon-button" onClick={() => changePage('team')} title="Ver equipe"><Eye size={17} /></button></div><div className="ring-bottom"><Ring value={data?.summary?.completion_rate || 0} /><div className="ring-legend"><strong>{data?.summary?.members || 0} pessoas aprendendo</strong><p>Média de conclusão nas trilhas atribuídas à equipe.</p><div className="mini-legend"><span><i className="legend-dot legend-complete" />Concluído</span><span><i className="legend-dot legend-pending" />Em andamento</span></div></div></div><div className="ring-foot"><span><Target size={15} />{data?.summary?.assigned || 0} atribuições ativas</span><span>{data?.summary?.average_progress || 0}% de progresso médio</span></div></div>
      <div className="manager-stat-stack"><StatCard label="Precisam de atenção" value={data?.summary?.overdue || 0} note="trilhas atrasadas" icon={AlertTriangle} tone="peach" /><StatCard label="Vencem nesta semana" value={data?.summary?.due_soon || 0} note="prazos próximos" icon={CalendarClock} tone="butter" /><div className="manager-quote"><span className="quote-spark">✳</span><p>“Uma boa conversa abre espaço para um novo aprendizado.”</p><span>PRATICÁRIO · ROTINAS DE DESENVOLVIMENTO</span></div></div></section>
    <div className="manager-lower"><section className="section-block team-pulse"><div className="section-heading"><div><span className="eyebrow">PESSOAS DA EQUIPE</span><h2>Como cada pessoa avança</h2></div><button className="text-button" onClick={() => changePage('team')}>Ver equipe </button></div>
      {memberProgress.length ? <div className="member-progress-list">{memberProgress.map((member) => <div className="member-progress-row" key={member.id}><Avatar name={member.full_name} color={member.avatar_color} /><div className="member-name"><strong>{member.full_name}</strong><small>{member.job_title}</small></div><div className="member-progress"><ProgressBar value={member.progress} tone={member.overdue ? 'coral' : 'plum'} /><span>{member.progress}%</span></div><span className={cx('member-mini-status', member.overdue ? 'mini-alert' : member.progress === 100 ? 'mini-done' : 'mini-neutral')}>{member.overdue ? 'Atraso' : member.progress === 100 ? 'Concluído' : `${member.completed} concluída${member.completed === 1 ? '' : 's'}`}</span></div>)}</div> : <EmptyState title="Equipe sem trilhas" body="As pessoas aparecem aqui depois de uma atribuição." icon={Users} />}</section>
      <section className="section-block attention-panel"><div className="section-heading"><div><span className="eyebrow">ACOMPANHAMENTO</span><h2>Olhe de perto</h2></div><span className="attention-count">{atRisk.length}</span></div>{atRisk.length ? atRisk.map((item) => <div className="attention-row" key={item.id}><span className={cx('attention-icon', item.status === 'overdue' ? 'attention-danger' : 'attention-warn')}>{item.status === 'overdue' ? <AlertTriangle size={15} /> : <Clock3 size={15} />}</span><div><strong>{item.user_name}</strong><small>{item.title}</small></div><span className="attention-date">{dateLabel(item.due_at)}</span></div>) : <div className="calm-state"><span>✳</span><strong>Tudo em dia por aqui.</strong><small>Sem atrasos ou prazos próximos.</small></div>}<button className="button button-soft button-full" onClick={() => changePage('reports')}>Acompanhar pendências </button></section></div>
  </>;
}

function AdminHome({ user, data, changePage }) {
  const assignments = data?.assignments || [];
  const teams = [...new Map(assignments.map((item) => [item.team_id, item])).values()];
  const attention = assignments.filter((item) => ['overdue', 'due_soon'].includes(item.status)).slice(0, 4);
  return <>
    <PageHeading eyebrow="CENTRAL DE APRENDIZAGEM" title={<>Bom dia, {shortName(user.full_name)}<span className="heading-spark">✳</span></>} subtitle="A visão geral dos percursos e das equipes da Nortea." actions={<button className="button button-primary" onClick={() => changePage('tracks')}><Plus size={16} />Criar atribuição</button>} />
    <div className="stats-grid admin-stats"><StatCard label="Colaboradores ativos" value={data?.summary?.employees || 0} note="pessoas vinculadas a equipes e funções" icon={Users} tone="lilac" /><StatCard label="Trilhas ativas" value={data?.summary?.paths || 0} note="percursos publicados" icon={BookOpen} tone="mint" /><StatCard label="Concluídas" value={data?.summary?.completed || 0} note={`de ${data?.summary?.assigned || 0} atribuições`} icon={CheckCircle2} tone="butter" /><StatCard label="Precisam de atenção" value={data?.summary?.overdue || 0} note="atribuições fora do prazo" icon={CalendarClock} tone="peach" /></div>
    <div className="admin-overview-grid"><section className="admin-team-summary"><div className="section-heading"><div><span className="eyebrow">VISÃO POR EQUIPE</span><h2>Aprendizagem acontecendo</h2></div><button className="text-button" onClick={() => changePage('reports')}>Relatórios </button></div>{teams.length ? <div className="team-summary-cards">{teams.map((team, index) => { const set = assignments.filter((item) => item.team_id === team.team_id); const pct = set.length ? Math.round(set.filter((item) => item.completed).length / set.length * 100) : 0; return <button key={team.team_id} className={cx('team-summary-card', `team-summary-${index % 3}`)} onClick={() => changePage('reports')}><span className="team-summary-head"><span>{team.team_name}</span><Eye size={15} /></span><strong>{pct}<small>%</small></strong><ProgressBar value={pct} tone={index === 2 ? 'coral' : 'plum'} /><span className="team-summary-foot">{set.length} jornadas atribuídas</span></button>; })}</div> : <EmptyState title="Sem atribuições ainda" body="Crie uma trilha para iniciar o ciclo de aprendizagem." icon={BookOpen} action={<button className="button button-primary" onClick={() => changePage('tracks')}>Criar trilha </button>} />}</section>
      <section className="admin-shortcuts"><div className="section-heading"><div><span className="eyebrow">ORGANIZE A CASA</span><h2>Acesso rápido</h2></div><Settings2 size={18} /></div><button className="shortcut-card" onClick={() => changePage('tracks')}><span className="shortcut-icon shortcut-plum"><IconArtwork icon={BookMarked} size={42} /></span><span><strong>Criar trilha e atribuir</strong><small>Defina público, prazo e obrigatoriedade</small></span></button><button className="shortcut-card" onClick={() => changePage('catalog')}><span className="shortcut-icon shortcut-yellow"><IconArtwork icon={GraduationCap} size={42} /></span><span><strong>Organizar cursos</strong><small>Conteúdos, módulos e aulas</small></span></button><button className="shortcut-card" onClick={() => changePage('company')}><span className="shortcut-icon shortcut-green"><IconArtwork icon={Users} size={42} /></span><span><strong>Equipes e pessoas</strong><small>Organização por função e equipe</small></span></button></section></div>
    <section className="section-block admin-attention"><div className="section-heading"><div><span className="eyebrow">PRAZOS E PENDÊNCIAS</span><h2>O que merece um olhar</h2></div><button className="text-button" onClick={() => changePage('reports')}>Ver detalhes </button></div>{attention.length ? <div className="attention-card-grid">{attention.map((item, index) => <div className="attention-card" key={item.id}><span className={cx('attention-card-index', index % 2 ? 'index-rose' : 'index-gold')}>0{index + 1}</span><span className="eyebrow">{item.status === 'overdue' ? 'EM ATRASO' : 'VENCE EM BREVE'}</span><strong>{item.user_name}</strong><p>{item.title}</p><div><span>{item.team_name}</span><b>{dateLabel(item.due_at)}</b></div></div>)}</div> : <div className="inline-calm"><CheckCircle2 size={18} />Nenhuma pendência relevante agora.</div>}</section>
  </>;
}

function LearningPage({ user, openCourse }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { const result = await api('/api/assignments'); setRows(user.role === 'manager' ? result.assignments || [] : result.assignments || []); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [user.role]);
  useEffect(() => { load(); }, [load]);
  const completed = rows.filter((item) => item.completed);
  const active = rows.filter((item) => !item.completed);
  return <>
    <PageHeading eyebrow="APRENDIZAGEM NO SEU RITMO" title="Minhas trilhas" subtitle="Cada jornada reúne cursos, aulas e materiais feitos para a prática." />
    {error ? <ErrorState message={error} retry={load} /> : busy ? <PageLoading /> : <>
      <div className="learning-summary"><span><BookOpen size={16} />{active.length} em andamento</span><span><CheckCircle2 size={16} />{completed.length} concluída{completed.length === 1 ? '' : 's'}</span><span><Clock3 size={16} />{rows.filter((item) => item.status === 'overdue').length} em atraso</span></div>
      <section className="section-block"><div className="section-heading"><div><span className="eyebrow">PERCURSOS ATIVOS</span><h2>Comece pelo próximo passo</h2></div><span className="small-count">{active.length.toString().padStart(2, '0')}</span></div>
        {active.length ? <div className="track-cards">{active.map((assignment, index) => <TrackCard key={assignment.id} assignment={assignment} index={index} onOpen={() => openAssignment(assignment, openCourse)} onCourse={openCourse} />)}</div> : <EmptyState title="Você concluiu tudo por aqui" body="Quando uma nova jornada for atribuída, ela aparecerá nesta área." icon={Sparkles} />}
      </section>
      {completed.length > 0 && <section className="section-block completed-section"><div className="section-heading"><div><span className="eyebrow">CAMINHO PERCORRIDO</span><h2>Trilhas concluídas</h2></div></div><div className="completed-track-grid">{completed.map((assignment, index) => <TrackCard key={assignment.id} assignment={assignment} index={index} onOpen={() => openAssignment(assignment, openCourse)} onCourse={openCourse} compact />)}</div></section>}
    </>}
  </>;
}

function YouTubeLessonPlayer({ video, lesson }) {
  const watchUrl = `https://www.youtube.com/watch?v=${video.id}`;
  return <div className="lesson-player">
    <div className="video-frame youtube-video-frame">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0&playsinline=1`}
        title={`${video.title} · aula ${lesson.title}`}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <span className="video-tag"><Play size={12} fill="currentColor" />AULA EM VÍDEO</span>
    </div>
    <div className="video-attribution">
      <div><span>CONTEÚDO COMPLEMENTAR</span><strong>{video.title}</strong><small>{video.source}</small></div>
      <a href={watchUrl} target="_blank" rel="noreferrer">Abrir no YouTube <ExternalLink size={14} /></a>
    </div>
  </div>;
}

function CourseModal({ target, onClose, onRefresh, onToast, preview = false }) {
  const { assignment, course: chosenCourse } = target;
  const [course, setCourse] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [activeLesson, setActiveLesson] = useState('');
  const [quizOpen, setQuizOpen] = useState(false);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const query = encodeQuery({ assignment_id: assignment?.id });
      const response = await api(`/api/courses/${encodeURIComponent(chosenCourse.id)}${query ? `?${query}` : ''}`);
      setCourse(response.course);
      const firstIncomplete = response.course.modules?.flatMap((module) => module.lessons).find((lesson) => !lesson.completed);
      const first = response.course.modules?.[0]?.lessons?.[0];
      setActiveLesson((current) => response.course.modules.some((module) => module.lessons.some((lesson) => lesson.id === current)) ? current : (firstIncomplete || first)?.id || '');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [chosenCourse.id, assignment?.id]);
  useEffect(() => { load(); }, [load]);

  const flatLessons = course?.modules?.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, module_title: module.title }))) || [];
  const lesson = flatLessons.find((item) => item.id === activeLesson);
  const selectedIndex = flatLessons.findIndex((item) => item.id === activeLesson);
  const lessonVideo = lesson ? getLessonVideo(lesson, course) : null;
  const completeLesson = async () => {
    if (!lesson) return;
    setSubmitting(true);
    try {
      await api(`/api/lessons/${encodeURIComponent(lesson.id)}/complete`, { method: 'POST', body: JSON.stringify({ assignment_id: assignment?.id }) });
      onToast('Aula registrada no seu progresso.');
      await load(); onRefresh();
      const nextLesson = flatLessons[selectedIndex + 1];
      if (nextLesson) setActiveLesson(nextLesson.id);
    } catch (err) { onToast(err.message, 'error'); }
    finally { setSubmitting(false); }
  };
  const downloadMaterial = async () => {
    if (!lesson) return;
    try {
      const blob = await api(`/api/lessons/material?lesson_id=${encodeURIComponent(lesson.id)}`);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${lesson.id}-material.txt`; anchor.click(); URL.revokeObjectURL(url);
      onToast('Material baixado.');
    } catch (err) { onToast(err.message, 'error'); }
  };
  const submitQuiz = async (event) => {
    event.preventDefault();
    if (!course?.assessment) return;
    setSubmitting(true); setResult(null);
    try {
      const response = await api(`/api/assessments/${encodeURIComponent(course.assessment.id)}/submit`, { method: 'POST', body: JSON.stringify({ assignment_id: assignment?.id, answers: course.assessment.questions.map((question) => Number(answers[question.id] ?? -1)) }) });
      setResult(response); await load(); onRefresh();
      if (response.passed) onToast('Avaliação aprovada! Resultado registrado.');
    } catch (err) { onToast(err.message, 'error'); }
    finally { setSubmitting(false); }
  };

  return <Modal title={course?.title || chosenCourse.title} subtitle={preview ? `Prévia do catálogo · ${course?.category || chosenCourse.category || 'Curso'}` : `${assignment?.title || 'Curso'} · ${course?.duration_minutes || chosenCourse.duration_minutes} min`} onClose={onClose} wide>
    {busy ? <div className="course-modal-loading"><span className="spinner spinner-dark" /><span>Carregando o conteúdo do curso…</span></div> : error ? <div className="modal-content"><ErrorState message={error} retry={load} /></div> : <div className="course-layout">
      <aside className="course-side">
        <div className="course-side-cover"><img src={IMAGE[course.image_key] || '/assets/course-onboarding.webp'} alt="" /><span>{course.category}</span></div>
        {preview ? <div className="course-preview-callout"><Sparkles size={17} /><span><strong>Prévia interativa</strong><small>Explore as aulas sem alterar o progresso.</small></span></div> : <div className="course-side-progress"><span>SEU PROGRESSO</span><strong>{course.total_lessons ? Math.round(course.completed_lessons / course.total_lessons * 100) : 0}%</strong><ProgressBar value={course.total_lessons ? course.completed_lessons / course.total_lessons * 100 : 0} /></div>}
        <div className="lesson-navigation">{course.modules.map((module) => <div className="module-nav-group" key={module.id}><span className="module-nav-title">{module.title}</span>{module.lessons.map((item) => <button key={item.id} className={cx('lesson-nav-item', activeLesson === item.id && 'active', item.completed && 'lesson-done')} onClick={() => { setQuizOpen(false); setActiveLesson(item.id); }}><span className="lesson-check">{item.completed ? <Check size={12} /> : <Play size={11} />}</span><span>{item.title}</span><small>{item.duration_minutes} min</small></button>)}</div>)}{!preview && course.assessment && <button className={cx('lesson-nav-item quiz-nav', quizOpen && 'active')} onClick={() => setQuizOpen(true)}><span className="lesson-check"><ClipboardCheck size={13} /></span><span>Avaliação</span><small>{course.assessment.attempts_used}/{course.assessment.max_attempts}</small></button>}</div>
        <div className="course-side-note"><ShieldCheck size={15} />{preview ? 'A prévia não registra atividades ou avaliações.' : `A avaliação precisa de ${course.assessment?.pass_mark || 80}% para aprovação.`}</div>
      </aside>
      <div className="course-stage">
        {quizOpen && course.assessment ? <form onSubmit={submitQuiz} className="quiz-panel"><div className="course-stage-top"><span className="eyebrow">AVALIAÇÃO · MÍNIMO {course.assessment.pass_mark}%</span><span className="quiz-attempts">Tentativa {Number(course.assessment.attempts_used) + 1} de {course.assessment.max_attempts}</span></div><h2>{course.assessment.title}</h2><p className="quiz-intro">Responda com base nas situações apresentadas nas aulas. Você pode revisar o conteúdo antes de enviar.</p>{course.assessment.questions?.map((question, index) => <fieldset className="question-card" key={question.id}><legend><span>{String(index + 1).padStart(2, '0')}</span>{question.prompt}</legend>{question.options.map((option, optionIndex) => <label key={optionIndex} className={cx('quiz-option', answers[question.id] === String(optionIndex) && 'selected')}><input type="radio" name={question.id} value={optionIndex} checked={answers[question.id] === String(optionIndex)} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} /><i>{String.fromCharCode(65 + optionIndex)}</i><span>{option}</span></label>)}</fieldset>)}{result && <div className={cx('quiz-result', result.passed ? 'quiz-pass' : 'quiz-review')}><span className="quiz-score">{result.score}<small>%</small></span><div><strong>{result.passed ? 'Avaliação aprovada' : 'Hora de revisar e tentar novamente'}</strong><p>{result.passed ? 'Seu resultado foi registrado. Continue para concluir a trilha.' : `Nota mínima: ${result.pass_mark}%. Reveja os tópicos indicados antes da próxima tentativa.`}</p>{result.review?.filter((item) => !item.correct).map((item) => <small key={item.id}>↳ {item.explanation}</small>)}</div></div>}<div className="quiz-actions"><button type="button" className="button button-outline" onClick={() => setQuizOpen(false)}>Voltar ao conteúdo</button><button className="button button-primary" disabled={submitting || Number(course.assessment.attempts_used) >= course.assessment.max_attempts || course.assessment.passed === 1 || Object.keys(answers).length < course.assessment.questions?.length}>{submitting ? <span className="spinner" /> : <>Enviar respostas </>}</button></div></form> : lesson ? <>
          <div className="course-stage-top"><span className="eyebrow">{lesson.module_title}</span><span className="lesson-duration"><Clock3 size={14} />{lesson.duration_minutes} min</span></div><h2>{lesson.title}</h2><div className="lesson-body">
            {lessonVideo && <YouTubeLessonPlayer video={lessonVideo} lesson={lesson} />}
            <div className="lesson-copy">{lesson.body.split('\n').map((paragraph, index) => paragraph ? <p key={index}>{paragraph}</p> : <br key={index} />)}</div>
            {lesson.material_title && <button className="material-download" onClick={downloadMaterial}><span className="material-icon"><FileText size={18} /></span><span><strong>{lesson.material_title}</strong><small>Material para baixar · arquivo TXT</small></span><Download size={17} /></button>}
          </div>
          {preview ? <div className="lesson-footer lesson-footer-preview"><span><Play size={15} />Prévia · aula {selectedIndex + 1} de {flatLessons.length}</span><div>{selectedIndex > 0 && <button className="button button-outline" onClick={() => setActiveLesson(flatLessons[selectedIndex - 1].id)}><ChevronLeft size={15} />Aula anterior</button>}{selectedIndex < flatLessons.length - 1 && <button className="button button-primary" onClick={() => setActiveLesson(flatLessons[selectedIndex + 1].id)}>Próxima aula <ChevronRight size={15} /></button>}</div></div> : <div className="lesson-footer"><span>{lesson.completed ? <><CheckCircle2 size={16} />Aula concluída</> : <>{selectedIndex + 1} de {flatLessons.length} aulas</>}</span><button className="button button-primary" disabled={submitting || lesson.completed} onClick={completeLesson}>{submitting ? <span className="spinner" /> : lesson.completed ? <>Concluída <Check size={15} /></> : <>Marcar como concluída <Check size={15} /></>}</button></div>}
        </> : <EmptyState title="Este curso ainda não tem aulas" body="Adicione o conteúdo pela área administrativa." icon={BookOpen} />}
      </div>
    </div>}
  </Modal>;
}

function CertificatesPage({ user, openCertificate }) {
  const [certificates, setCertificates] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setBusy(true); setError(''); try { const result = await api('/api/certificates'); setCertificates(result.certificates || []); } catch (err) { setError(err.message); } finally { setBusy(false); } }, []);
  useEffect(() => { load(); }, [load]);
  return <><PageHeading eyebrow="APRENDIZAGEM RECONHECIDA" title="Seus certificados" subtitle="Cada certificado corresponde a uma trilha concluída e às avaliações aprovadas." />{error ? <ErrorState message={error} retry={load} /> : busy ? <PageLoading /> : certificates.length ? <div className="certificate-grid">{certificates.map((item) => <button className="certificate-card" key={item.id} onClick={() => openCertificate(item)}><div className="certificate-card-art"><span className="certificate-watermark">✳</span><img src="/assets/praticario-logo.png" alt="" /><span>CERTIFICADO DE CONCLUSÃO</span></div><div className="certificate-card-body"><span className="eyebrow">CONCLUÍDO EM {dateLabel(item.issued_at)}</span><h3>{item.path_title}</h3><p>{item.full_name === user.full_name ? 'Emitido para você' : item.full_name}</p><div><span><Award size={14} />Nota final {item.final_score}%</span><b><Eye size={16} /></b></div></div></button>)}</div> : <EmptyState title="Ainda não há certificados" body="Conclua todas as aulas e avaliações de uma trilha. O certificado aparece aqui quando todos os requisitos forem cumpridos." icon={Award} />}</>;
}

function CertificateModal({ certificate, onClose }) {
  const [detail, setDetail] = useState(certificate);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/certificates/${encodeURIComponent(certificate.id)}`).then((result) => setDetail(result.certificate)).catch((err) => setError(err.message)); }, [certificate.id]);
  const print = () => window.print();
  return <Modal title="Certificado de conclusão" subtitle="Emitido após o cumprimento dos requisitos da trilha." onClose={onClose} wide><div className="certificate-preview-wrap">{error && <p className="inline-error">{error}</p>}<article className="certificate-preview"><div className="certificate-frame"><span className="certificate-ornament">✳</span><img src="/assets/praticario-logo.png" alt="Praticário" /><span className="certificate-eyebrow">CERTIFICADO DE CONCLUSÃO</span><h2>Aprender, praticar<br />e seguir adiante.</h2><p>Certificamos que</p><strong className="certificate-name">{detail.full_name}</strong><p>concluiu a jornada de aprendizagem</p><h3>{detail.path_title}</h3><div className="certificate-detail-line"><span>{detail.company_name || 'Nortea Serviços Integrados'}</span><span>Nota final <b>{detail.final_score}%</b></span><span>{dateLabel(detail.issued_at)}</span></div><div className="certificate-sign"><span>PRATICÁRIO · FORMAÇÃO CORPORATIVA</span><small>Código {detail.certificate_code}</small></div><span className="certificate-demo-mark">MODELO DE DEMONSTRAÇÃO</span></div></article><div className="certificate-preview-actions"><button className="button button-primary" onClick={print}><Download size={15} />Imprimir / salvar PDF</button></div></div></Modal>;
}

export default App;
