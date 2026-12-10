import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Pool, PoolClient } from 'pg';
import * as bcrypt from 'bcryptjs';

type User = { id: string; name: string; email: string; role: 'ADMIN' | 'LEADER' | 'MEMBER' };
const userColumns = 'id, name, email, role';

@Injectable()
export class LilaService {
  private readonly pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://lila:lila_local_dev@localhost:5432/lila' });
  constructor(private readonly jwt: JwtService) {}

  async login(email: string, password: string) {
    const { rows } = await this.pool.query(`SELECT ${userColumns}, password_hash FROM users WHERE lower(email)=lower($1)`, [email]);
    const row = rows[0];
    if (!row || !(await bcrypt.compare(password, row.password_hash))) throw new UnauthorizedException('Correo o contraseña incorrectos');
    const user: User = { id: row.id, name: row.name, email: row.email, role: row.role };
    return { token: await this.jwt.signAsync({ sub: user.id }), user };
  }

  async getUser(id: string): Promise<User> {
    const { rows } = await this.pool.query(`SELECT ${userColumns} FROM users WHERE id=$1`, [id]);
    if (!rows[0]) throw new UnauthorizedException('La cuenta ya no existe');
    return rows[0];
  }

  async listProjects(user: User) {
    const visibility = user.role === 'ADMIN' ? '' : `WHERE EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id=p.id AND pm.user_id=$1)`;
    const { rows } = await this.pool.query(`SELECT p.id,p.name,p.client,p.description,p.due_date AS "dueDate",p.created_at AS "createdAt",
      count(t.id) FILTER (WHERE $2::boolean OR pm.project_role='LEADER' OR t.assignee_id=$1)::int AS "taskCount",
      count(t.id) FILTER (WHERE t.status='DONE' AND ($2::boolean OR pm.project_role='LEADER' OR t.assignee_id=$1))::int AS "completedCount",
      count(t.id) FILTER (WHERE t.status<>'DONE' AND t.due_date<CURRENT_DATE AND ($2::boolean OR pm.project_role='LEADER' OR t.assignee_id=$1))::int AS "overdueCount"
      FROM projects p LEFT JOIN project_members pm ON pm.project_id=p.id AND pm.user_id=$1 LEFT JOIN tasks t ON t.project_id=p.id ${visibility} GROUP BY p.id,pm.project_role ORDER BY p.due_date,p.name`, [user.id,user.role==='ADMIN']);
    return rows;
  }

  async getProject(id: string, user: User) {
    const project = await this.requireProject(id);
    await this.assertCanViewProject(id, user);
    const { rows: members } = await this.pool.query(`SELECT u.id,u.name,u.email,pm.project_role AS role FROM project_members pm JOIN users u ON u.id=pm.user_id WHERE pm.project_id=$1 ORDER BY pm.project_role,u.name`, [id]);
    const taskVisibility = user.role === 'ADMIN' || (await this.isProjectLeader(id,user)) ? '' : 'AND t.assignee_id=$2';
    const params = taskVisibility ? [id, user.id] : [id];
    const { rows: tasks } = await this.pool.query(`SELECT t.id,t.project_id AS "projectId",t.title,t.description,t.status,t.priority,t.assignee_id AS "assigneeId",u.name AS "assigneeName",t.due_date AS "dueDate",t.created_at AS "createdAt",t.updated_at AS "updatedAt" FROM tasks t JOIN users u ON u.id=t.assignee_id WHERE t.project_id=$1 ${taskVisibility} ORDER BY t.due_date,t.created_at`, params);
    return { ...project, members, tasks };
  }

  async createProject(dto: any, user: User) {
    this.assertLeaderRole(user);
    this.assertDateNotPast(dto.dueDate, 'La fecha del proyecto no puede estar en el pasado');
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(`INSERT INTO projects(name,client,description,due_date,created_by) VALUES($1,$2,$3,$4,$5) RETURNING id,name,client,description,due_date AS "dueDate"`, [dto.name,dto.client,dto.description || '',dto.dueDate,user.id]);
      await client.query(`INSERT INTO project_members(project_id,user_id,project_role) VALUES($1,$2,'LEADER')`, [rows[0].id,user.id]);
      await client.query('COMMIT');
      return rows[0];
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  }

  async updateProject(id: string, dto: any, user: User) {
    await this.assertProjectLeader(id, user);
    if (dto.dueDate) this.assertDateNotPast(dto.dueDate, 'La fecha del proyecto no puede estar en el pasado');
    if (dto.dueDate) {
      const { rows: latestTask } = await this.pool.query('SELECT MAX(due_date) AS due_date FROM tasks WHERE project_id=$1',[id]);
      if (latestTask[0]?.due_date && dto.dueDate < latestTask[0].due_date.toISOString().slice(0,10)) throw new UnprocessableEntityException('La fecha del proyecto no puede quedar antes de una tarea existente');
    }
    const { rows } = await this.pool.query(`UPDATE projects SET name=COALESCE($2,name),client=COALESCE($3,client),description=COALESCE($4,description),due_date=COALESCE($5,due_date),updated_at=NOW() WHERE id=$1 RETURNING id,name,client,description,due_date AS "dueDate"`, [id,dto.name ?? null,dto.client ?? null,dto.description ?? null,dto.dueDate ?? null]);
    if (!rows[0]) throw new NotFoundException('Proyecto no encontrado');
    return rows[0];
  }

  async deleteProject(id: string, user: User) {
    await this.assertProjectLeader(id, user);
    await this.pool.query('DELETE FROM projects WHERE id=$1', [id]);
    return { message: 'Proyecto y sus tareas eliminados' };
  }

  async replaceMembers(projectId: string, userIds: string[], user: User) {
    await this.assertProjectLeader(projectId, user);
    const unique = [...new Set(userIds)];
    if (!unique.includes(user.id)) unique.push(user.id);
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: valid } = await client.query('SELECT id FROM users WHERE id=ANY($1::uuid[])', [unique]);
      if (valid.length !== unique.length) throw new UnprocessableEntityException('Uno o más integrantes no existen');
      const { rows: current } = await client.query('SELECT user_id FROM project_members WHERE project_id=$1', [projectId]);
      const removed = current.map((x: any) => x.user_id).filter((id: string) => !unique.includes(id) && id !== user.id);
      for (const memberId of removed) {
        const { rows: assigned } = await client.query('SELECT 1 FROM tasks WHERE project_id=$1 AND assignee_id=$2 LIMIT 1', [projectId,memberId]);
        if (assigned.length) throw new ConflictException('No se puede retirar a una persona que aún tiene tareas asignadas');
        await client.query('DELETE FROM project_members WHERE project_id=$1 AND user_id=$2', [projectId,memberId]);
      }
      for (const memberId of unique) {
        await client.query(`INSERT INTO project_members(project_id,user_id,project_role) VALUES($1,$2,$3) ON CONFLICT(project_id,user_id) DO NOTHING`, [projectId,memberId,memberId===user.id?'LEADER':'MEMBER']);
      }
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    return this.getProject(projectId,user);
  }

  async listUsers(user: User) {
    this.assertLeaderRole(user);
    const { rows } = await this.pool.query(`SELECT ${userColumns} FROM users ORDER BY name`);
    return rows;
  }

  async listTasks(filters: { projectId?: string; assigneeId?: string; status?: string; priority?: string; dueDate?: string; search?: string }, user: User) {
    const { rows } = await this.pool.query(`SELECT t.id,t.project_id AS "projectId",p.name AS "projectName",t.title,t.description,t.status,t.priority,t.assignee_id AS "assigneeId",u.name AS "assigneeName",t.due_date AS "dueDate"
      FROM tasks t JOIN projects p ON p.id=t.project_id JOIN users u ON u.id=t.assignee_id
      LEFT JOIN project_members pm ON pm.project_id=t.project_id AND pm.user_id=$1
      WHERE ($2::boolean OR pm.user_id IS NOT NULL) AND ($2::boolean OR pm.project_role='LEADER' OR t.assignee_id=$1)
      AND ($3::uuid IS NULL OR t.project_id=$3) AND ($4::uuid IS NULL OR t.assignee_id=$4)
      AND ($5::varchar IS NULL OR t.status=$5) AND ($6::varchar IS NULL OR t.priority=$6)
      AND ($7::date IS NULL OR t.due_date=$7) AND ($8::varchar IS NULL OR (t.title ILIKE '%' || $8 || '%' OR t.description ILIKE '%' || $8 || '%'))
      ORDER BY t.due_date,t.created_at`, [user.id,user.role==='ADMIN',filters.projectId||null,filters.assigneeId||null,filters.status||null,filters.priority||null,filters.dueDate||null,filters.search||null]);
    return rows;
  }

  async createTask(projectId: string, dto: any, user: User) {
    await this.assertProjectLeader(projectId,user);
    this.assertDateNotPast(dto.dueDate,'La fecha límite de la tarea no puede estar en el pasado');
    const project = await this.requireProject(projectId);
    if (dto.dueDate > project.due_date.toISOString().slice(0,10)) throw new UnprocessableEntityException('La fecha límite de la tarea no puede superar la fecha del proyecto');
    const { rows: member } = await this.pool.query('SELECT 1 FROM project_members WHERE project_id=$1 AND user_id=$2',[projectId,dto.assigneeId]);
    if (!member.length) throw new UnprocessableEntityException('La persona asignada debe pertenecer al proyecto');
    const { rows } = await this.pool.query(`INSERT INTO tasks(project_id,title,description,status,priority,assignee_id,due_date,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,project_id AS "projectId",title,description,status,priority,assignee_id AS "assigneeId",due_date AS "dueDate"`, [projectId,dto.title,dto.description || '',dto.status || 'TODO',dto.priority || 'MEDIUM',dto.assigneeId,dto.dueDate,user.id]);
    await this.pool.query(`INSERT INTO task_history(task_id,changed_by,new_status) VALUES($1,$2,$3)`, [rows[0].id,user.id,rows[0].status]);
    return rows[0];
  }

  async updateTask(id: string, dto: any, user: User) {
    const task = await this.requireTask(id);
    const leader = await this.isProjectLeader(task.project_id,user);
    if (!leader) {
      if (task.assignee_id !== user.id) throw new ForbiddenException('Solo puedes actualizar tus propias tareas');
      const suppliedFields = Object.entries(dto).filter(([,value]) => value !== undefined).map(([key]) => key);
      if (suppliedFields.some(key => key !== 'status')) throw new ForbiddenException('Como integrante solo puedes cambiar el estado de tu tarea');
    }
    if (dto.status && !this.validTransition(task.status,dto.status)) throw new UnprocessableEntityException(`No se permite cambiar el estado de ${task.status} a ${dto.status}`);
    const dueDate = dto.dueDate || task.due_date.toISOString().slice(0,10);
    if (dto.dueDate) this.assertDateNotPast(dueDate,'La fecha límite de la tarea no puede estar en el pasado');
    const project = await this.requireProject(task.project_id);
    if (dueDate > project.due_date.toISOString().slice(0,10)) throw new UnprocessableEntityException('La fecha límite de la tarea no puede superar la fecha del proyecto');
    if (dto.assigneeId) {
      const { rows } = await this.pool.query('SELECT 1 FROM project_members WHERE project_id=$1 AND user_id=$2',[task.project_id,dto.assigneeId]);
      if (!rows.length) throw new UnprocessableEntityException('La persona asignada debe pertenecer al proyecto');
    }
    const { rows } = await this.pool.query(`UPDATE tasks SET title=COALESCE($2,title),description=COALESCE($3,description),status=COALESCE($4,status),priority=COALESCE($5,priority),assignee_id=COALESCE($6,assignee_id),due_date=COALESCE($7,due_date),updated_at=NOW() WHERE id=$1 RETURNING id,project_id AS "projectId",title,description,status,priority,assignee_id AS "assigneeId",due_date AS "dueDate"`, [id,dto.title ?? null,dto.description ?? null,dto.status ?? null,dto.priority ?? null,dto.assigneeId ?? null,dto.dueDate ?? null]);
    if (dto.status && dto.status !== task.status) await this.pool.query('INSERT INTO task_history(task_id,changed_by,old_status,new_status) VALUES($1,$2,$3,$4)', [id,user.id,task.status,dto.status]);
    return rows[0];
  }

  async deleteTask(id: string, user: User) {
    const task = await this.requireTask(id);
    await this.assertProjectLeader(task.project_id,user);
    await this.pool.query('DELETE FROM tasks WHERE id=$1',[id]);
    return { message: 'Tarea eliminada' };
  }

  async taskHistory(id: string, user: User) {
    const task = await this.requireTask(id);
    await this.assertProjectLeader(task.project_id,user);
    const { rows } = await this.pool.query(`SELECT h.id,h.old_status AS "oldStatus",h.new_status AS "newStatus",h.changed_at AS "changedAt",u.name AS "changedBy" FROM task_history h JOIN users u ON u.id=h.changed_by WHERE h.task_id=$1 ORDER BY h.changed_at DESC`,[id]);
    return rows;
  }

  private async requireProject(id: string) {
    const { rows } = await this.pool.query(`SELECT id,name,client,description,due_date AS "dueDate",due_date FROM projects WHERE id=$1`,[id]);
    if (!rows[0]) throw new NotFoundException('Proyecto no encontrado');
    return rows[0];
  }
  private async requireTask(id: string) {
    const { rows } = await this.pool.query('SELECT * FROM tasks WHERE id=$1',[id]);
    if (!rows[0]) throw new NotFoundException('Tarea no encontrada');
    return rows[0];
  }
  private assertLeaderRole(user: User) { if (!['ADMIN','LEADER'].includes(user.role)) throw new ForbiddenException('Esta acción requiere perfil de líder o administrador'); }
  private async isProjectLeader(projectId: string, user: User) {
    if (user.role === 'ADMIN') return true;
    const { rows } = await this.pool.query(`SELECT 1 FROM project_members WHERE project_id=$1 AND user_id=$2 AND project_role='LEADER'`,[projectId,user.id]);
    return rows.length > 0;
  }
  private async assertProjectLeader(projectId: string,user: User) {
    await this.requireProject(projectId);
    if (!(await this.isProjectLeader(projectId,user))) throw new ForbiddenException('Solo la persona líder del proyecto puede realizar esta acción');
  }
  private async assertCanViewProject(projectId: string,user: User) {
    if (user.role === 'ADMIN') return;
    const { rows } = await this.pool.query('SELECT 1 FROM project_members WHERE project_id=$1 AND user_id=$2',[projectId,user.id]);
    if (!rows.length) throw new ForbiddenException('No perteneces a este proyecto');
  }
  private assertDateNotPast(date: string,message: string) { if (date < new Date().toISOString().slice(0,10)) throw new UnprocessableEntityException(message); }
  private validTransition(from: string,to: string) { return from===to || ({ TODO:['IN_PROGRESS','DONE'],IN_PROGRESS:['TODO','DONE'],DONE:['IN_PROGRESS'] } as Record<string,string[]>)[from]?.includes(to) || false; }
}
