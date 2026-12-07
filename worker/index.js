const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

function base64url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function tokenFor(user, secret) {
  const payload = base64url(encoder.encode(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 })));
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return `${payload}.${base64url(new Uint8Array(signature))}`;
}

async function authenticate(request, db, secret) {
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra || !secret) return null;
  try {
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64url(signature), encoder.encode(payload));
    if (!valid) return null;
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    if (!decoded.sub || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return await db.prepare(`
      SELECT u.id, u.company_id, u.team_id, u.manager_id, u.full_name, u.email, u.role, u.job_title, u.avatar_color,
             t.name AS team_name, c.name AS company_name
      FROM users u LEFT JOIN teams t ON t.id=u.team_id JOIN companies c ON c.id=u.company_id
      WHERE u.id=? AND u.status='active'
    `).bind(decoded.sub).first();
  } catch {
    return null;
  }
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((item) => item.trim()).filter(Boolean);
  const headers = new Headers({
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  });
  if (origin && allowed.includes(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}

function withCors(response, headers) {
  const nextHeaders = new Headers(response.headers);
  for (const [key, value] of headers) nextHeaders.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: nextHeaders });
}

async function bodyJson(request) {
  try { return await request.json(); } catch { return {}; }
}

function youtubeVideoId(value) {
  const input = String(value || '').trim();
  if (/^[\w-]{11}$/.test(input)) return input;
  try {
    const url = new URL(input);
    const candidate = url.hostname === 'youtu.be'
      ? url.pathname.split('/').filter(Boolean)[0] || ''
      : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)
        ? url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts)\/([\w-]{11})/)?.[1] || ''
        : '';
    return /^[\w-]{11}$/.test(candidate) ? candidate : '';
  } catch {
    return '';
  }
}

async function all(db, sql, ...params) {
  const result = await db.prepare(sql).bind(...params).all();
  return result.results || [];
}

async function one(db, sql, ...params) {
  return db.prepare(sql).bind(...params).first();
}

function dateAfter(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + Number(days || 0));
  return date.toISOString().slice(0, 10);
}

function dateStatus(dueAt, complete, progress) {
  if (complete) return { status: 'completed', daysLeft: null };
  const today = new Date().toISOString().slice(0, 10);
  const due = String(dueAt || '').slice(0, 10);
  const daysLeft = Math.ceil((Date.parse(`${due}T23:59:59Z`) - Date.now()) / 86400000);
  if (due < today) return { status: 'overdue', daysLeft };
  if (daysLeft <= 7) return { status: 'due_soon', daysLeft };
  return { status: progress > 0 ? 'in_progress' : 'not_started', daysLeft };
}

async function buildAssignment(db, row) {
  const courses = await all(db, `
    SELECT c.id, c.title, c.category, c.duration_minutes, c.image_key, lpc.position
    FROM learning_path_courses lpc JOIN courses c ON c.id=lpc.course_id
    WHERE lpc.path_id=? AND c.active=1 ORDER BY lpc.position
  `, row.path_id);
  let totalLessons = 0;
  let completedLessons = 0;
  let assessmentCount = 0;
  let passedAssessments = 0;
  const courseSummary = [];
  const scores = [];

  for (const course of courses) {
    const lessonRows = await all(db, `
      SELECT l.id, l.title, l.duration_minutes,
             CASE WHEN lp.lesson_id IS NULL THEN 0 ELSE 1 END AS completed
      FROM lessons l JOIN course_modules m ON m.id=l.module_id
      LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.assignment_id=?
      WHERE m.course_id=? ORDER BY m.position, l.position
    `, row.id, course.id);
    const doneCount = lessonRows.filter((lesson) => lesson.completed).length;
    totalLessons += lessonRows.length;
    completedLessons += doneCount;
    const assessment = await one(db, `
      SELECT a.id, a.pass_mark,
             (SELECT aa.passed FROM assessment_attempts aa WHERE aa.assignment_id=? AND aa.assessment_id=a.id ORDER BY aa.created_at DESC LIMIT 1) AS passed,
             (SELECT aa.score FROM assessment_attempts aa WHERE aa.assignment_id=? AND aa.assessment_id=a.id ORDER BY aa.created_at DESC LIMIT 1) AS score
      FROM assessments a WHERE a.course_id=?
    `, row.id, row.id, course.id);
    if (assessment) {
      assessmentCount += 1;
      if (assessment.passed === 1) passedAssessments += 1;
      if (assessment.score !== null && assessment.score !== undefined) scores.push(assessment.score);
    }
    courseSummary.push({
      ...course,
      total_lessons: lessonRows.length,
      completed_lessons: doneCount,
      lesson_progress: lessonRows.length ? Math.round((doneCount / lessonRows.length) * 100) : 0,
      assessment_id: assessment?.id || null,
      assessment_passed: assessment ? assessment.passed === 1 : true,
      assessment_score: assessment?.score ?? null,
      next_lesson_id: lessonRows.find((lesson) => !lesson.completed)?.id || null,
    });
  }

  const completed = totalLessons > 0 && completedLessons === totalLessons && passedAssessments === assessmentCount;
  const lessonPercent = totalLessons ? completedLessons / totalLessons : 0;
  const progress = completed ? 100 : Math.min(95, Math.round(lessonPercent * 90 + (assessmentCount ? (passedAssessments / assessmentCount) * 10 : 10)));
  const timing = dateStatus(row.due_at, completed, progress);
  return {
    id: row.id,
    path_id: row.path_id,
    title: row.path_title,
    description: row.path_description,
    category: row.path_category,
    user_id: row.user_id,
    user_name: row.full_name,
    user_email: row.email,
    user_role: row.role,
    user_job_title: row.job_title,
    team_id: row.team_id,
    team_name: row.team_name,
    assigned_by: row.assigned_by,
    due_at: row.due_at,
    mandatory: Boolean(row.mandatory),
    courses: courseSummary,
    total_lessons: totalLessons,
    completed_lessons: completedLessons,
    total_assessments: assessmentCount,
    passed_assessments: passedAssessments,
    progress,
    completed,
    status: timing.status,
    days_left: timing.daysLeft,
    score_average: scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null,
  };
}

async function assignmentRows(db, companyId, options = {}) {
  let sql = `
    SELECT a.id, a.path_id, a.user_id, a.assigned_by, a.rule_id, a.due_at, a.mandatory,
           p.title AS path_title, p.description AS path_description, p.category AS path_category,
           u.full_name, u.email, u.role, u.job_title, u.team_id, t.name AS team_name
    FROM assignments a
    JOIN learning_paths p ON p.id=a.path_id
    JOIN users u ON u.id=a.user_id
    LEFT JOIN teams t ON t.id=u.team_id
    WHERE u.company_id=? AND u.status='active'
  `;
  const params = [companyId];
  if (options.userId) { sql += ' AND a.user_id=?'; params.push(options.userId); }
  if (options.teamId) { sql += ' AND u.team_id=?'; params.push(options.teamId); }
  if (options.role) { sql += ' AND u.role=?'; params.push(options.role); }
  if (options.employeeOnly) sql += " AND u.role='employee'";
  sql += ' ORDER BY a.due_at ASC, p.title ASC';
  const rows = await all(db, sql, ...params);
  const result = [];
  for (const row of rows) result.push(await buildAssignment(db, row));
  return result;
}

async function finishAssignmentIfReady(db, assignmentId) {
  const row = await one(db, `
    SELECT a.id, a.path_id, a.user_id, a.assigned_by, a.rule_id, a.due_at, a.mandatory,
           p.title AS path_title, p.description AS path_description, p.category AS path_category,
           u.full_name, u.email, u.role, u.job_title, u.team_id, t.name AS team_name
    FROM assignments a JOIN learning_paths p ON p.id=a.path_id JOIN users u ON u.id=a.user_id
    LEFT JOIN teams t ON t.id=u.team_id WHERE a.id=?
  `, assignmentId);
  if (!row) return null;
  const progress = await buildAssignment(db, row);
  if (!progress.completed) return null;
  const existing = await one(db, 'SELECT id FROM certificates WHERE assignment_id=?', assignmentId);
  if (existing) return existing.id;
  const average = progress.score_average ?? 100;
  const code = `PRA-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const certificateId = `certificate-${crypto.randomUUID()}`;
  await db.prepare(`INSERT OR IGNORE INTO certificates (id, assignment_id, user_id, certificate_code, final_score) VALUES (?, ?, ?, ?, ?)`)
    .bind(certificateId, assignmentId, row.user_id, code, average).run();
  await db.prepare(`INSERT OR IGNORE INTO notifications (id, user_id, title, body, kind) VALUES (?, ?, ?, ?, 'success')`)
    .bind(`notification-${crypto.randomUUID()}`, row.user_id, 'Certificado disponível', `Você concluiu ${row.path_title} e já pode consultar seu certificado.`).run();
  return certificateId;
}

function requireRole(user, roles) {
  return user && roles.includes(user.role);
}

function safePublicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    role: user.role,
    job_title: user.job_title,
    team_id: user.team_id,
    team_name: user.team_name || null,
    avatar_color: user.avatar_color,
  };
}

async function getUserById(db, id) {
  return one(db, `
    SELECT u.id, u.company_id, u.team_id, u.manager_id, u.full_name, u.email, u.role, u.job_title, u.avatar_color,
           t.name AS team_name, c.name AS company_name
    FROM users u LEFT JOIN teams t ON t.id=u.team_id JOIN companies c ON c.id=u.company_id
    WHERE u.id=? AND u.status='active'
  `, id);
}

function visiblePage(user) {
  const name = user.full_name.split(' ')[0];
  return { name, user: safePublicUser(user), company_name: user.company_name };
}

async function loadCourse(db, courseId, assignmentId) {
  const course = await one(db, 'SELECT id, title, description, category, duration_minutes, level, image_key FROM courses WHERE id=? AND active=1', courseId);
  if (!course) return null;
  const modules = await all(db, 'SELECT id, title, description, position FROM course_modules WHERE course_id=? ORDER BY position', courseId);
  const resultModules = [];
  for (const module of modules) {
    const lessons = await all(db, `
      SELECT l.id, l.title, l.kind, l.body, l.video_asset, l.material_title, l.material_body, l.duration_minutes, l.position,
             CASE WHEN lp.lesson_id IS NULL THEN 0 ELSE 1 END AS completed
      FROM lessons l LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.assignment_id=?
      WHERE l.module_id=? ORDER BY l.position
    `, assignmentId || '', module.id);
    resultModules.push({ ...module, lessons });
  }
  const assessment = await one(db, `
    SELECT a.id, a.title, a.pass_mark, a.max_attempts,
           (SELECT COUNT(*) FROM assessment_attempts aa WHERE aa.assignment_id=? AND aa.assessment_id=a.id) AS attempts_used,
           (SELECT aa.score FROM assessment_attempts aa WHERE aa.assignment_id=? AND aa.assessment_id=a.id ORDER BY aa.created_at DESC LIMIT 1) AS latest_score,
           (SELECT aa.passed FROM assessment_attempts aa WHERE aa.assignment_id=? AND aa.assessment_id=a.id ORDER BY aa.created_at DESC LIMIT 1) AS passed
    FROM assessments a WHERE a.course_id=?
  `, assignmentId || '', assignmentId || '', assignmentId || '', courseId);
  let latestAttempt = null;
  if (assessment && Number(assessment.attempts_used) > 0) {
    latestAttempt = await one(db, `SELECT score, passed, created_at FROM assessment_attempts WHERE assignment_id=? AND assessment_id=? ORDER BY created_at DESC LIMIT 1`, assignmentId, assessment.id);
  }
  const questions = assessment ? await all(db, `
    SELECT id, prompt, options_json, explanation, lesson_id, position
    FROM assessment_questions WHERE assessment_id=? ORDER BY position
  `, assessment.id) : [];
  const flatLessons = resultModules.flatMap((module) => module.lessons);
  return {
    ...course,
    modules: resultModules,
    total_lessons: flatLessons.length,
    completed_lessons: flatLessons.filter((lesson) => lesson.completed).length,
    assessment: assessment ? { ...assessment, latest_attempt: latestAttempt, questions: questions.map((question) => ({ ...question, options: JSON.parse(question.options_json) })) } : null,
  };
}

async function courseAssignment(db, user, courseId, preferredAssignmentId = null) {
  let row;
  if (preferredAssignmentId) {
    row = await one(db, `
      SELECT a.id, a.path_id, a.user_id, a.due_at, a.mandatory
      FROM assignments a JOIN learning_path_courses lpc ON lpc.path_id=a.path_id
      WHERE a.id=? AND a.user_id=? AND lpc.course_id=?
    `, preferredAssignmentId, user.id, courseId);
  } else {
    row = await one(db, `
      SELECT a.id, a.path_id, a.user_id, a.due_at, a.mandatory
      FROM assignments a JOIN learning_path_courses lpc ON lpc.path_id=a.path_id
      WHERE a.user_id=? AND lpc.course_id=? ORDER BY a.due_at ASC LIMIT 1
    `, user.id, courseId);
  }
  return row || null;
}

async function reportRows(db, user, filters = {}) {
  const options = { employeeOnly: true };
  if (user.role === 'manager') options.teamId = user.team_id;
  if (filters.team_id && user.role === 'admin') options.teamId = filters.team_id;
  const rows = await assignmentRows(db, user.company_id, options);
  return rows.filter((row) => {
    if (filters.status && row.status !== filters.status) return false;
    if (filters.mandatory === '1' && !row.mandatory) return false;
    if (filters.mandatory === '0' && row.mandatory) return false;
    if (filters.query) {
      const query = filters.query.toLowerCase();
      if (![row.user_name, row.title, row.team_name, row.user_job_title].some((value) => String(value || '').toLowerCase().includes(query))) return false;
    }
    return true;
  });
}

function csvCell(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

async function router(request, env) {
  const { pathname, searchParams } = new URL(request.url);
  const method = request.method.toUpperCase();
  const db = env.DB;
  if (!db) return json({ error: 'Banco D1 não está conectado.' }, 503);

  if (pathname === '/api/health' && method === 'GET') {
    const row = await one(db, 'SELECT COUNT(*) AS count FROM companies');
    return json({ ok: true, service: 'praticario-api', database: row?.count > 0 ? 'connected' : 'empty', demo: true });
  }

  if (pathname === '/api/demo/users' && method === 'GET') {
    const users = await all(db, `
      SELECT u.id, u.full_name, u.role, u.job_title, u.team_id, u.avatar_color, t.name AS team_name
      FROM users u LEFT JOIN teams t ON t.id=u.team_id WHERE u.status='active'
      ORDER BY CASE u.role WHEN 'employee' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, u.full_name
    `);
    return json({ users: users.map(safePublicUser), company_name: (await one(db, 'SELECT name FROM companies LIMIT 1'))?.name || 'Empresa demonstrativa' });
  }

  if (pathname === '/api/demo/login' && method === 'POST') {
    const body = await bodyJson(request);
    const user = await getUserById(db, body.user_id);
    if (!user) return json({ error: 'Perfil de demonstração não encontrado.' }, 404);
    if (!env.DEMO_JWT_SECRET) return json({ error: 'A chave de sessão da API ainda não foi configurada.' }, 503);
    const token = await tokenFor(user, env.DEMO_JWT_SECRET);
    return json({ token, user: safePublicUser(user), company_name: user.company_name, demo: true });
  }

  if (pathname === '/api/demo/logout' && method === 'POST') return json({ ok: true, demo: true });

  const user = await authenticate(request, db, env.DEMO_JWT_SECRET);
  if (!user) return json({ error: 'Sessão demonstrativa inválida ou expirada.' }, 401);

  if (pathname === '/api/me' && method === 'GET') return json(visiblePage(user));

  if (pathname === '/api/dashboard' && method === 'GET') {
    if (user.role === 'employee') {
      const assignments = await assignmentRows(db, user.company_id, { userId: user.id });
      const completed = assignments.filter((item) => item.completed).length;
      const dueSoon = assignments.filter((item) => item.status === 'due_soon').length;
      const overdue = assignments.filter((item) => item.status === 'overdue').length;
      const next = assignments.filter((item) => !item.completed).sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)))[0] || null;
      return json({ role: 'employee', assignments, summary: { total: assignments.length, completed, due_soon: dueSoon, overdue, average_progress: assignments.length ? Math.round(assignments.reduce((sum, a) => sum + a.progress, 0) / assignments.length) : 0 }, next, company_name: user.company_name });
    }
    if (user.role === 'manager') {
      const teamAssignments = await assignmentRows(db, user.company_id, { teamId: user.team_id, employeeOnly: true });
      const ownAssignments = await assignmentRows(db, user.company_id, { userId: user.id });
      const members = await all(db, `SELECT id, full_name, job_title, avatar_color FROM users WHERE team_id=? AND role='employee' AND status='active' ORDER BY full_name`, user.team_id);
      const total = teamAssignments.length;
      return json({
        role: 'manager', team_name: user.team_name, members,
        team_assignments: teamAssignments, own_assignments: ownAssignments,
        summary: {
          members: members.length,
          assigned: total,
          completion_rate: total ? Math.round((teamAssignments.filter((item) => item.completed).length / total) * 100) : 0,
          overdue: teamAssignments.filter((item) => item.status === 'overdue').length,
          due_soon: teamAssignments.filter((item) => item.status === 'due_soon').length,
          average_progress: total ? Math.round(teamAssignments.reduce((sum, item) => sum + item.progress, 0) / total) : 0,
        }, company_name: user.company_name,
      });
    }
    const allAssignments = await assignmentRows(db, user.company_id, { employeeOnly: true });
    const activePaths = await one(db, `SELECT COUNT(*) AS count FROM learning_paths WHERE company_id=? AND status='active'`, user.company_id);
    const people = await one(db, `SELECT COUNT(*) AS count FROM users WHERE company_id=? AND role='employee' AND status='active'`, user.company_id);
    const total = allAssignments.length;
    return json({
      role: 'admin', assignments: allAssignments,
      summary: {
        employees: people?.count || 0,
        paths: activePaths?.count || 0,
        assigned: total,
        completed: allAssignments.filter((item) => item.completed).length,
        completion_rate: total ? Math.round((allAssignments.filter((item) => item.completed).length / total) * 100) : 0,
        overdue: allAssignments.filter((item) => item.status === 'overdue').length,
        due_soon: allAssignments.filter((item) => item.status === 'due_soon').length,
      }, company_name: user.company_name,
    });
  }

  if (pathname === '/api/alerts' && method === 'GET') {
    let rows = await all(db, 'SELECT id, title, body, kind, read_at, created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 20', user.id);
    if (user.role === 'manager') {
      const teamAssignments = await assignmentRows(db, user.company_id, { teamId: user.team_id, employeeOnly: true });
      const attention = teamAssignments.filter((item) => ['overdue', 'due_soon'].includes(item.status)).slice(0, 5).map((item) => ({
        id: `dynamic-${item.id}`, title: item.status === 'overdue' ? 'Pendência na equipe' : 'Prazo se aproximando',
        body: `${item.user_name} · ${item.title}`, kind: item.status === 'overdue' ? 'danger' : 'warning', read_at: null, created_at: item.due_at,
      }));
      rows = [...attention, ...rows];
    }
    if (user.role === 'admin') {
      const overdue = (await assignmentRows(db, user.company_id, { employeeOnly: true })).filter((item) => item.status === 'overdue').slice(0, 4).map((item) => ({
        id: `dynamic-${item.id}`, title: 'Treinamento em atraso', body: `${item.user_name} · ${item.title}`, kind: 'danger', read_at: null, created_at: item.due_at,
      }));
      rows = [...overdue, ...rows];
    }
    return json({ alerts: rows });
  }

  const alertReadMatch = pathname.match(/^\/api\/alerts\/([^/]+)\/read$/);
  if (alertReadMatch && method === 'PATCH') {
    await db.prepare('UPDATE notifications SET read_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?').bind(alertReadMatch[1], user.id).run();
    return json({ ok: true });
  }

  if (pathname === '/api/assignments' && method === 'GET') {
    if (user.role === 'employee') return json({ assignments: await assignmentRows(db, user.company_id, { userId: user.id }) });
    if (user.role === 'manager') return json({ assignments: await assignmentRows(db, user.company_id, { userId: user.id }), team_assignments: await assignmentRows(db, user.company_id, { teamId: user.team_id, employeeOnly: true }) });
    return json({ assignments: await assignmentRows(db, user.company_id, { employeeOnly: true }) });
  }

  const courseMatch = pathname.match(/^\/api\/courses\/([^/]+)$/);
  if (courseMatch && method === 'GET') {
    const courseId = courseMatch[1];
    const assignment = user.role === 'admin' ? { id: searchParams.get('assignment_id') || '' } : await courseAssignment(db, user, courseId, searchParams.get('assignment_id'));
    if (!assignment && user.role !== 'admin') return json({ error: 'Este curso ainda não está atribuído a este perfil.' }, 403);
    const course = await loadCourse(db, courseId, assignment?.id || '');
    if (!course) return json({ error: 'Curso não encontrado.' }, 404);
    return json({ course, assignment_id: assignment?.id || null });
  }

  const lessonCompleteMatch = pathname.match(/^\/api\/lessons\/([^/]+)\/complete$/);
  if (lessonCompleteMatch && method === 'POST') {
    const lessonId = lessonCompleteMatch[1];
    const body = await bodyJson(request);
    const lesson = await one(db, `SELECT l.id, m.course_id FROM lessons l JOIN course_modules m ON m.id=l.module_id WHERE l.id=?`, lessonId);
    if (!lesson) return json({ error: 'Aula não encontrada.' }, 404);
    let assignment;
    if (user.role === 'admin') assignment = body.assignment_id ? await one(db, 'SELECT id, user_id FROM assignments WHERE id=?', body.assignment_id) : null;
    else assignment = await courseAssignment(db, user, lesson.course_id, body.assignment_id || null);
    if (!assignment) return json({ error: 'A aula não pertence a uma trilha atribuída a este perfil.' }, 403);
    const targetUser = user.role === 'admin' ? assignment.user_id : user.id;
    await db.prepare('INSERT OR IGNORE INTO lesson_progress (assignment_id, user_id, lesson_id) VALUES (?, ?, ?)').bind(assignment.id, targetUser, lessonId).run();
    const certificateId = await finishAssignmentIfReady(db, assignment.id);
    return json({ ok: true, certificate_id: certificateId });
  }

  const assessmentMatch = pathname.match(/^\/api\/assessments\/([^/]+)\/submit$/);
  if (assessmentMatch && method === 'POST') {
    const assessmentId = assessmentMatch[1];
    const body = await bodyJson(request);
    const assessment = await one(db, 'SELECT id, course_id, title, pass_mark, max_attempts FROM assessments WHERE id=?', assessmentId);
    if (!assessment) return json({ error: 'Avaliação não encontrada.' }, 404);
    const assignment = user.role === 'admin'
      ? await one(db, 'SELECT a.id, a.user_id FROM assignments a JOIN learning_path_courses lpc ON lpc.path_id=a.path_id WHERE a.id=? AND lpc.course_id=?', body.assignment_id, assessment.course_id)
      : await courseAssignment(db, user, assessment.course_id, body.assignment_id || null);
    if (!assignment) return json({ error: 'Esta avaliação não pertence a uma trilha atribuída.' }, 403);
    const targetUser = user.role === 'admin' ? assignment.user_id : user.id;
    const attempts = await one(db, 'SELECT COUNT(*) AS count FROM assessment_attempts WHERE assignment_id=? AND assessment_id=?', assignment.id, assessmentId);
    if ((attempts?.count || 0) >= assessment.max_attempts) return json({ error: 'Limite de tentativas atingido. Revise o material e fale com a liderança.' }, 409);
    const questions = await all(db, 'SELECT id, prompt, options_json, answer_index, explanation, lesson_id FROM assessment_questions WHERE assessment_id=? ORDER BY position', assessmentId);
    if (!questions.length) return json({ error: 'Esta avaliação ainda não possui questões.' }, 409);
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const correct = questions.filter((question, index) => Number(answers[index]) === question.answer_index).length;
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= assessment.pass_mark;
    const attemptId = `attempt-${crypto.randomUUID()}`;
    await db.prepare('INSERT INTO assessment_attempts (id, assignment_id, user_id, assessment_id, score, passed, answers_json) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(attemptId, assignment.id, targetUser, assessmentId, score, passed ? 1 : 0, JSON.stringify(answers)).run();
    const review = questions.map((question, index) => ({
      id: question.id,
      correct: Number(answers[index]) === question.answer_index,
      correct_index: question.answer_index,
      explanation: question.explanation,
      lesson_id: question.lesson_id,
    }));
    const certificateId = await finishAssignmentIfReady(db, assignment.id);
    return json({ score, passed, pass_mark: assessment.pass_mark, attempts_used: Number(attempts?.count || 0) + 1, attempts_remaining: Math.max(0, assessment.max_attempts - Number(attempts?.count || 0) - 1), review, certificate_id: certificateId });
  }

  if (pathname === '/api/tracks' && method === 'GET') {
    const tracks = await all(db, `
      SELECT p.id, p.title, p.description, p.category, p.mandatory, p.status,
             COUNT(DISTINCT lpc.course_id) AS course_count, COUNT(DISTINCT a.id) AS assigned_count
      FROM learning_paths p LEFT JOIN learning_path_courses lpc ON lpc.path_id=p.id
      LEFT JOIN assignments a ON a.path_id=p.id WHERE p.company_id=? AND p.status!='archived'
      GROUP BY p.id ORDER BY p.created_at DESC
    `, user.company_id);
    const result = [];
    for (const track of tracks) {
      const courses = await all(db, 'SELECT c.id, c.title, c.image_key FROM learning_path_courses lpc JOIN courses c ON c.id=lpc.course_id WHERE lpc.path_id=? ORDER BY lpc.position', track.id);
      const currentAssignments = await assignmentRows(db, user.company_id, { employeeOnly: true });
      const inTrack = currentAssignments.filter((row) => row.path_id === track.id);
      result.push({ ...track, mandatory: Boolean(track.mandatory), courses, completion_rate: inTrack.length ? Math.round((inTrack.filter((row) => row.completed).length / inTrack.length) * 100) : 0 });
    }
    return json({ tracks: result });
  }

  if (pathname === '/api/admin/overview' && method === 'GET') {
    if (!requireRole(user, ['admin'])) return json({ error: 'Apenas administração pode acessar este resumo.' }, 403);
    const allAssignments = await assignmentRows(db, user.company_id, { employeeOnly: true });
    return json({ assignments: allAssignments, summary: {
      employees: (await one(db, "SELECT COUNT(*) AS count FROM users WHERE company_id=? AND role='employee' AND status='active'", user.company_id))?.count || 0,
      teams: (await one(db, 'SELECT COUNT(*) AS count FROM teams WHERE company_id=?', user.company_id))?.count || 0,
      active_paths: (await one(db, "SELECT COUNT(*) AS count FROM learning_paths WHERE company_id=? AND status='active'", user.company_id))?.count || 0,
      total: allAssignments.length,
      completed: allAssignments.filter((item) => item.completed).length,
      completion_rate: allAssignments.length ? Math.round((allAssignments.filter((item) => item.completed).length / allAssignments.length) * 100) : 0,
      overdue: allAssignments.filter((item) => item.status === 'overdue').length,
      due_soon: allAssignments.filter((item) => item.status === 'due_soon').length,
    } });
  }

  if (pathname === '/api/admin/catalog' && method === 'GET') {
    if (!requireRole(user, ['admin'])) return json({ error: 'Apenas administração pode acessar o catálogo.' }, 403);
    const courses = await all(db, `
      SELECT c.id, c.title, c.description, c.category, c.duration_minutes, c.level, c.image_key, c.active,
             COUNT(DISTINCT l.id) AS lesson_count
      FROM courses c LEFT JOIN course_modules m ON m.course_id=c.id LEFT JOIN lessons l ON l.module_id=m.id
      WHERE c.company_id=? GROUP BY c.id ORDER BY c.created_at DESC
    `, user.company_id);
    const teams = await all(db, `SELECT t.id, t.name, t.description, t.color, COUNT(u.id) AS people_count FROM teams t LEFT JOIN users u ON u.team_id=t.id AND u.status='active' WHERE t.company_id=? GROUP BY t.id ORDER BY t.name`, user.company_id);
    const people = await all(db, `SELECT u.id, u.full_name, u.email, u.role, u.job_title, u.team_id, u.avatar_color, t.name AS team_name FROM users u LEFT JOIN teams t ON t.id=u.team_id WHERE u.company_id=? AND u.status='active' ORDER BY u.full_name`, user.company_id);
    return json({ courses, teams, people: people.map((person) => ({ ...person, role_label: person.role === 'admin' ? 'Administrador' : person.role === 'manager' ? 'Gestor' : 'Colaborador' })) });
  }

  if (pathname === '/api/admin/tracks' && method === 'POST') {
    if (!requireRole(user, ['admin'])) return json({ error: 'Apenas administração pode criar trilhas.' }, 403);
    const body = await bodyJson(request);
    const title = String(body.title || '').trim();
    const courses = Array.isArray(body.course_ids) ? [...new Set(body.course_ids.map(String))] : [];
    if (title.length < 3 || !courses.length) return json({ error: 'Informe um nome e pelo menos um curso para a trilha.' }, 400);
    const existing = await all(db, `SELECT id FROM courses WHERE company_id=? AND id IN (${courses.map(() => '?').join(',')}) AND active=1`, user.company_id, ...courses);
    if (existing.length !== courses.length) return json({ error: 'Um dos cursos selecionados não está disponível.' }, 400);
    const pathId = `path-${crypto.randomUUID()}`;
    await db.prepare('INSERT INTO learning_paths (id, company_id, title, description, category, mandatory, status, created_by) VALUES (?, ?, ?, ?, ?, ?, \'active\', ?)')
      .bind(pathId, user.company_id, title, String(body.description || ''), String(body.category || 'Desenvolvimento'), body.mandatory ? 1 : 0, user.id).run();
    for (let index = 0; index < courses.length; index += 1) {
      await db.prepare('INSERT INTO learning_path_courses (path_id, course_id, position) VALUES (?, ?, ?)').bind(pathId, courses[index], index + 1).run();
    }
    await db.prepare('INSERT INTO audit_events (id, actor_id, event_type, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(`event-${crypto.randomUUID()}`, user.id, 'create', 'learning_path', pathId, JSON.stringify({ title, course_count: courses.length })).run();
    return json({ path: { id: pathId, title, description: body.description || '', category: body.category || 'Desenvolvimento', mandatory: Boolean(body.mandatory), courses } }, 201);
  }

  if (pathname === '/api/assignments' && method === 'POST') {
    if (!requireRole(user, ['admin', 'manager'])) return json({ error: 'Este perfil não pode atribuir trilhas.' }, 403);
    const body = await bodyJson(request);
    const path = await one(db, "SELECT id, title FROM learning_paths WHERE id=? AND company_id=? AND status='active'", body.path_id, user.company_id);
    if (!path) return json({ error: 'Trilha não encontrada ou inativa.' }, 404);
    const targetType = String(body.target_type || '');
    if (!['team', 'job_title', 'person'].includes(targetType)) return json({ error: 'Tipo de atribuição inválido.' }, 400);
    const targetId = String(body.target_id || '');
    let eligible;
    let targetLabel = '';
    if (targetType === 'team') {
      const team = await one(db, 'SELECT id, name FROM teams WHERE id=? AND company_id=?', targetId, user.company_id);
      if (!team) return json({ error: 'Equipe não encontrada.' }, 404);
      if (user.role === 'manager' && user.team_id !== team.id) return json({ error: 'Gestores só podem atribuir trilhas à própria equipe.' }, 403);
      targetLabel = team.name;
      eligible = await all(db, "SELECT id FROM users WHERE company_id=? AND team_id=? AND role='employee' AND status='active'", user.company_id, team.id);
    } else if (targetType === 'job_title') {
      if (user.role === 'manager') return json({ error: 'Gestores podem atribuir trilhas à própria equipe, não a funções de outras equipes.' }, 403);
      const job = await one(db, "SELECT job_title FROM users WHERE company_id=? AND job_title=? AND role='employee' AND status='active' LIMIT 1", user.company_id, targetId);
      if (!job) return json({ error: 'Função não encontrada.' }, 404);
      targetLabel = job.job_title;
      eligible = await all(db, "SELECT id FROM users WHERE company_id=? AND job_title=? AND role='employee' AND status='active'", user.company_id, targetId);
    } else {
      const person = await one(db, "SELECT id, full_name, team_id FROM users WHERE id=? AND company_id=? AND role='employee' AND status='active'", targetId, user.company_id);
      if (!person) return json({ error: 'Colaborador não encontrado.' }, 404);
      if (user.role === 'manager' && user.team_id !== person.team_id) return json({ error: 'Gestores só podem atribuir a colaboradores da própria equipe.' }, 403);
      targetLabel = person.full_name;
      eligible = [{ id: person.id }];
    }
    if (!eligible.length) return json({ error: 'Não há colaboradores ativos nessa seleção.' }, 400);
    const dueDays = Math.max(1, Math.min(180, Number(body.due_days) || 14));
    const mandatory = Boolean(body.mandatory) ? 1 : 0;
    const ruleId = `rule-${crypto.randomUUID()}`;
    await db.prepare('INSERT INTO assignment_rules (id, path_id, target_type, target_id, target_label, due_days, mandatory, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(ruleId, path.id, targetType, targetId, targetLabel, dueDays, mandatory, user.id).run();
    let created = 0;
    for (const person of eligible) {
      const assignmentId = `assignment-${crypto.randomUUID()}`;
      await db.prepare(`
        INSERT INTO assignments (id, path_id, user_id, assigned_by, rule_id, due_at, mandatory)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(path_id, user_id) DO UPDATE SET
          due_at=CASE WHEN excluded.due_at < assignments.due_at THEN excluded.due_at ELSE assignments.due_at END,
          mandatory=MAX(assignments.mandatory, excluded.mandatory), rule_id=excluded.rule_id
      `).bind(assignmentId, path.id, person.id, user.id, ruleId, dateAfter(dueDays), mandatory).run();
      created += 1;
    }
    await db.prepare('INSERT INTO audit_events (id, actor_id, event_type, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(`event-${crypto.randomUUID()}`, user.id, 'assign', 'learning_path', path.id, JSON.stringify({ target_type: targetType, target_label: targetLabel, assigned_count: created })).run();
    return json({ ok: true, path_title: path.title, target_label: targetLabel, assigned_count: created, due_at: dateAfter(dueDays), mandatory: Boolean(mandatory) }, 201);
  }

  if (pathname === '/api/admin/courses' && method === 'POST') {
    if (!requireRole(user, ['admin'])) return json({ error: 'Apenas administração pode criar cursos.' }, 403);
    const body = await bodyJson(request);
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const videoId = youtubeVideoId(body.youtube_url);
    if (title.length < 3 || description.length < 8) return json({ error: 'Informe um título e uma descrição completa.' }, 400);
    if (!videoId) return json({ error: 'Informe um link ou ID válido de vídeo do YouTube para a primeira aula.' }, 400);
    const courseId = `course-${crypto.randomUUID()}`;
    const moduleId = `module-${crypto.randomUUID()}`;
    const lessonId = `lesson-${crypto.randomUUID()}`;
    const duration = Math.max(5, Math.min(480, Number(body.duration_minutes) || 20));
    const imageKey = ['course-service', 'course-privacy', 'course-operations', 'course-leadership', 'course-onboarding', 'course-sales'].includes(body.image_key) ? body.image_key : 'course-onboarding';
    await db.prepare('INSERT INTO courses (id, company_id, title, description, category, duration_minutes, level, image_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(courseId, user.company_id, title, description, String(body.category || 'Desenvolvimento'), duration, String(body.level || 'Essencial'), imageKey).run();
    await db.prepare('INSERT INTO course_modules (id, course_id, title, description, position) VALUES (?, ?, ?, ?, 1)')
      .bind(moduleId, courseId, String(body.module_title || 'Aplicação prática'), 'Conceitos e aplicação na rotina de trabalho.').run();
    await db.prepare('INSERT INTO lessons (id, module_id, title, kind, body, video_asset, duration_minutes, position) VALUES (?, ?, ?, \'text\', ?, ?, ?, 1)')
      .bind(lessonId, moduleId, String(body.lesson_title || 'Conteúdo principal'), String(body.lesson_body || description), videoId, duration).run();
    if (body.assessment_required) {
      const assessmentId = `assessment-${crypto.randomUUID()}`;
      await db.prepare('INSERT INTO assessments (id, course_id, title, pass_mark, max_attempts) VALUES (?, ?, ?, 80, 3)')
        .bind(assessmentId, courseId, `Avaliação · ${title}`).run();
      const questions = [
        { prompt: 'Qual ação está mais alinhada ao objetivo deste curso?', options: [String(body.lesson_title || 'Aplicar a prática estudada'), 'Ignorar o procedimento', 'Compartilhar informação sem verificar o canal'], answer: 0 },
        { prompt: 'Quando surgir uma dúvida sobre a aplicação?', options: ['Consultar o material e buscar orientação', 'Improvisar sem registrar', 'Adiar sem comunicar'], answer: 0 },
        { prompt: 'Como saber se a prática funcionou?', options: ['Observar o resultado e registrar o próximo passo', 'Presumir que funcionou', 'Evitar conversar com a equipe'], answer: 0 },
      ];
      for (let index = 0; index < questions.length; index += 1) {
        const item = questions[index];
        await db.prepare('INSERT INTO assessment_questions (id, assessment_id, prompt, options_json, answer_index, explanation, lesson_id, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(`question-${crypto.randomUUID()}`, assessmentId, item.prompt, JSON.stringify(item.options), item.answer, 'Reveja o conteúdo do curso e aplique a orientação de forma verificável.', lessonId, index + 1).run();
      }
    }
    await db.prepare('INSERT INTO audit_events (id, actor_id, event_type, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(`event-${crypto.randomUUID()}`, user.id, 'create', 'course', courseId, JSON.stringify({ title })).run();
    return json({ course: { id: courseId, title, category: body.category || 'Desenvolvimento', image_key: imageKey } }, 201);
  }

  if (pathname === '/api/admin/teams' && method === 'POST') {
    if (!requireRole(user, ['admin'])) return json({ error: 'Apenas administração pode criar equipes.' }, 403);
    const body = await bodyJson(request);
    const name = String(body.name || '').trim();
    if (name.length < 2) return json({ error: 'Informe o nome da equipe.' }, 400);
    const id = `team-${crypto.randomUUID()}`;
    const color = String(body.color || '#E58A70');
    await db.prepare('INSERT INTO teams (id, company_id, name, description, color) VALUES (?, ?, ?, ?, ?)')
      .bind(id, user.company_id, name, String(body.description || ''), color).run();
    return json({ team: { id, name, description: body.description || '', color, people_count: 0 } }, 201);
  }

  if (pathname === '/api/admin/users' && method === 'POST') {
    if (!requireRole(user, ['admin'])) return json({ error: 'Apenas administração pode cadastrar colaboradores.' }, 403);
    const body = await bodyJson(request);
    const fullName = String(body.full_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const teamId = String(body.team_id || '');
    const jobTitle = String(body.job_title || '').trim();
    if (fullName.length < 3 || !email.includes('@') || jobTitle.length < 2) return json({ error: 'Revise nome, e-mail demonstrativo e função.' }, 400);
    const team = await one(db, 'SELECT id FROM teams WHERE id=? AND company_id=?', teamId, user.company_id);
    if (!team) return json({ error: 'Selecione uma equipe válida.' }, 400);
    const duplicate = await one(db, 'SELECT id FROM users WHERE email=?', email);
    if (duplicate) return json({ error: 'Já existe um perfil demonstrativo com esse e-mail.' }, 409);
    const id = `user-${crypto.randomUUID()}`;
    await db.prepare('INSERT INTO users (id, company_id, team_id, manager_id, full_name, email, role, job_title, avatar_color) VALUES (?, ?, ?, ?, ?, ?, \'employee\', ?, ?)')
      .bind(id, user.company_id, teamId, body.manager_id || null, fullName, email, jobTitle, String(body.avatar_color || '#A66F8D')).run();
    return json({ user: { id, full_name: fullName, email, role: 'employee', job_title: jobTitle, team_id: teamId } }, 201);
  }

  if (pathname === '/api/manager/team' && method === 'GET') {
    if (!requireRole(user, ['manager', 'admin'])) return json({ error: 'Este painel é exclusivo de gestores e administração.' }, 403);
    const teamId = user.role === 'manager' ? user.team_id : (searchParams.get('team_id') || '');
    if (!teamId) return json({ error: 'Selecione uma equipe para consultar.' }, 400);
    const team = await one(db, 'SELECT id, name, description, color FROM teams WHERE id=? AND company_id=?', teamId, user.company_id);
    if (!team) return json({ error: 'Equipe não encontrada.' }, 404);
    const people = await all(db, `SELECT id, full_name, job_title, avatar_color FROM users WHERE team_id=? AND role='employee' AND status='active' ORDER BY full_name`, teamId);
    const assignments = await assignmentRows(db, user.company_id, { teamId, employeeOnly: true });
    return json({ team, people, assignments, summary: {
      people: people.length,
      assigned: assignments.length,
      completion_rate: assignments.length ? Math.round((assignments.filter((item) => item.completed).length / assignments.length) * 100) : 0,
      overdue: assignments.filter((item) => item.status === 'overdue').length,
      due_soon: assignments.filter((item) => item.status === 'due_soon').length,
      average_progress: assignments.length ? Math.round(assignments.reduce((sum, item) => sum + item.progress, 0) / assignments.length) : 0,
    } });
  }

  if (pathname === '/api/reports' && method === 'GET') {
    if (!requireRole(user, ['manager', 'admin'])) return json({ error: 'Relatórios são exclusivos de gestores e administração.' }, 403);
    const items = await reportRows(db, user, {
      team_id: searchParams.get('team_id') || '',
      status: searchParams.get('status') || '',
      mandatory: searchParams.get('mandatory') || '',
      query: searchParams.get('query') || '',
    });
    const totals = {
      records: items.length,
      completed: items.filter((item) => item.completed).length,
      overdue: items.filter((item) => item.status === 'overdue').length,
      due_soon: items.filter((item) => item.status === 'due_soon').length,
      average_progress: items.length ? Math.round(items.reduce((sum, item) => sum + item.progress, 0) / items.length) : 0,
    };
    return json({ items, totals });
  }

  if (pathname === '/api/reports/export.csv' && method === 'GET') {
    if (!requireRole(user, ['manager', 'admin'])) return json({ error: 'Exportação exclusiva de gestores e administração.' }, 403);
    const items = await reportRows(db, user, {
      team_id: searchParams.get('team_id') || '',
      status: searchParams.get('status') || '',
      mandatory: searchParams.get('mandatory') || '',
      query: searchParams.get('query') || '',
    });
    const lines = [['Colaborador', 'Equipe', 'Função', 'Trilha', 'Obrigatório', 'Progresso', 'Status', 'Prazo', 'Nota média']];
    for (const item of items) lines.push([item.user_name, item.team_name, item.user_job_title, item.title, item.mandatory ? 'Sim' : 'Não', `${item.progress}%`, item.status, item.due_at, item.score_average === null ? '' : `${item.score_average}%`]);
    const csv = '\uFEFF' + lines.map((line) => line.map(csvCell).join(';')).join('\r\n');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="praticario-relatorio-demonstrativo.csv"' } });
  }

  if (pathname === '/api/certificates' && method === 'GET') {
    const assignmentRowsForUser = user.role === 'admin'
      ? await assignmentRows(db, user.company_id, {})
      : await assignmentRows(db, user.company_id, { userId: user.id });
    const completedIds = new Set(assignmentRowsForUser.filter((item) => item.completed).map((item) => item.id));
    const certificates = [];
    for (const assignmentId of completedIds) {
      const certificate = await one(db, `
        SELECT ce.id, ce.certificate_code, ce.final_score, ce.issued_at, p.title AS path_title, u.full_name, u.job_title, t.name AS team_name
        FROM certificates ce JOIN assignments a ON a.id=ce.assignment_id JOIN learning_paths p ON p.id=a.path_id
        JOIN users u ON u.id=ce.user_id LEFT JOIN teams t ON t.id=u.team_id WHERE ce.assignment_id=?
      `, assignmentId);
      if (certificate) certificates.push({ ...certificate, assignment_id: assignmentId });
    }
    return json({ certificates });
  }

  const certificateMatch = pathname.match(/^\/api\/certificates\/([^/]+)$/);
  if (certificateMatch && method === 'GET') {
    const certificate = await one(db, `
      SELECT ce.id, ce.assignment_id, ce.user_id, ce.certificate_code, ce.final_score, ce.issued_at,
             p.title AS path_title, u.full_name, u.job_title, t.name AS team_name, c.name AS company_name
      FROM certificates ce JOIN assignments a ON a.id=ce.assignment_id JOIN learning_paths p ON p.id=a.path_id
      JOIN users u ON u.id=ce.user_id LEFT JOIN teams t ON t.id=u.team_id JOIN companies c ON c.id=u.company_id
      WHERE ce.id=?
    `, certificateMatch[1]);
    if (!certificate || (user.role !== 'admin' && certificate.user_id !== user.id && !(user.role === 'manager' && certificate.team_name === user.team_name))) return json({ error: 'Certificado não disponível para este perfil.' }, 404);
    const assignment = await buildAssignment(db, await one(db, `
      SELECT a.id, a.path_id, a.user_id, a.assigned_by, a.rule_id, a.due_at, a.mandatory,
             p.title AS path_title, p.description AS path_description, p.category AS path_category,
             u.full_name, u.email, u.role, u.job_title, u.team_id, t.name AS team_name
      FROM assignments a JOIN learning_paths p ON p.id=a.path_id JOIN users u ON u.id=a.user_id LEFT JOIN teams t ON t.id=u.team_id WHERE a.id=?
    `, certificate.assignment_id));
    if (!assignment?.completed) return json({ error: 'O certificado só fica disponível após concluir aulas e avaliações obrigatórias.' }, 409);
    return json({ certificate });
  }

  if (pathname === '/api/lessons/material' && method === 'GET') {
    const lessonId = searchParams.get('lesson_id') || '';
    const lesson = await one(db, `
      SELECT l.id, l.material_title, l.material_body, m.course_id
      FROM lessons l JOIN course_modules m ON m.id=l.module_id WHERE l.id=?
    `, lessonId);
    if (!lesson) return json({ error: 'Material não encontrado.' }, 404);
    if (user.role !== 'admin' && !(await courseAssignment(db, user, lesson.course_id))) return json({ error: 'Material fora das trilhas atribuídas.' }, 403);
    const title = lesson.material_title || 'Material de apoio';
    const content = `${title}\n\n${lesson.material_body || 'Material demonstrativo.'}\n\nConteúdo fictício para demonstração do Praticário.`;
    return new Response(content, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="${lesson.id}-material.txt"` } });
  }

  return json({ error: 'Rota não encontrada.' }, 404);
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      const response = await router(request, env);
      return withCors(response, headers);
    } catch (error) {
      console.error('Praticário API error', error?.message || 'unknown');
      return withCors(json({ error: 'Não foi possível concluir esta operação. Tente novamente.' }, 500), headers);
    }
  },
};
