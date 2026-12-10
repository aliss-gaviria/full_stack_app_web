import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Check, CheckCircle2, ChevronRight, Circle, ClipboardList, FolderKanban, LayoutDashboard, Plus, Search, Sparkles, Trash2, Users, X } from 'lucide-react';

const people = [
  { id: 'sofia', name: 'Sofía Ramírez', email: 'sofia@lila.local', role: 'LEADER', label: 'Líder de proyecto' },
  { id: 'mateo', name: 'Mateo Torres', email: 'mateo@lila.local', role: 'MEMBER', label: 'Integrante' },
  { id: 'admin', name: 'Valentina Cruz', email: 'admin@lila.local', role: 'ADMIN', label: 'Administradora' },
];
const initialProjects = [
  { id: 'web', name: 'Rediseño del sitio web', client: 'Lila Studio', description: 'Una experiencia digital clara, cálida y accesible.', dueDate: '2026-12-22', members: ['sofia','mateo'], color: 'lavender' },
  { id: 'launch', name: 'Lanzamiento de marca', client: 'Casa Magnolia', description: 'Preparar los materiales para el lanzamiento de la nueva identidad.', dueDate: '2026-12-30', members: ['sofia','mateo'], color: 'peach' },
  { id: 'research', name: 'Investigación de usuarios', client: 'Lila Studio', description: 'Entrevistas y síntesis de hallazgos del producto.', dueDate: '2027-01-12', members: ['sofia'], color: 'sage' },
];
const initialTasks = [
  { id: 't1', projectId: 'web', title: 'Definir estructura de navegación', description: 'Validar las secciones principales del sitio.', assigneeId: 'sofia', dueDate: '2026-12-12', priority: 'Alta', done: true },
  { id: 't2', projectId: 'web', title: 'Diseñar la página de inicio', description: 'Crear una primera propuesta visual en tonos suaves.', assigneeId: 'mateo', dueDate: '2026-12-18', priority: 'Media', done: false },
  { id: 't3', projectId: 'web', title: 'Revisar versión móvil', description: 'Comprobar el diseño en pantallas pequeñas.', assigneeId: 'mateo', dueDate: '2026-12-21', priority: 'Baja', done: false },
  { id: 't4', projectId: 'launch', title: 'Preparar piezas para redes', description: 'Exportar formatos para las publicaciones de lanzamiento.', assigneeId: 'mateo', dueDate: '2026-12-20', priority: 'Alta', done: false },
  { id: 't5', projectId: 'launch', title: 'Aprobar guía de marca', description: 'Revisión final con el equipo.', assigneeId: 'sofia', dueDate: '2026-12-14', priority: 'Media', done: false },
  { id: 't6', projectId: 'research', title: 'Organizar entrevistas', description: 'Coordinar horarios con las personas participantes.', assigneeId: 'sofia', dueDate: '2027-01-05', priority: 'Media', done: false },
];
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const today = new Date().toISOString().slice(0, 10);
const dateLabel = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Sin fecha';
const person = id => people.find(item => item.id === id);

function App() {
  const [projects, setProjects] = useState(() => load('lila-demo-projects', initialProjects));
  const [tasks, setTasks] = useState(() => load('lila-demo-tasks', initialTasks));
  const [userId, setUserId] = useState(() => load('lila-demo-user', 'sofia'));
  const [selected, setSelected] = useState(null);
  const [screen, setScreen] = useState('home');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState('');
  const user = person(userId);
  const manager = user.role === 'ADMIN' || user.role === 'LEADER';

  useEffect(() => localStorage.setItem('lila-demo-projects', JSON.stringify(projects)), [projects]);
  useEffect(() => localStorage.setItem('lila-demo-tasks', JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem('lila-demo-user', JSON.stringify(userId)), [userId]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 2600); return () => clearTimeout(timer); }, [notice]);

  const visibleProjects = useMemo(() => projects.filter(p => (user.role === 'ADMIN' || p.members.includes(userId)) && `${p.name} ${p.client} ${p.description}`.toLowerCase().includes(query.toLowerCase())), [projects, userId, user.role, query]);
  const projectTasks = useMemo(() => selected ? tasks.filter(t => t.projectId === selected.id && (manager || t.assigneeId === userId)).filter(t => (!query || `${t.title} ${t.description}`.toLowerCase().includes(query.toLowerCase())) && (status === 'all' || (status === 'done' ? t.done : !t.done)) && (priority === 'all' || t.priority === priority)) : [], [selected, tasks, manager, userId, query, status, priority]);
  const completion = p => { const rows = tasks.filter(t => t.projectId === p.id); return rows.length ? Math.round(rows.filter(t => t.done).length / rows.length * 100) : 0; };
  const openProject = p => { setSelected(p); setScreen('project'); setQuery(''); setStatus('all'); setPriority('all'); };
  const goHome = () => { setSelected(null); setScreen('home'); setQuery(''); };
  const toggleTask = id => { setTasks(rows => rows.map(t => t.id === id ? { ...t, done: !t.done } : t)); setNotice('Estado de la tarea guardado en este navegador'); };
  const removeProject = p => { if (!window.confirm(`¿Eliminar el proyecto «${p.name}» y sus tareas?`)) return; setProjects(rows => rows.filter(item => item.id !== p.id)); setTasks(rows => rows.filter(item => item.projectId !== p.id)); goHome(); setNotice('Proyecto eliminado'); };
  const removeTask = id => { setTasks(rows => rows.filter(t => t.id !== id)); setNotice('Tarea eliminada'); };

  const saveForm = event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    if (modal.kind === 'project') {
      if (modal.item) { setProjects(rows => rows.map(p => p.id === modal.item.id ? { ...p, ...data } : p)); if (selected?.id === modal.item.id) setSelected(p => ({ ...p, ...data })); }
      else setProjects(rows => [{ id: crypto.randomUUID(), ...data, members: [userId, 'mateo'].filter((id, i, arr) => arr.indexOf(id) === i), color: ['lavender','peach','sage'][rows.length % 3] }, ...rows]);
      setNotice(modal.item ? 'Proyecto actualizado' : 'Proyecto creado');
    } else {
      const payload = { ...data, title: data.name, assigneeId: data.assigneeId || userId, done: modal.item?.done || false, projectId: selected.id };
      if (modal.item) setTasks(rows => rows.map(t => t.id === modal.item.id ? { ...t, ...payload } : t));
      else setTasks(rows => [{ id: crypto.randomUUID(), ...payload }, ...rows]);
      setNotice(modal.item ? 'Tarea actualizada' : 'Tarea creada');
    }
    setModal(null);
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><FolderKanban size={19}/></span><span>lila<span className="brand-dot">.</span></span></div>
      <div className="workspace-switch"><span className="workspace-avatar">✿</span><span className="workspace-copy"><b>Mi espacio</b><small>Proyectos en equipo</small></span></div>
      <div className="side-label">NAVEGACIÓN</div>
      <nav><button className={`nav-item ${screen === 'home' ? 'active' : ''}`} onClick={goHome}><LayoutDashboard size={17}/><span>Inicio</span></button><button className={`nav-item ${screen === 'projects' ? 'active' : ''}`} onClick={() => { setScreen('projects'); setSelected(null); }}><FolderKanban size={17}/><span>Proyectos</span><small>{visibleProjects.length}</small></button></nav>
      <div className="side-label project-label">MIS PROYECTOS {manager && <button title="Crear proyecto" onClick={() => setModal({ kind: 'project' })}><Plus size={15}/></button>}</div>
      <div className="project-nav">{visibleProjects.map(p => <button key={p.id} onClick={() => openProject(p)} className={`project-nav-item ${selected?.id === p.id ? 'chosen' : ''}`}><i className={`project-dot ${p.color}`}/><span>{p.name}</span></button>)}</div>
      <div className="sidebar-bottom"><div className="upgrade-card"><Sparkles size={17}/><b>Un paso a la vez</b><p>Organiza tus ideas con calma.</p></div><div className="profile"><span className="avatar lilac">{user.name.split(' ').map(x => x[0]).slice(0,2).join('')}</span><span><b>{user.name}</b><small>{user.label}</small></span></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumb">Espacio de trabajo <ChevronRight size={14}/><b>{selected?.name || (screen === 'projects' ? 'Proyectos' : 'Inicio')}</b></div><div className="top-actions"><label className="searchbox"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar proyectos o tareas"/></label><span className="top-divider"/><span className="role-label">Vista de demostración</span><select className="role-select" aria-label="Cambiar perfil" value={userId} onChange={e => { setUserId(e.target.value); goHome(); }}><option value="sofia">Sofía · Líder</option><option value="mateo">Mateo · Integrante</option><option value="admin">Valentina · Admin</option></select></div></header>
      <div className="page-content">
        {screen !== 'project' ? <>
          <div className="welcome-row"><div><span className="eyebrow">{screen === 'projects' ? 'TU ESPACIO DE TRABAJO' : 'MI ESPACIO DE TRABAJO'}</span><h1>{screen === 'projects' ? 'Mis proyectos' : `Hola, ${user.name.split(' ')[0]} ✿`}</h1><p className="subtitle">{manager ? 'Organiza el trabajo de tu equipo, proyecto por proyecto.' : 'Tus proyectos y tareas están organizados en un solo lugar.'}</p></div>{manager && <button className="primary-button" onClick={() => setModal({ kind: 'project' })}><Plus size={16}/> Nuevo proyecto</button>}</div>
          {screen === 'home' && <section className="stats-grid"><article className="stat-card"><span className="stat-icon lavender"><FolderKanban size={17}/></span><span className="stat-label">Mis proyectos</span><b>{visibleProjects.length}</b><small>En los que participas</small></article><article className="stat-card"><span className="stat-icon peach"><ClipboardList size={17}/></span><span className="stat-label">Tareas pendientes</span><b>{tasks.filter(t => visibleProjects.some(p => p.id === t.projectId) && !t.done && (manager || t.assigneeId === userId)).length}</b><small>{manager ? 'Del equipo' : 'Asignadas a ti'}</small></article><article className="stat-card"><span className="stat-icon sage"><CheckCircle2 size={17}/></span><span className="stat-label">Tareas completadas</span><b>{tasks.filter(t => visibleProjects.some(p => p.id === t.projectId) && t.done && (manager || t.assigneeId === userId)).length}</b><small>Avance registrado</small></article></section>}
          <div className="section-heading"><div><h2>{screen === 'home' ? 'Continúa con tus proyectos' : 'Todos tus proyectos'}</h2><p>Selecciona un proyecto para consultar su avance y sus tareas.</p></div><span className="soft-count">{visibleProjects.length} proyectos</span></div>
          <div className="project-overview">{visibleProjects.map(p => { const count = tasks.filter(t => t.projectId === p.id && (manager || t.assigneeId === userId)).length; return <article className="project-card" key={p.id}><div className={`project-card-art ${p.color}`}><span className="art-flower">✿</span><span className="art-label">PROYECTO</span><button className="card-open" aria-label={`Abrir ${p.name}`} onClick={() => openProject(p)}><ChevronRight size={17}/></button></div><div className="project-card-content"><div className="project-card-title"><span className="eyebrow">{p.client || 'Proyecto'}</span>{manager && <button className="icon-button" title="Editar proyecto" onClick={() => setModal({ kind: 'project', item: p })}>Editar</button>}</div><h3>{p.name}</h3><p className="card-description">{p.description}</p><div className="project-card-meta"><span><CalendarDays size={13}/>{dateLabel(p.dueDate)}</span><span><Users size={13}/>{p.members.length} integrantes</span><span><ClipboardList size={13}/>{count} tareas</span></div><div className="progress-label"><span>Avance del proyecto</span><b>{completion(p)}%</b></div><div className="progress-track"><i style={{ width: `${completion(p)}%` }}/></div><button className="text-link" onClick={() => openProject(p)}>Ver proyecto <ChevronRight size={14}/></button></div></article>; })}</div>
          {!visibleProjects.length && <div className="empty-state"><FolderKanban size={27}/><h3>Aún no hay proyectos para mostrar</h3><p>{manager ? 'Crea un proyecto para empezar a organizar el trabajo.' : 'Cuando te agreguen a un proyecto, lo encontrarás aquí.'}</p></div>}
        </> : selected && <>
          <div className="project-detail-top"><button className="back-link" onClick={goHome}><ArrowLeft size={14}/> Volver a mis proyectos</button><div className="project-detail-heading"><div><span className="eyebrow">{selected.client || 'PROYECTO'}</span><h1>{selected.name}</h1><p className="subtitle">{selected.description}</p></div>{manager && <div className="detail-actions"><button className="secondary-button" onClick={() => setModal({ kind: 'project', item: selected })}>Editar proyecto</button><button className="danger-button" onClick={() => removeProject(selected)}><Trash2 size={14}/> Eliminar</button></div>}</div><div className="project-meta"><span><CalendarDays size={14}/> Fecha límite: {dateLabel(selected.dueDate)}</span><span><Users size={14}/> {selected.members.map(id => person(id)?.name.split(' ')[0]).join(', ')}</span><span className="member-count">{selected.members.length}</span></div></div>
          <div className="detail-progress card"><div><span>Avance del proyecto</span><b>{completion(selected)}%</b></div><div className="progress-track"><i style={{ width: `${completion(selected)}%` }}/></div></div>
          <div className="section-heading task-heading"><div><h2>Tareas del proyecto</h2><p>{manager ? 'Consulta y organiza el trabajo del equipo.' : 'Aquí aparecen las tareas que tienes asignadas en este proyecto.'}</p></div>{manager && <button className="primary-button" onClick={() => setModal({ kind: 'task' })}><Plus size={15}/> Nueva tarea</button>}</div>
          <div className="filter-row"><span>Filtrar:</span><select value={status} onChange={e => setStatus(e.target.value)}><option value="all">Todos los estados</option><option value="pending">Pendientes</option><option value="done">Completadas</option></select><select value={priority} onChange={e => setPriority(e.target.value)}><option value="all">Todas las prioridades</option><option>Alta</option><option>Media</option><option>Baja</option></select><span className="filter-total">{projectTasks.length} tareas</span></div>
          <div className="task-list">{projectTasks.map(task => <article className={`task-row ${task.done ? 'is-done' : ''}`} key={task.id}><button className={`task-check ${task.done ? 'checked' : ''}`} onClick={() => toggleTask(task.id)} title={task.done ? 'Marcar como pendiente' : 'Marcar como completada'}>{task.done ? <Check size={15}/> : <Circle size={17}/>}</button><div className="task-copy"><b>{task.title}</b><span>{task.description}</span></div><span className={`priority ${task.priority.toLowerCase()}`}><i/>{task.priority}</span><span className="task-assignee">{person(task.assigneeId)?.name.split(' ')[0]}</span><span className={`task-date ${task.dueDate < today && !task.done ? 'overdue-date' : ''}`}><CalendarDays size={13}/>{dateLabel(task.dueDate)}</span>{manager && <div className="task-row-actions"><button onClick={() => setModal({ kind: 'task', item: task })}>Editar</button><button className="danger-row" onClick={() => removeTask(task.id)} title="Eliminar tarea"><Trash2 size={14}/></button></div>}</article>)}{!projectTasks.length && <div className="empty-state compact"><ClipboardList size={23}/><h3>No hay tareas con estos filtros</h3><p>Cambia los filtros o la búsqueda para ver otras tareas.</p></div>}</div>
        </>}
      </div>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null); }}><section className="modal" role="dialog" aria-modal="true"><div className="modal-heading"><div><span className="eyebrow">{modal.kind === 'project' ? 'ORGANIZACIÓN' : 'PLANIFICACIÓN'}</span><h2>{modal.item ? 'Editar' : 'Crear'} {modal.kind === 'project' ? 'proyecto' : 'tarea'}</h2></div><button className="icon-button close-modal" onClick={() => setModal(null)} aria-label="Cerrar"><X size={18}/></button></div><form onSubmit={saveForm}><label className="field-label">{modal.kind === 'project' ? 'Nombre del proyecto' : 'Título de la tarea'}<input name="name" defaultValue={modal.item?.name || modal.item?.title || ''} placeholder={modal.kind === 'project' ? 'Ej. Campaña de primavera' : 'Ej. Preparar propuesta visual'} required minLength="3" maxLength="80"/></label>{modal.kind === 'project' ? <><label className="field-label">Cliente<input name="client" defaultValue={modal.item?.client || ''} placeholder="Nombre del cliente" required maxLength="60"/></label><label className="field-label">Descripción<textarea name="description" defaultValue={modal.item?.description || ''} placeholder="¿Cuál es el objetivo del proyecto?" rows="3" maxLength="240"/></label><label className="field-label">Fecha límite<input type="date" name="dueDate" defaultValue={modal.item?.dueDate || ''} min={today} required/></label></> : <><label className="field-label">Descripción<textarea name="description" defaultValue={modal.item?.description || ''} rows="2" maxLength="240"/></label><div className="form-grid"><label className="field-label">Asignar a<select name="assigneeId" defaultValue={modal.item?.assigneeId || 'mateo'}>{selected.members.map(id => <option value={id} key={id}>{person(id)?.name}</option>)}</select></label><label className="field-label">Prioridad<select name="priority" defaultValue={modal.item?.priority || 'Media'}><option>Alta</option><option>Media</option><option>Baja</option></select></label></div><label className="field-label">Fecha límite<input type="date" name="dueDate" defaultValue={modal.item?.dueDate || ''} min={today} required/></label></>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Cancelar</button><button className="primary-button">{modal.item ? 'Guardar cambios' : `Crear ${modal.kind === 'project' ? 'proyecto' : 'tarea'}`}</button></div></form></section></div>}
    {notice && <div className="toast"><span><Check size={14}/></span>{notice}</div>}
  </div>;
}

export default App;
