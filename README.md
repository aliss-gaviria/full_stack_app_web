# Lila — Plataforma de gestión de tareas y proyectos

Aplicación Full Stack para la propuesta de proyecto 1. El Frontend está en React + Vite; la API está en NestJS; PostgreSQL almacena cuentas, proyectos, integrantes, tareas e historial de estados.

## Tecnologías

- React, Vite, JavaScript y CSS adaptable para el cliente.
- NestJS, TypeScript y API REST para el servidor.
- PostgreSQL con claves foráneas, restricciones, índices y trigger de validación.
- JWT para autenticación; contraseñas protegidas con bcryptjs.
- Swagger/OpenAPI para explorar la API.

## Requisitos

- Node.js 20 o superior y npm.
- PostgreSQL 16 o superior (o Docker Desktop para usar el `docker-compose.yml`).

## Arranque con Docker Desktop

Desde la raíz del proyecto:

```powershell
docker compose up -d postgres
Copy-Item backend/.env.example backend/.env
npm install
npm --prefix backend install
npm run seed
npm run dev:api
```

En otra terminal:

```powershell
npm run dev
```

Abre `http://localhost:5173`. La documentación Swagger está en `http://localhost:3000/docs`.

El contenedor aplica `backend/sql/schema.sql` al crear por primera vez el volumen. Si se cambia el esquema y se necesita recrear una base local vacía, se puede ejecutar `docker compose down -v` antes de volver a iniciar el contenedor. Esto elimina solamente el volumen local de desarrollo.

## Arranque con PostgreSQL instalado localmente

1. Crea una base llamada `lila` y un usuario con permisos sobre ella.
2. Ejecuta `backend/sql/schema.sql` en esa base con `psql` o pgAdmin.
3. Copia `backend/.env.example` a `backend/.env` y ajusta `DATABASE_URL`.
4. Ejecuta `npm install` en la raíz y `npm install` dentro de `backend`.
5. Ejecuta `npm run seed` desde la raíz.
6. En dos terminales, ejecuta `npm run dev:api` y `npm run dev`.

## Cuentas de demostración

- Administradora: `admin@lila.local` / `Admin123!`
- Líder: `sofia.ramirez@lila.local` / `Sofia123!`
- Integrante: `mateo.torres@lila.local` / `Mateo123!`
- También se crean Valentina y Lucas como integrantes para probar asignaciones.

El seed es idempotente para las cuentas, proyectos y tareas de muestra: puede volver a ejecutarse para restablecer las contraseñas de demostración y agregar datos que falten.

## Funcionalidades y permisos

- Inicio de sesión con correo y contraseña; el servidor devuelve un JWT con vencimiento de 8 horas.
- La navegación se centra en Inicio, Proyectos y el detalle del proyecto. No existe un tablero separado de “Mis tareas”.
- Cada integrante ve los proyectos donde participa y, al abrir cada proyecto, solo ve las tareas asignadas a su cuenta. Puede buscar, filtrar y cambiar estados válidos.
- El líder ve las tareas de los proyectos que lidera; puede crear, editar y eliminar proyectos y tareas, y gestionar integrantes.
- Un administrador global (`ADMIN`) tiene acceso administrativo a todos los proyectos. El seed incluye cuenta de administradora, líder e integrantes.
- Inicio resume proyectos, tareas pendientes y tareas vencidas. El seed incluye una tarea vencida para mostrar este estado.
- El porcentaje de progreso se calcula con las tareas completadas.
- Al crear o cambiar fechas, el servidor impide fechas anteriores al día actual; la base exige además que el vencimiento no sea anterior a la creación ni posterior al proyecto. La semilla incluye una tarea creada históricamente para demostrar el estado vencido. Una tarea solo puede asignarse a un integrante del proyecto.
- Los cambios de estado se almacenan en `task_history`.
- El modelo entidad-relación está en [docs/diagrama-er.md](docs/diagrama-er.md).
- El recorrido para sustentar, verificar PostgreSQL y demostrar casos límite está en [docs/guia-demostracion.md](docs/guia-demostracion.md).
- El frontend envía peticiones HTTP al backend; los datos ya no dependen de `localStorage` para proyectos o tareas. El token de sesión queda en el navegador.

## Endpoints principales

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/login` | Público |
| GET | `/api/auth/me` | Sesión válida |
| GET | `/api/projects` | Proyectos del usuario |
| GET | `/api/projects/:id` | Integrante del proyecto; las tareas se limitan por perfil |
| GET | `/api/tasks?projectId=&assigneeId=&status=&priority=&dueDate=&search=` | Tareas filtradas; el servidor aplica las reglas de acceso |
| POST/PATCH/DELETE | `/api/projects` y `/api/projects/:id` | Líder/Admin |
| PUT | `/api/projects/:id/members` | Líder del proyecto/Admin |
| POST | `/api/projects/:id/tasks` | Líder del proyecto/Admin |
| PATCH/DELETE | `/api/tasks/:id` | Líder/Admin; integrante asignado solo cambia estado |
| GET | `/api/tasks/:id/history` | Líder del proyecto/Admin |
| GET | `/api/users` | Líder/Admin |

## Verificaciones

```bash
npm run build
npm run build:api
```

Para desarrollo, `npm run dev` inicia Vite y `npm run dev:api` inicia NestJS en modo recarga. `backend/.env.example` documenta la conexión local; no publiques `backend/.env` ni cambies contraseñas reales en el repositorio.
