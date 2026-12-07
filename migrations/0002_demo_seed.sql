INSERT OR IGNORE INTO companies (id, name, industry) VALUES
('company-nortea', 'Nortea Serviços Integrados', 'Serviços e operações');

INSERT OR IGNORE INTO teams (id, company_id, name, description, color) VALUES
('team-atendimento', 'company-nortea', 'Atendimento', 'Relacionamento, suporte e experiência do cliente.', '#E58A70'),
('team-operacoes', 'company-nortea', 'Operações', 'Rotina, qualidade e segurança no trabalho.', '#D6AD59'),
('team-comercial', 'company-nortea', 'Comercial', 'Prospecção, negociação e relacionamento consultivo.', '#7C5975');

INSERT OR IGNORE INTO users (id, company_id, team_id, manager_id, full_name, email, role, job_title, avatar_color) VALUES
('user-renata', 'company-nortea', NULL, NULL, 'Renata Alves', 'renata.rh@nortea.example', 'admin', 'Diretora de RH', '#40243A'),
('user-ana', 'company-nortea', 'team-atendimento', NULL, 'Ana Ribeiro', 'ana.ribeiro@nortea.example', 'manager', 'Gerente de Atendimento', '#C57C64'),
('user-thiago', 'company-nortea', 'team-operacoes', NULL, 'Thiago Ferreira', 'thiago.ferreira@nortea.example', 'manager', 'Coordenador de Operações', '#B08A43'),
('user-julia', 'company-nortea', 'team-comercial', NULL, 'Júlia Costa', 'julia.costa@nortea.example', 'manager', 'Gerente Comercial', '#7C5975'),
('user-luana', 'company-nortea', 'team-atendimento', 'user-ana', 'Luana Silva', 'luana.silva@nortea.example', 'employee', 'Especialista de Relacionamento', '#D88F79'),
('user-pedro', 'company-nortea', 'team-atendimento', 'user-ana', 'Pedro Henrique', 'pedro.henrique@nortea.example', 'employee', 'Analista de Atendimento', '#7B8790'),
('user-camila', 'company-nortea', 'team-atendimento', 'user-ana', 'Camila Nunes', 'camila.nunes@nortea.example', 'employee', 'Analista de Atendimento', '#A66F8D'),
('user-rafael', 'company-nortea', 'team-operacoes', 'user-thiago', 'Rafael Lima', 'rafael.lima@nortea.example', 'employee', 'Técnico de Operações', '#A97846'),
('user-nara', 'company-nortea', 'team-operacoes', 'user-thiago', 'Nara Oliveira', 'nara.oliveira@nortea.example', 'employee', 'Analista de Logística', '#8B7761'),
('user-bruno', 'company-nortea', 'team-operacoes', 'user-thiago', 'Bruno Santos', 'bruno.santos@nortea.example', 'employee', 'Técnico de Operações', '#698274'),
('user-elisa', 'company-nortea', 'team-comercial', 'user-julia', 'Elisa Prado', 'elisa.prado@nortea.example', 'employee', 'Consultora Comercial', '#B7745B'),
('user-vinicius', 'company-nortea', 'team-comercial', 'user-julia', 'Vinícius Melo', 'vinicius.melo@nortea.example', 'employee', 'Analista Comercial', '#667A8D'),
('user-daniel', 'company-nortea', 'team-comercial', 'user-julia', 'Daniel Rocha', 'daniel.rocha@nortea.example', 'employee', 'Consultor Comercial', '#8B718B');

INSERT OR IGNORE INTO courses (id, company_id, title, description, category, duration_minutes, level, image_key) VALUES
('course-service', 'company-nortea', 'Atendimento que resolve', 'Pratique uma escuta clara, organize o contexto e conduza cada conversa para um próximo passo confiável.', 'Experiência do cliente', 48, 'Essencial', 'course-service'),
('course-privacy', 'company-nortea', 'Dados do cliente, cuidado diário', 'Aprenda a reconhecer informações sensíveis e proteger dados ao longo da rotina de trabalho.', 'Privacidade e dados', 36, 'Essencial', 'course-privacy'),
('course-operations', 'company-nortea', 'Rotina segura no turno', 'Transforme procedimentos de segurança em hábitos simples, repetíveis e registrados pela equipe.', 'Operações', 42, 'Essencial', 'course-operations'),
('course-leadership', 'company-nortea', 'Feedback que desenvolve', 'Conduza conversas de acompanhamento com clareza, escuta e acordos que possam ser retomados.', 'Liderança', 34, 'Intermediário', 'course-leadership'),
('course-onboarding', 'company-nortea', 'Primeiros passos na Nortea', 'Conheça os princípios de trabalho, canais de apoio e combinados para começar com segurança.', 'Integração', 28, 'Essencial', 'course-onboarding'),
('course-sales', 'company-nortea', 'Negociação consultiva', 'Faça boas perguntas, entenda o cenário do cliente e registre combinados sem criar expectativas irreais.', 'Comercial', 44, 'Intermediário', 'course-sales');

INSERT OR IGNORE INTO course_modules (id, course_id, title, description, position) VALUES
('mod-service-1', 'course-service', 'Antes de responder', 'Prepare o terreno para uma conversa objetiva e respeitosa.', 1),
('mod-service-2', 'course-service', 'Da conversa à solução', 'Feche o atendimento com contexto, responsável e próximo passo.', 2),
('mod-privacy-1', 'course-privacy', 'Reconhecer e reduzir', 'Identifique dados pessoais e use somente o necessário.', 1),
('mod-privacy-2', 'course-privacy', 'Proteger no cotidiano', 'Aplique cuidados simples em mensagens, arquivos e telas.', 2),
('mod-operations-1', 'course-operations', 'Preparação do turno', 'Comece com a área e os equipamentos em condição segura.', 1),
('mod-operations-2', 'course-operations', 'Agir e registrar', 'Interrompa riscos e deixe um registro útil para o próximo turno.', 2),
('mod-leadership-1', 'course-leadership', 'Observar com clareza', 'Diferencie fatos, interpretação e impacto no trabalho.', 1),
('mod-leadership-2', 'course-leadership', 'Combinar o próximo passo', 'Construa uma conversa que termine em compromisso compartilhado.', 2),
('mod-onboarding-1', 'course-onboarding', 'Seu ponto de partida', 'Localize pessoas, canais e recursos de apoio.', 1),
('mod-onboarding-2', 'course-onboarding', 'Como fazemos juntos', 'Conheça os combinados que orientam a rotina da Nortea.', 2),
('mod-sales-1', 'course-sales', 'Entender o cenário', 'Descubra a necessidade antes de apresentar uma solução.', 1),
('mod-sales-2', 'course-sales', 'Propor com responsabilidade', 'Apresente opções e registre os próximos passos com precisão.', 2);

INSERT OR IGNORE INTO lessons (id, module_id, title, kind, body, video_asset, material_title, material_body, duration_minutes, position) VALUES
('lesson-service-01', 'mod-service-1', 'Escuta que organiza', 'text', 'Uma conversa produtiva começa pela compreensão do pedido. Deixe a pessoa terminar, repita o ponto central com suas palavras e confirme se entendeu o que precisa ser resolvido.\n\nAnote fatos que ajudem a dar continuidade. Evite registrar julgamentos ou detalhes que não sejam necessários para o atendimento.', NULL, 'Roteiro de escuta ativa', '1. Ouça sem interromper.\n2. Confirme o pedido em uma frase.\n3. Separe fato, impacto e urgência.\n4. Combine o próximo passo e o prazo.\n5. Registre apenas o necessário.', 7, 1),
('lesson-service-02', 'mod-service-1', 'Perguntas que esclarecem', 'video', 'Neste vídeo demonstrativo, acompanhe uma conversa curta que transforma um pedido amplo em uma necessidade específica. Observe como cada pergunta abre espaço para o cliente explicar o contexto.', 'service-demo.mp4', 'Guia de perguntas úteis', 'Use perguntas abertas para entender o cenário: “O que aconteceu antes disso?”, “Qual resultado você esperava?” e “O que seria uma solução adequada agora?”. Faça uma pergunta por vez.', 6, 2),
('lesson-service-03', 'mod-service-2', 'Fechar com um próximo passo', 'practice', 'Antes de encerrar, diga o que ficou combinado, quem fará a próxima ação e quando haverá retorno. Se ainda não houver solução, explique o que está sendo verificado e ofereça um canal de acompanhamento.', NULL, 'Checklist de encerramento', '✓ Resumo do pedido\n✓ Ação combinada\n✓ Responsável\n✓ Prazo de retorno\n✓ Registro objetivo no canal correto', 5, 1),
('lesson-privacy-01', 'mod-privacy-1', 'Compartilhar só o necessário', 'text', 'Dados pessoais aparecem em telas, planilhas, mensagens, gravações e documentos. Antes de compartilhar qualquer informação, pergunte: ela é necessária para esta tarefa? A pessoa que receberá está autorizada? O canal é adequado?', NULL, 'Checklist de envio seguro', 'Antes de enviar: confirme o destinatário, retire campos desnecessários, use o canal aprovado e evite deixar documentos visíveis em ambientes compartilhados.', 6, 1),
('lesson-privacy-02', 'mod-privacy-1', 'Reconhecer um pedido suspeito', 'video', 'Veja como uma mensagem inesperada pode parecer legítima e quais sinais devem levar a uma pausa antes de abrir um link ou enviar informações.', 'privacy-demo.mp4', 'Cartão de resposta a suspeitas', 'Pare antes de clicar. Confira o remetente por outro canal. Não encaminhe dados ou códigos. Registre a mensagem e acione o canal interno de segurança.', 6, 2),
('lesson-privacy-03', 'mod-privacy-2', 'Tela limpa, contexto protegido', 'practice', 'Ao compartilhar a tela, feche abas que não fazem parte da tarefa e oculte notificações. Ao terminar, bloqueie a estação de trabalho e guarde documentos físicos em local apropriado.', NULL, 'Rotina de privacidade em 60 segundos', '1. Feche abas e arquivos não necessários.\n2. Confirme quem está na chamada ou sala.\n3. Compartilhe apenas a janela correta.\n4. Bloqueie a tela ao se afastar.', 5, 1),
('lesson-operations-01', 'mod-operations-1', 'Preparar a área', 'text', 'Antes de iniciar o turno, confira as condições da área, os equipamentos previstos para a tarefa e os itens de proteção necessários. Se algo parecer fora do padrão, pare e peça orientação antes de improvisar.', NULL, 'Checklist de início de turno', '✓ Área livre e sinalizada\n✓ Equipamento em condição de uso\n✓ Proteção adequada à tarefa\n✓ Dúvidas e desvios comunicados', 7, 1),
('lesson-operations-02', 'mod-operations-1', 'Pausar quando houver risco', 'video', 'O vídeo demonstra uma rotina de inspeção e uma decisão segura diante de um desvio. A prioridade é interromper a atividade com segurança, sinalizar a área e acionar a liderança.', 'operations-demo.mp4', 'Cartão de pausa segura', 'Pare a tarefa sem se expor. Afaste pessoas do risco se for seguro fazê-lo. Sinalize. Comunique a liderança. Retome somente depois da orientação adequada.', 6, 2),
('lesson-operations-03', 'mod-operations-2', 'Deixar um registro útil', 'practice', 'Um registro de ocorrência deve ser claro o bastante para que a equipe seguinte entenda o que aconteceu e o que ainda precisa ser feito. Descreva o momento, o local, o risco percebido e as ações já tomadas.', NULL, 'Modelo de registro de ocorrência', 'Data e turno:\nLocal:\nO que foi observado:\nAção imediata:\nQuem foi comunicado:\nO que falta verificar:', 6, 1),
('lesson-leadership-01', 'mod-leadership-1', 'Separar fato de interpretação', 'text', 'Feedback útil descreve um comportamento observável e seu impacto no trabalho. Troque “você não se importa” por “o relatório chegou após o horário combinado e a equipe precisou adiar a revisão”.', NULL, 'Guia de preparação para feedback', 'Fato observado:\nImpacto no trabalho:\nPerspectiva da outra pessoa:\nAcordo que pode ser testado:\nData para retomar:', 7, 1),
('lesson-leadership-02', 'mod-leadership-1', 'Ouvir antes de concluir', 'video', 'Acompanhe uma conversa em que a liderança faz uma pausa, pergunta pela perspectiva da pessoa e ajusta o entendimento antes de propor um acordo.', 'leadership-demo.mp4', 'Perguntas para uma conversa de desenvolvimento', 'O que ajudou ou dificultou?\nO que você faria diferente da próxima vez?\nQue apoio faria diferença?\nComo vamos perceber o avanço?', 6, 2),
('lesson-leadership-03', 'mod-leadership-2', 'Combinar e retomar', 'practice', 'Uma conversa de desenvolvimento precisa terminar com um acordo específico: uma ação, um prazo realista e a forma de acompanhamento. Registre o combinado e retome-o na data definida.', NULL, 'Cartão de acompanhamento', 'Ação acordada:\nPessoa responsável:\nData para retomar:\nEvidência de avanço:\nApoio necessário:', 5, 1),
('lesson-onboarding-01', 'mod-onboarding-1', 'Encontrar apoio', 'text', 'Ao começar, é normal ter dúvidas sobre processos, sistemas e prioridades. Identifique sua pessoa de referência, o canal de suporte e a liderança responsável por ajudar a organizar a rotina.', NULL, 'Mapa de apoio da primeira semana', 'Pessoa de referência:\nGestor direto:\nCanal de suporte:\nDocumentos de consulta:\nPróxima conversa de acompanhamento:', 6, 1),
('lesson-onboarding-02', 'mod-onboarding-2', 'Conhecer os combinados', 'video', 'Este vídeo reúne situações comuns dos primeiros dias e mostra onde encontrar os combinados de segurança, atendimento e comunicação da Nortea.', 'onboarding-demo.mp4', 'Guia da primeira semana', 'Converse com sua equipe, revise os procedimentos da função, peça demonstração das tarefas críticas e anote dúvidas para a conversa de acompanhamento.', 6, 1),
('lesson-sales-01', 'mod-sales-1', 'Diagnóstico antes da proposta', 'text', 'Uma proposta consultiva começa por entender o cenário, o resultado desejado e as limitações do cliente. Faça perguntas antes de apresentar opções e confirme o que ouviu.', NULL, 'Mapa de conversa consultiva', 'Contexto atual:\nResultado desejado:\nCritérios de decisão:\nLimitações conhecidas:\nPróximo passo combinado:', 7, 1),
('lesson-sales-02', 'mod-sales-1', 'Perguntar para compreender', 'video', 'Observe uma conversa comercial em que a pessoa consultora investiga prioridades antes de apresentar caminhos possíveis. Repare como ela confirma o entendimento sem prometer além do que pode cumprir.', 'sales-demo.mp4', 'Perguntas de descoberta', 'O que motivou a conversa agora?\nO que já foi tentado?\nO que precisa acontecer para considerar o projeto bem-sucedido?\nQuem mais participa da decisão?', 6, 2),
('lesson-sales-03', 'mod-sales-2', 'Registrar sem criar ruído', 'practice', 'Depois da conversa, registre as decisões e dúvidas em linguagem simples. Diferencie o que foi confirmado do que ainda depende de validação e marque um próximo contato realista.', NULL, 'Resumo de reunião comercial', 'Necessidade confirmada:\nOpção discutida:\nPonto a validar:\nResponsável pela próxima ação:\nData de retorno:', 5, 1);

INSERT OR IGNORE INTO assessments (id, course_id, title, pass_mark, max_attempts) VALUES
('assessment-service', 'course-service', 'Checagem de atendimento', 80, 3),
('assessment-privacy', 'course-privacy', 'Checagem de privacidade', 80, 3),
('assessment-operations', 'course-operations', 'Checagem de segurança operacional', 80, 3),
('assessment-leadership', 'course-leadership', 'Checagem de liderança', 80, 3),
('assessment-onboarding', 'course-onboarding', 'Checagem de integração', 80, 3),
('assessment-sales', 'course-sales', 'Checagem de negociação consultiva', 80, 3);

INSERT OR IGNORE INTO assessment_questions (id, assessment_id, prompt, options_json, answer_index, explanation, lesson_id, position) VALUES
('q-service-1', 'assessment-service', 'Qual é o melhor primeiro passo quando a pessoa apresenta um pedido amplo?', '["Apresentar imediatamente a solução mais usada", "Ouvir, resumir o pedido e confirmar o entendimento", "Pedir que envie novamente por e-mail", "Transferir sem explicar o motivo"]', 1, 'Resumir e confirmar cria um entendimento compartilhado antes da solução.', 'lesson-service-01', 1),
('q-service-2', 'assessment-service', 'O que ajuda a reduzir ruído durante o atendimento?', '["Fazer uma pergunta por vez e deixar espaço para resposta", "Usar termos internos para agilizar", "Evitar confirmar o que foi entendido", "Encerrar quando houver uma resposta parcial"]', 0, 'Uma pergunta por vez mantém a conversa clara e permite investigar o contexto.', 'lesson-service-01', 2),
('q-service-3', 'assessment-service', 'O que deve aparecer no fechamento da conversa?', '["Somente um pedido de desculpas", "Um resumo, responsável e prazo de retorno", "Uma promessa de solução imediata", "Uma opinião pessoal sobre o caso"]', 1, 'O fechamento precisa deixar explícitos o próximo passo, o responsável e o prazo.', 'lesson-service-03', 3),
('q-service-4', 'assessment-service', 'Como registrar o atendimento?', '["Com fatos objetivos e apenas os dados necessários", "Com julgamentos para facilitar a leitura", "Com todos os detalhes pessoais mencionados", "Em qualquer canal disponível"]', 0, 'Registros objetivos e mínimos ajudam a continuidade sem expor dados desnecessários.', 'lesson-service-03', 4),
('q-service-5', 'assessment-service', 'Se ainda não houver solução, o que fazer?', '["Encerrar sem previsão", "Explicar o que está sendo verificado e combinar acompanhamento", "Garantir um resultado que ainda não foi validado", "Repetir a pergunta inicial"]', 1, 'Quando a solução não está pronta, transparência e acompanhamento evitam expectativas irreais.', 'lesson-service-03', 5),
('q-privacy-1', 'assessment-privacy', 'Antes de compartilhar dados de um cliente, qual pergunta vem primeiro?', '["Isso é necessário para esta tarefa e este destinatário está autorizado?", "Posso enviar pelo canal mais rápido?", "O arquivo está fácil de localizar?", "A mensagem parece urgente?"]', 0, 'Necessidade, autorização e canal adequado precisam ser conferidos antes do envio.', 'lesson-privacy-01', 1),
('q-privacy-2', 'assessment-privacy', 'O que fazer diante de um link inesperado que pede credenciais?', '["Abrir em aba anônima", "Pausar, conferir por outro canal e comunicar o canal interno", "Encaminhar para colegas testarem", "Responder com os dados solicitados"]', 1, 'Uma verificação por canal conhecido reduz o risco de phishing e exposição de credenciais.', 'lesson-privacy-02', 2),
('q-privacy-3', 'assessment-privacy', 'Ao compartilhar a tela, o que deve ser feito?', '["Mostrar todas as janelas para dar contexto", "Fechar abas e notificações fora da tarefa", "Deixar a estação aberta para agilizar", "Usar uma conta pessoal"]', 1, 'Compartilhe somente a janela necessária e oculte informações alheias à tarefa.', 'lesson-privacy-03', 3),
('q-privacy-4', 'assessment-privacy', 'Qual é a melhor prática para enviar um documento?', '["Confirmar destinatário e retirar campos desnecessários", "Usar sempre um link aberto", "Enviar cópia para toda a equipe", "Manter todos os dados para evitar retrabalho"]', 0, 'A conferência do destinatário e a minimização dos dados reduzem exposição.', 'lesson-privacy-01', 4),
('q-privacy-5', 'assessment-privacy', 'O que fazer ao se afastar da estação de trabalho?', '["Deixar a tela aberta se voltar logo", "Bloquear a tela e guardar documentos", "Pedir a alguém para observar", "Fechar somente o navegador"]', 1, 'Bloquear a tela e guardar documentos evita acesso indevido durante a ausência.', 'lesson-privacy-03', 5),
('q-operations-1', 'assessment-operations', 'O que deve acontecer antes de iniciar uma tarefa de risco?', '["Começar e ajustar depois", "Conferir a área, equipamento e proteção necessária", "Perguntar ao cliente", "Usar o equipamento mais próximo"]', 1, 'A preparação do turno verifica se a tarefa pode começar em condição segura.', 'lesson-operations-01', 1),
('q-operations-2', 'assessment-operations', 'Se houver um desvio que possa gerar risco, qual é a resposta adequada?', '["Continuar com cuidado extra", "Parar com segurança, sinalizar e acionar a liderança", "Esperar o próximo turno", "Registrar apenas no fim do dia"]', 1, 'Interromper com segurança e comunicar o desvio evita que o risco se agrave.', 'lesson-operations-02', 2),
('q-operations-3', 'assessment-operations', 'Que informações ajudam no registro de uma ocorrência?', '["O que ocorreu, local, ação tomada e quem foi comunicado", "Somente o nome de quem estava presente", "Uma estimativa sem contexto", "Uma opinião sobre a causa"]', 0, 'O registro precisa permitir que a equipe seguinte entenda o fato e a continuidade.', 'lesson-operations-03', 3),
('q-operations-4', 'assessment-operations', 'Quando retomar uma atividade interrompida?', '["Assim que a área parecer normal", "Depois de receber orientação e confirmar condições seguras", "Quando a fila diminuir", "Após registrar o horário"]', 1, 'A retomada depende da orientação adequada e das condições confirmadas.', 'lesson-operations-02', 4),
('q-operations-5', 'assessment-operations', 'Qual é o objetivo do checklist de início de turno?', '["Substituir treinamento", "Identificar condições e preparar a tarefa", "Acelerar a produção a qualquer custo", "Registrar somente a presença"]', 1, 'O checklist ajuda a verificar condições e dúvidas antes de iniciar o trabalho.', 'lesson-operations-01', 5),
('q-leadership-1', 'assessment-leadership', 'Qual formulação é mais útil para um feedback?', '["Você não se importa com os prazos", "O relatório chegou após o combinado e a revisão foi adiada", "Todo mundo acha difícil trabalhar com você", "Você precisa melhorar"]', 1, 'Um fato observável e seu impacto ajudam a conversa a sair de julgamentos.', 'lesson-leadership-01', 1),
('q-leadership-2', 'assessment-leadership', 'Qual atitude demonstra escuta antes de concluir?', '["Apresentar a solução antes de ouvir", "Perguntar pela perspectiva da pessoa e confirmar o entendimento", "Repetir a crítica com mais firmeza", "Encerrar para evitar discordância"]', 1, 'Ouvir e confirmar a perspectiva evita decisões baseadas em suposições.', 'lesson-leadership-02', 2),
('q-leadership-3', 'assessment-leadership', 'Como encerrar uma conversa de desenvolvimento?', '["Com uma ação, responsável e data para retomar", "Com um elogio genérico", "Com várias tarefas sem prazo", "Sem registrar o que foi combinado"]', 0, 'Acordos claros podem ser acompanhados e retomados.', 'lesson-leadership-03', 3),
('q-leadership-4', 'assessment-leadership', 'O que deve ser descrito no registro do feedback?', '["Fatos, impacto e próximo passo", "Rótulos sobre a personalidade", "Comentários de terceiros sem confirmação", "Apenas a reação emocional"]', 0, 'Fatos, impacto e acordo mantêm o registro útil e respeitoso.', 'lesson-leadership-01', 4),
('q-leadership-5', 'assessment-leadership', 'Qual é uma boa forma de acompanhar um acordo?', '["Esperar que a pessoa lembre", "Marcar uma data realista e evidência de avanço", "Mudar o objetivo sem avisar", "Cobrar sem combinar critério"]', 1, 'Data e evidência combinadas dão previsibilidade ao acompanhamento.', 'lesson-leadership-03', 5),
('q-onboarding-1', 'assessment-onboarding', 'Ao surgir uma dúvida sobre processo, qual é a melhor ação?', '["Improvisar e não registrar", "Consultar a pessoa de referência ou canal de apoio", "Esperar que alguém perceba", "Usar um procedimento antigo sem conferir"]', 1, 'A pessoa de referência e o canal de suporte ajudam a começar com segurança.', 'lesson-onboarding-01', 1),
('q-onboarding-2', 'assessment-onboarding', 'O que ajuda a pessoa nova a aprender uma tarefa crítica?', '["Fazer sem acompanhamento", "Pedir demonstração, revisar procedimento e anotar dúvidas", "Observar uma vez e assumir domínio", "Evitar fazer perguntas"]', 1, 'Demonstração e consulta ao procedimento reduzem erros no começo.', 'lesson-onboarding-02', 2),
('q-onboarding-3', 'assessment-onboarding', 'Como organizar dúvidas dos primeiros dias?', '["Guardar tudo para o fim do mês", "Anotar e levar à conversa de acompanhamento", "Perguntar em canais aleatórios", "Desistir se não houver resposta imediata"]', 1, 'Uma lista de dúvidas ajuda a conversa de acompanhamento a ser objetiva.', 'lesson-onboarding-01', 3),
('q-onboarding-4', 'assessment-onboarding', 'Onde buscar um combinado de rotina?', '["Em qualquer mensagem antiga", "No procedimento e canal de consulta indicado pela equipe", "Em uma conversa privada sem registro", "Em uma versão salva localmente sem data"]', 1, 'Use os canais e procedimentos indicados para encontrar a versão vigente.', 'lesson-onboarding-02', 4),
('q-onboarding-5', 'assessment-onboarding', 'Qual é o objetivo da primeira conversa de acompanhamento?', '["Avaliar sem contexto", "Alinhar prioridades, apoio e dúvidas", "Cobrar domínio imediato", "Substituir todas as aulas"]', 1, 'A conversa organiza apoio, prioridades e pontos que ainda precisam de explicação.', 'lesson-onboarding-01', 5),
('q-sales-1', 'assessment-sales', 'O que deve acontecer antes de apresentar uma proposta?', '["Entender contexto, resultado desejado e limitações", "Apresentar o produto mais caro", "Pedir uma decisão imediata", "Comparar com um concorrente sem contexto"]', 0, 'O diagnóstico orienta uma proposta compatível com a necessidade real.', 'lesson-sales-01', 1),
('q-sales-2', 'assessment-sales', 'Como responder quando a pessoa apresenta uma objeção?', '["Interromper e defender o preço", "Perguntar o que ainda precisa ficar claro", "Prometer qualquer condição", "Encerrar a conversa"]', 1, 'Uma pergunta aberta revela qual ponto realmente precisa ser esclarecido.', 'lesson-sales-02', 2),
('q-sales-3', 'assessment-sales', 'O que diferencia uma informação confirmada de um ponto pendente?', '["Nada, ambos podem ser registrados como decisão", "O registro deve indicar explicitamente o que depende de validação", "Apenas o cliente precisa saber", "Pontos pendentes não devem ser anotados"]', 1, 'Registrar o que ainda depende de validação evita expectativa incorreta.', 'lesson-sales-03', 3),
('q-sales-4', 'assessment-sales', 'Qual é um próximo passo realista?', '["Uma ação com responsável e data acordados", "Um contato sem data", "Uma promessa que depende de terceiros", "Uma mensagem automática para todos"]', 0, 'Um próximo passo claro precisa de responsável e data compatível com a conversa.', 'lesson-sales-03', 4),
('q-sales-5', 'assessment-sales', 'Qual é o uso correto das anotações comerciais?', '["Guardar informações sem necessidade", "Registrar somente o contexto útil para continuar o atendimento", "Compartilhar com pessoas sem relação com a negociação", "Substituir o acordo com o cliente"]', 1, 'O registro deve apoiar a continuidade e manter apenas informações pertinentes.', 'lesson-sales-01', 5);

INSERT OR IGNORE INTO learning_paths (id, company_id, title, description, category, mandatory, status, created_by) VALUES
('path-service', 'company-nortea', 'Atendimento com responsabilidade', 'Uma jornada para escutar, resolver e proteger os dados do cliente em cada contato.', 'Experiência do cliente', 1, 'active', 'user-renata'),
('path-operations', 'company-nortea', 'Operação segura no ritmo da equipe', 'Práticas essenciais para iniciar o turno, reconhecer riscos e deixar registros úteis.', 'Segurança operacional', 1, 'active', 'user-renata'),
('path-leadership', 'company-nortea', 'Liderança que desenvolve', 'Uma jornada de conversas claras, feedback responsável e acompanhamento de acordos.', 'Liderança', 0, 'active', 'user-renata'),
('path-sales', 'company-nortea', 'Negociação consultiva', 'Conteúdo prático para investigar necessidades e conduzir próximos passos confiáveis.', 'Comercial', 0, 'active', 'user-renata');

INSERT OR IGNORE INTO learning_path_courses (path_id, course_id, position) VALUES
('path-service', 'course-service', 1), ('path-service', 'course-privacy', 2),
('path-operations', 'course-operations', 1), ('path-operations', 'course-privacy', 2),
('path-leadership', 'course-leadership', 1),
('path-sales', 'course-sales', 1), ('path-sales', 'course-onboarding', 2);

INSERT OR IGNORE INTO assignment_rules (id, path_id, target_type, target_id, target_label, due_days, mandatory, created_by) VALUES
('rule-service-team', 'path-service', 'team', 'team-atendimento', 'Equipe Atendimento', 12, 1, 'user-renata'),
('rule-operations-team', 'path-operations', 'team', 'team-operacoes', 'Equipe Operações', 10, 1, 'user-renata'),
('rule-sales-team', 'path-sales', 'team', 'team-comercial', 'Equipe Comercial', 15, 0, 'user-renata'),
('rule-lead-ana', 'path-leadership', 'person', 'user-ana', 'Ana Ribeiro', 18, 0, 'user-renata'),
('rule-lead-thiago', 'path-leadership', 'person', 'user-thiago', 'Thiago Ferreira', 18, 0, 'user-renata'),
('rule-lead-julia', 'path-leadership', 'person', 'user-julia', 'Júlia Costa', 18, 0, 'user-renata');

INSERT OR IGNORE INTO assignments (id, path_id, user_id, assigned_by, rule_id, due_at, mandatory) VALUES
('assignment-service-luana', 'path-service', 'user-luana', 'user-renata', 'rule-service-team', date('now', '+6 days'), 1),
('assignment-service-pedro', 'path-service', 'user-pedro', 'user-renata', 'rule-service-team', date('now', '-2 days'), 1),
('assignment-service-camila', 'path-service', 'user-camila', 'user-renata', 'rule-service-team', date('now', '+14 days'), 1),
('assignment-operations-rafael', 'path-operations', 'user-rafael', 'user-renata', 'rule-operations-team', date('now', '+4 days'), 1),
('assignment-operations-nara', 'path-operations', 'user-nara', 'user-renata', 'rule-operations-team', date('now', '+10 days'), 1),
('assignment-operations-bruno', 'path-operations', 'user-bruno', 'user-renata', 'rule-operations-team', date('now', '+18 days'), 1),
('assignment-sales-elisa', 'path-sales', 'user-elisa', 'user-renata', 'rule-sales-team', date('now', '+9 days'), 0),
('assignment-sales-vinicius', 'path-sales', 'user-vinicius', 'user-renata', 'rule-sales-team', date('now', '+11 days'), 0),
('assignment-sales-daniel', 'path-sales', 'user-daniel', 'user-renata', 'rule-sales-team', date('now', '+20 days'), 0),
('assignment-lead-ana', 'path-leadership', 'user-ana', 'user-renata', 'rule-lead-ana', date('now', '+12 days'), 0),
('assignment-lead-thiago', 'path-leadership', 'user-thiago', 'user-renata', 'rule-lead-thiago', date('now', '+18 days'), 0),
('assignment-lead-julia', 'path-leadership', 'user-julia', 'user-renata', 'rule-lead-julia', date('now', '+20 days'), 0);

INSERT OR IGNORE INTO lesson_progress (assignment_id, user_id, lesson_id, completed_at) VALUES
('assignment-service-luana', 'user-luana', 'lesson-service-01', datetime('now', '-2 days')),
('assignment-service-luana', 'user-luana', 'lesson-service-02', datetime('now', '-1 days')),
('assignment-service-camila', 'user-camila', 'lesson-service-01', datetime('now', '-8 days')),
('assignment-service-camila', 'user-camila', 'lesson-service-02', datetime('now', '-7 days')),
('assignment-service-camila', 'user-camila', 'lesson-service-03', datetime('now', '-7 days')),
('assignment-service-camila', 'user-camila', 'lesson-privacy-01', datetime('now', '-6 days')),
('assignment-service-camila', 'user-camila', 'lesson-privacy-02', datetime('now', '-6 days')),
('assignment-service-camila', 'user-camila', 'lesson-privacy-03', datetime('now', '-5 days')),
('assignment-operations-rafael', 'user-rafael', 'lesson-operations-01', datetime('now', '-1 days')),
('assignment-operations-bruno', 'user-bruno', 'lesson-operations-01', datetime('now', '-12 days')),
('assignment-operations-bruno', 'user-bruno', 'lesson-operations-02', datetime('now', '-11 days')),
('assignment-operations-bruno', 'user-bruno', 'lesson-operations-03', datetime('now', '-11 days')),
('assignment-operations-bruno', 'user-bruno', 'lesson-privacy-01', datetime('now', '-10 days')),
('assignment-operations-bruno', 'user-bruno', 'lesson-privacy-02', datetime('now', '-10 days')),
('assignment-operations-bruno', 'user-bruno', 'lesson-privacy-03', datetime('now', '-9 days')),
('assignment-sales-elisa', 'user-elisa', 'lesson-sales-01', datetime('now', '-2 days')),
('assignment-sales-daniel', 'user-daniel', 'lesson-sales-01', datetime('now', '-14 days')),
('assignment-sales-daniel', 'user-daniel', 'lesson-sales-02', datetime('now', '-14 days')),
('assignment-sales-daniel', 'user-daniel', 'lesson-sales-03', datetime('now', '-13 days')),
('assignment-sales-daniel', 'user-daniel', 'lesson-onboarding-01', datetime('now', '-12 days')),
('assignment-sales-daniel', 'user-daniel', 'lesson-onboarding-02', datetime('now', '-12 days')),
('assignment-lead-ana', 'user-ana', 'lesson-leadership-01', datetime('now', '-4 days')),
('assignment-lead-thiago', 'user-thiago', 'lesson-leadership-01', datetime('now', '-5 days')),
('assignment-lead-thiago', 'user-thiago', 'lesson-leadership-02', datetime('now', '-4 days')),
('assignment-lead-julia', 'user-julia', 'lesson-leadership-01', datetime('now', '-8 days')),
('assignment-lead-julia', 'user-julia', 'lesson-leadership-02', datetime('now', '-7 days')),
('assignment-lead-julia', 'user-julia', 'lesson-leadership-03', datetime('now', '-6 days'));

INSERT OR IGNORE INTO assessment_attempts (id, assignment_id, user_id, assessment_id, score, passed, answers_json, created_at) VALUES
('attempt-service-camila', 'assignment-service-camila', 'user-camila', 'assessment-service', 100, 1, '[1,0,1,0,1]', datetime('now', '-5 days')),
('attempt-privacy-camila', 'assignment-service-camila', 'user-camila', 'assessment-privacy', 100, 1, '[0,1,1,0,1]', datetime('now', '-5 days')),
('attempt-operations-bruno', 'assignment-operations-bruno', 'user-bruno', 'assessment-operations', 100, 1, '[1,1,0,1,1]', datetime('now', '-9 days')),
('attempt-privacy-bruno', 'assignment-operations-bruno', 'user-bruno', 'assessment-privacy', 100, 1, '[0,1,1,0,1]', datetime('now', '-9 days')),
('attempt-sales-daniel', 'assignment-sales-daniel', 'user-daniel', 'assessment-sales', 100, 1, '[0,1,1,0,1]', datetime('now', '-12 days')),
('attempt-onboarding-daniel', 'assignment-sales-daniel', 'user-daniel', 'assessment-onboarding', 100, 1, '[1,1,1,1,1]', datetime('now', '-11 days')),
('attempt-lead-julia', 'assignment-lead-julia', 'user-julia', 'assessment-leadership', 100, 1, '[1,1,0,0,1]', datetime('now', '-5 days'));

INSERT OR IGNORE INTO certificates (id, assignment_id, user_id, certificate_code, final_score, issued_at) VALUES
('certificate-service-camila', 'assignment-service-camila', 'user-camila', 'PRA-2026-AT-003', 100, datetime('now', '-5 days')),
('certificate-operations-bruno', 'assignment-operations-bruno', 'user-bruno', 'PRA-2026-OP-006', 100, datetime('now', '-9 days')),
('certificate-sales-daniel', 'assignment-sales-daniel', 'user-daniel', 'PRA-2026-CO-009', 100, datetime('now', '-11 days')),
('certificate-lead-julia', 'assignment-lead-julia', 'user-julia', 'PRA-2026-LI-012', 100, datetime('now', '-5 days'));

INSERT OR IGNORE INTO notifications (id, user_id, title, body, kind, created_at) VALUES
('alert-luana-due', 'user-luana', 'Prazo se aproximando', 'Sua trilha de atendimento vence em 6 dias. Continue pela próxima aula.', 'warning', datetime('now', '-1 hours')),
('alert-pedro-overdue', 'user-pedro', 'Treinamento em atraso', 'A trilha obrigatória de atendimento passou do prazo. Retome o conteúdo pendente.', 'danger', datetime('now', '-3 hours')),
('alert-camila-certificate', 'user-camila', 'Certificado disponível', 'Você concluiu Atendimento com responsabilidade e já pode consultar seu certificado.', 'success', datetime('now', '-5 days')),
('alert-renata-summary', 'user-renata', 'Resumo de conformidade', 'Há 3 atribuições obrigatórias ainda não concluídas nas equipes.', 'info', datetime('now', '-1 days')),
('alert-ana-team', 'user-ana', 'Atenção na equipe', 'Pedro está com uma trilha obrigatória em atraso; Luana vence nesta semana.', 'warning', datetime('now', '-1 hours'));
