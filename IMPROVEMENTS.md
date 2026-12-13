# 🛠️ Mejoras y pendientes — Impulsus

Lista de hallazgos de revisión, bugs, mejoras de seguridad y refactorizaciones sugeridas. Ordenado por prioridad.

## 🔴 Alta prioridad

### 1. XSS en título y descripción de tarjeta de tarea
**Archivo:** `src/components/task-card/card/task-card.js`

Las variables `title` (línea 82) y `description` (línea 91) se inyectan directamente en `innerHTML` sin escapar. Un valor malicioso como `<img src=x onerror=alert(1)>` ejecutaría JavaScript en el navegador de la víctima.

**Solución:** Aplicar un escape de HTML (similar a `escapeHtml` en `src/components/task-comments/task-comments.js:11-17`) antes de renderizar `title`, `description`, y cualquier texto generado por el usuario.

### 2. Dependencias globales implícitas (alto acoplo)
**Archivos:** Varios (`task-card.js`, `task-form.js`, `task-comments.js`, `task-category.js`, `users.js`)

Se dependen de variables globales sin declarar explícitamente: `statusLabels`, `taskCategories`, `user`, `team`, `openEditTaskModal`, `renderTaskComments`, `taskManager`.

Esto dificulta:
- Pruebas unitarias (no hay forma limpia de inyectar dependencias).
- Reutilización de componentes en otros contextos.
- Detección de errores al cargar scripts en orden incorrecto.

**Solución:** Crear un módulo de configuración/estado compartido o pasar las dependencias como parámetros a las funciones que las necesitan.

### 3. Múltiples listeners de clic globales
**Archivos:**
- `src/components/task-card/card/task-card.js:342`
- `src/components/task-comments/task-comments.js:182`
- `src/components/header/header.js:16`
- `src/components/sidebar/bar/sidebar.js:1`
- `src/components/task-form/task-form.js:199`

Cinco listeners independientes en `document` pueden pisarse entre sí, generar comportamientos inesperados y dificultar la depuración.

**Solución:** Centralizar el manejo de clics en un único punto (event delegation) o usar contenedores específicos por componente.

---

## 🟡 Media prioridad

### 4. Mezcla inconsistente de tecnologías (jQuery + Bootstrap datepicker + vanilla JS)
**Archivo:** `src/index.html` (líneas 82-85, 317-325)

Se cargan jQuery y Bootstrap datepicker por CDN junto a JavaScript vanilla. Aumenta el tamaño del bundle, añade dependencias innecesarias y genera conflictos potenciales (por ejemplo, `$(dueDateInput).datepicker` en `task-card.js:211`).

**Solución:** Reemplazar por `<input type="date">` nativo o un datepicker ligero sin dependencias.

### 5. CDN sin Subresource Integrity (SRI)
**Archivo:** `src/index.html` (líneas 10-21)

Todos los enlaces de CDN (fonts, Remixicon, FontAwesome, Bootstrap, datepicker, jQuery) carecen del atributo `integrity`. Si un CDN es comprometido, se podría ejecutar código malicioso.

**Solución:** Agregar `integrity` y `crossorigin="anonymous"` a cada enlace de CDN.

### 6. Archivo muerto vacío
**Archivo:** `src/components/task-columns-status/task-columns-status.js`

El archivo existe pero tiene 0 líneas de contenido.

**Solución:** Eliminarlo si no se usa, o mover la lógica de renderizado de columnas ahí desde `task-card.js`.

---

## 🟢 Baja prioridad

### 7. Agregar tests automatizados
No hay pruebas unitarias ni de integración. `TaskManager` y las funciones de template son candidatos ideales para empezar.

**Sugerencia:** Agregar Vitest o Jest + jsdom y cubrir al menos `TaskManager` (`addTask`, `deleteTask`, `updateTask`, `loadFromStorage`).

### 8. Exportar e importar datos en JSON
Mencionado en el roadmap del README como pendiente. Permitiría respaldar y restaurar tareas desde `localStorage`.

### 9. Selector de temas (Claro / Oscuro)
También en el roadmap del README. Se podría implementar con variables CSS y `data-theme` en `<html>`.

---

## 📋 Checklist rápido

- [ ] Escapar `title` y `description` en `taskCardTemplate`
- [ ] Reemplazar dependencias globales por inyección explícita o módulo compartido
- [ ] Unificar listeners globales de clic en un solo punto
- [ ] Eliminar jQuery y Bootstrap datepicker (o encapsularlos)
- [ ] Agregar atributos `integrity` a CDNs en `index.html`
- [ ] Borrar o completar `task-columns-status.js`
- [ ] Agregar tests para `TaskManager`
- [ ] Implementar exportación/importación JSON
- [ ] Implementar modo claro/oscuro
