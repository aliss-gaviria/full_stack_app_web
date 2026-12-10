# Diagrama entidad-relación

Modelo para Lila. `project_members` resuelve la relación muchos a muchos entre usuarios y proyectos; la relación compuesta en `tasks` obliga a que la persona asignada pertenezca al mismo proyecto.

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : crea
    USERS ||--o{ PROJECT_MEMBERS : participa
    PROJECTS ||--o{ PROJECT_MEMBERS : incluye
    PROJECTS ||--o{ TASKS : contiene
    USERS ||--o{ TASKS : recibe
    USERS ||--o{ TASKS : crea
    TASKS ||--o{ TASK_HISTORY : registra
    USERS ||--o{ TASK_HISTORY : modifica

    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role
    }
    PROJECTS {
        uuid id PK
        string name
        string client
        date due_date
        uuid created_by FK
    }
    PROJECT_MEMBERS {
        uuid project_id PK,FK
        uuid user_id PK,FK
        enum project_role
    }
    TASKS {
        uuid id PK
        uuid project_id FK
        string title
        enum status
        enum priority
        uuid assignee_id FK
        date due_date
        uuid created_by FK
    }
    TASK_HISTORY {
        bigint id PK
        uuid task_id FK
        uuid changed_by FK
        enum old_status
        enum new_status
        timestamp changed_at
    }
```

Los valores de estado y prioridad se implementan como columnas con restricciones `CHECK`: `TODO`, `IN_PROGRESS`, `DONE` y `LOW`, `MEDIUM`, `HIGH`. Los permisos de líder por proyecto se guardan en `project_members.project_role`; el rol global del usuario permite distinguir administrador, líder e integrante.
