# Demostración del Frontend

## Guion sugerido

1. Ejecuta `npm install` y `npm run dev`; abre la URL local de Vite.
2. En el selector de perfil, deja **Sofía · Líder**. En Inicio explica el resumen y las tarjetas de proyecto.
3. Abre **Rediseño del sitio web**. Revisa tareas, fecha y barra de avance. Usa los filtros de estado y prioridad y busca por texto.
4. Como líder, crea una tarea. Prueba dejar vacío el título o elegir una fecha anterior a hoy para observar las validaciones. Completa el formulario, guarda y muestra cómo el porcentaje cambia con el estado de la tarea.
5. Cambia el perfil a **Mateo · Integrante**. Abre el mismo proyecto y confirma que solo se listan las tareas asignadas a Mateo. Marca una como completada y luego vuelve a marcarla pendiente.
6. Regresa a la vista de Sofía. Muestra que el estado actualizado continúa allí al cambiar el perfil y que se mantuvo al recargar la página.
7. Finalmente, muestra la edición y eliminación de proyectos/tareas desde el perfil líder y el cuadro de confirmación para borrar un proyecto.

## Navegación, formularios, filtros y validaciones

- La barra lateral permite volver a Inicio, ver los proyectos disponibles y abrir uno.
- Los proyectos muestran nombre, cliente, descripción, fecha límite, equipo, cantidad de tareas y progreso.
- En el detalle de proyecto se muestran tareas relacionadas; la búsqueda global filtra proyectos o tareas y los filtros seleccionan estado y prioridad.
- Los formularios de proyecto y tarea permiten crear y editar. El navegador valida campos requeridos, longitud mínima/máxima y fecha límite no anterior al día actual.
- El integrante puede alternar una tarea entre pendiente y completada. Los perfiles de líder y administradora ven controles para crear, editar y eliminar.
- El progreso se calcula como tareas completadas dividido entre el total de tareas del proyecto. La barra usa una transición CSS al cambiar el porcentaje.

## Datos simulados

- **Perfiles:** Sofía Ramírez (líder), Mateo Torres (integrante), Valentina Cruz (administradora).
- **Proyectos iniciales:** Rediseño del sitio web, Lanzamiento de marca e Investigación de usuarios.
- **Tareas:** seis tareas de muestra con persona asignada, descripción, fecha, prioridad y estado.
- No se utilizan imágenes externas. Las portadas usan formas y colores CSS; los iconos son de `lucide-react`.
- La aplicación guarda proyectos, tareas y perfil seleccionado en `localStorage` del navegador.

## Supuestos y límites de la demo

- El selector de perfiles representa el cambio de rol para exposición; no valida credenciales ni sustituye autenticación.
- Los cambios se guardan solo en el navegador actual. Borrar sus datos locales restaura el conjunto de ejemplo; no existe persistencia compartida ni conexión con PostgreSQL.
- Las tareas y miembros son datos preparados para mostrar el flujo principal; no hay invitaciones, notificaciones ni sincronización en tiempo real.
- Las reglas de rol se aplican a los controles que muestra el frontend. En un sistema publicado, la API también debe autorizar cada operación.
