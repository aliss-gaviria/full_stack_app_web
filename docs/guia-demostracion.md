# Guía de demostración de Lila

Esta guía muestra el recorrido completo desde el navegador hasta PostgreSQL, además de algunos casos límite que pide la sustentación.

## 1. Iniciar la aplicación

Desde la raíz del repositorio, abre dos terminales de PowerShell.

Terminal 1, API NestJS:

```powershell
npm run dev:api
```

Terminal 2, frontend React:

```powershell
npm run dev
```

Abre el frontend en `http://localhost:5173` y la documentación interactiva en `http://localhost:3000/docs`. PostgreSQL debe estar ejecutándose y las tablas y datos de prueba deben haberse inicializado con el esquema y el seed.

## 2. Demostración del caso normal

1. Inicia sesión como líder: `sofia.ramirez@lila.local` / `Sofia123!`.
2. En **Proyectos**, crea un proyecto con fecha futura.
3. Abre el proyecto y usa **Gestionar equipo** para agregar a Mateo.
4. Crea una tarea, asigna a Mateo y elige una fecha que no supere la fecha del proyecto.
5. Cierra sesión e inicia como integrante: `mateo.torres@lila.local` / `Mateo123!`.
6. Abre el proyecto. Mateo verá solo las tareas que tiene asignadas; puede filtrar por estado, prioridad y fecha, y usar el círculo junto a la tarea para completarla o reabrirla.
7. Inicia sesión otra vez como Sofía. El estado y el porcentaje de avance deben reflejar el cambio. Como líder, puede consultar el historial de la tarea.

Para mostrar el perfil de administradora global, usa `admin@lila.local` / `Admin123!`.

## 3. Verificar persistencia en PostgreSQL

En pgAdmin, abre **Tools → Query Tool** sobre la base `lila` y ejecuta:

```sql
SELECT p.name AS project,
       t.title AS task,
       u.email AS assignee,
       t.status,
       t.priority,
       t.due_date
FROM tasks t
JOIN projects p ON p.id = t.project_id
JOIN users u ON u.id = t.assignee_id
WHERE u.email = 'mateo.torres@lila.local'
ORDER BY p.name, t.due_date;
```

Para mostrar los cambios de estado registrados:

```sql
SELECT t.title,
       h.old_status,
       h.new_status,
       h.changed_at,
       actor.name AS changed_by
FROM task_history h
JOIN tasks t ON t.id = h.task_id
JOIN users actor ON actor.id = h.changed_by
ORDER BY h.changed_at DESC;
```

## 4. Casos límite para demostrar

- **Sin permiso:** inicia sesión como Mateo y comprueba que no aparecen controles para crear o borrar proyectos. Si se intenta `POST /api/projects` desde Swagger con su token, la API responde `403 Forbidden`.
- **Editar tarea ajena o campos no permitidos:** Mateo puede cambiar el estado de una tarea propia, pero un intento de cambiar su título responde `403 Forbidden`.
- **Asignación inválida:** al crear una tarea como líder, intenta asignarla a una persona que no pertenece al proyecto; el servidor la rechaza.
- **Fecha inválida:** intenta crear una tarea con fecha pasada o posterior a la del proyecto; el servidor devuelve un error de validación.
- **Recurso inexistente:** consulta un UUID que no corresponda a un proyecto o tarea; la API devuelve `404 Not Found`.
- **Credenciales inválidas:** intenta iniciar sesión con una contraseña incorrecta; la API responde `401 Unauthorized`.

## 5. Evidencia que puedes entregar

- Captura del panel de inicio y de una tarjeta de proyecto.
- Captura del detalle del proyecto con sus tareas y porcentaje de avance.
- Captura del perfil Mateo mostrando solo sus tareas.
- Captura del resultado SQL donde se vea el estado persistido.
- Captura de `task_history` con el cambio de estado.
- Enlace al repositorio y a Swagger.
