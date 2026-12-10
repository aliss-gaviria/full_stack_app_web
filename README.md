# Lila · Gestión de tareas y proyectos

Frontend de demostración para organizar proyectos de equipo con una interfaz en tonos morados pastel. Está desarrollado con React y Vite. Esta entrega es independiente del backend: utiliza datos de ejemplo y `localStorage` del navegador.

## Requisitos

- Node.js 18 o superior y npm.
- No requiere PostgreSQL, Docker, servidor de API ni archivo `.env`.

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

Abre la dirección local que indique Vite (normalmente `http://localhost:5173`). Para generar y previsualizar la versión de producción:

```bash
npm run build
npm run preview
```

## Perfiles y funcionalidades

- **Sofía · Líder:** puede crear, editar y eliminar proyectos y tareas; asignar tareas al equipo y filtrarlas.
- **Mateo · Integrante:** ve sus proyectos y únicamente sus tareas dentro de cada proyecto; puede filtrar y marcar una tarea como completada o pendiente.
- **Valentina · Administradora:** puede consultar y gestionar los proyectos de demostración.
- Inicio con resumen, búsqueda de proyectos/tareas, detalle de proyecto, fechas, prioridades, avance calculado y formularios con validaciones del navegador.

Usa el selector de perfil en la parte superior para cambiar entre los roles durante la demostración. Es una simulación visual de permisos, no un inicio de sesión real ni una medida de seguridad.

## Datos de demostración y persistencia

Al abrir la aplicación por primera vez se muestran tres proyectos, seis tareas y tres perfiles de ejemplo. Los datos se guardan en el almacenamiento local del navegador (`localStorage`), por lo que continúan después de recargar en el mismo navegador y dispositivo. No se envían a un servidor ni se comparten con otros usuarios.

Para restaurar los datos iniciales, abre las herramientas del navegador → **Application/Almacenamiento** → **Local Storage** → elimina las claves `lila-demo-projects`, `lila-demo-tasks` y `lila-demo-user`, y recarga la página.

## Archivos principales

- `src/App.jsx`: perfiles simulados, proyectos y tareas iniciales, navegación, permisos de interfaz, filtros, formularios y persistencia local.
- `src/styles.css`: estilos adaptables, paleta pastel, tarjetas, barras de avance y ventanas de formulario.
- `src/main.jsx`: punto de entrada React.
- `index.html`: documento inicial que carga la aplicación.
- `docs/demostracion-frontend.md`: guion de navegación, filtros, validaciones, datos y supuestos para presentar.

## Alcance

Esta rama contiene solo el frontend de demostración. No contiene API, autenticación segura, base de datos ni sincronización entre dispositivos. La versión Full Stack está en la rama `main`.
