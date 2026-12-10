import 'dotenv/config';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';

const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://lila:lila_local_dev@localhost:5432/lila' });
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accountData = [
      ['admin@lila.local','Administradora Demo','ADMIN','Admin123!'],
      ['sofia.ramirez@lila.local','Sofía Ramírez','LEADER','Sofia123!'],
      ['mateo.torres@lila.local','Mateo Torres','MEMBER','Mateo123!'],
      ['valentina.cruz@lila.local','Valentina Cruz','MEMBER','Valentina123!'],
      ['lucas.gomez@lila.local','Lucas Gómez','MEMBER','Lucas123!'],
    ] as const;
    const users: Record<string,string> = {};
    for (const [email,name,role,password] of accountData) {
      const passwordHash = await bcrypt.hash(password,12);
      const { rows } = await client.query(`INSERT INTO users(email,name,role,password_hash) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,role=EXCLUDED.role,password_hash=EXCLUDED.password_hash RETURNING id`,[email,name,role,passwordHash]);
      users[email] = rows[0].id;
    }
    const definitions = [
      { key:'web',name:'Rediseño de sitio web',clientName:'Estudio Magnolia',description:'Una experiencia digital fresca y cercana para nuestra marca.',due:day(18),members:['sofia.ramirez@lila.local','mateo.torres@lila.local','valentina.cruz@lila.local'],tasks:[
        ['Definir estructura y navegación','DONE','MEDIUM','sofia.ramirez@lila.local',day(2)],['Diseñar wireframes de inicio','IN_PROGRESS','HIGH','valentina.cruz@lila.local',day(4)],['Preparar guía de estilos','TODO','MEDIUM','mateo.torres@lila.local',day(6)],['Revisar versión móvil','TODO','LOW','sofia.ramirez@lila.local',day(10)],['Enviar reporte de avance','TODO','HIGH','mateo.torres@lila.local',day(-2),10]]},
      { key:'brand',name:'Identidad visual',clientName:'Casa Botánica',description:'Explorar una identidad visual orgánica y luminosa.',due:day(14),members:['sofia.ramirez@lila.local','lucas.gomez@lila.local','valentina.cruz@lila.local'],tasks:[
        ['Moodboard de referencias','DONE','MEDIUM','lucas.gomez@lila.local',day(3)],['Explorar rutas de logo','IN_PROGRESS','HIGH','sofia.ramirez@lila.local',day(7)],['Presentar propuesta al cliente','TODO','HIGH','valentina.cruz@lila.local',day(12)]]},
      { key:'launch',name:'Campaña de lanzamiento',clientName:'Luna Café',description:'Planear una campaña cálida para el lanzamiento de temporada.',due:day(22),members:['sofia.ramirez@lila.local','mateo.torres@lila.local','lucas.gomez@lila.local'],tasks:[
        ['Calendario de publicaciones','IN_PROGRESS','MEDIUM','mateo.torres@lila.local',day(8)],['Concepto para stories','TODO','LOW','lucas.gomez@lila.local',day(14)]]},
    ];
    for (const project of definitions) {
      const existing = await client.query('SELECT id FROM projects WHERE name=$1',[project.name]);
      const rows = existing.rows.length ? existing.rows : (await client.query(`INSERT INTO projects(name,client,description,due_date,created_by) VALUES($1,$2,$3,$4,$5) RETURNING id`,[project.name,project.clientName,project.description,project.due,users['sofia.ramirez@lila.local']])).rows;
      const projectId = rows[0].id;
      for (const email of project.members) await client.query(`INSERT INTO project_members(project_id,user_id,project_role) VALUES($1,$2,$3) ON CONFLICT(project_id,user_id) DO NOTHING`,[projectId,users[email],email==='sofia.ramirez@lila.local'?'LEADER':'MEMBER']);
      for (const [title,status,priority,email,due,createdDaysAgo] of project.tasks) {
        const existingTask = await client.query('SELECT 1 FROM tasks WHERE project_id=$1 AND title=$2 LIMIT 1',[projectId,title]);
        if (!existingTask.rows.length) {
          const task = await client.query(`INSERT INTO tasks(project_id,title,status,priority,assignee_id,due_date,created_by,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,CASE WHEN $8::int IS NULL THEN NOW() ELSE NOW()-($8::int*INTERVAL '1 day') END) RETURNING id,status`,[projectId,title,status,priority,users[email],due,users['sofia.ramirez@lila.local'],createdDaysAgo ?? null]);
          await client.query('INSERT INTO task_history(task_id,changed_by,new_status) VALUES($1,$2,$3)',[task.rows[0].id,users['sofia.ramirez@lila.local'],task.rows[0].status]);
        }
      }
    }
    await client.query('COMMIT');
    console.log('Datos de demostración listos.');
    console.log('Administradora: admin@lila.local / Admin123!');
    console.log('Líder: sofia.ramirez@lila.local / Sofia123!');
    console.log('Integrante: mateo.torres@lila.local / Mateo123!');
  } catch(error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); await pool.end(); }
}
seed().catch(error=>{ console.error(error); process.exit(1); });
