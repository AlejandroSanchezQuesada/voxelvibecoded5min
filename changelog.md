# Changelog de desarrollo - Voxel Craft

## Estado actual (2026-04-22)

Implementacion integral de fases principales en un solo ciclo de trabajo, priorizando jugabilidad real en navegador y ejecucion directa de `index.html` sin bundlers.

### Actualizacion adicional (bloque 2)
- Supervivencia base integrada: salud, hambre, regeneracion, dano por caida y respawn.
- Inventario ampliado con cantidades por slot, consumo al colocar y recogida de drops.
- Crafting rapido funcional (recetas base) desde panel de inventario (`E`).
- Fauna simple agregada (entidades billboards moviles con dano por proximidad).
- HUD ampliado con barra de XP y estado de modo (`SUPERVIVENCIA`/`CREATIVO`, toggle `C`).
- Guardado extendido para salud, hambre y hotbar.

### Actualizacion adicional (bloque 3 - UX y rendimiento)
- Corregido eje de movimiento: `W` avanza y `S` retrocede.
- Añadido panel de ayuda de controles en esquina superior izquierda con fondo translucido.
- Inventario/hotbar ahora muestran nombres legibles de bloques (`Grass Block`, `Dirt`, etc.) en lugar de IDs numericos.
- Mejorado flujo de inicio:
  - el menu principal aparece de inmediato;
  - la generacion de chunks pasa a cola incremental para reducir freezeos;
  - area de spawn se precarga al pulsar `Jugar`.
- Interaccion de bloques reforzada:
  - si no hay pointer lock, el primer click lo solicita;
  - luego click izquierdo rompe y derecho coloca normalmente.

### Actualizacion adicional (bloque 4 - creativo y vuelo)
- En modo creativo, el inventario/hotbar pasa a mostrar acceso rapido a todos los bloques base con stack amplio.
- Al volver a supervivencia, se restaura el hotbar que tenias antes del cambio de modo.
- Vuelo activable/desactivable con doble pulsacion de `Espacio`.
- Mientras vuelas, `Shift` acelera el desplazamiento horizontal y vertical.

### Ajuste de control solicitado
- Eliminado el toggle de vuelo por doble `Espacio` para evitar activacion accidental en supervivencia.
- El acceso a creativo/vuelo queda unificado por `C` (sin atajo automatico desde salto).

---

## Fase 0 - Arranque y compatibilidad local

### Completado
- Corregido problema de CORS al abrir `index.html` directamente:
  - eliminado uso de `type="module"` para el arranque principal;
  - carga por scripts `defer` secuenciales.
- Mantenido stack web puro: HTML + CSS + JavaScript + Three.js CDN.
- Inicializacion robusta de escena, camara y renderer con `resize` responsive.

### Verificacion
- Sin errores de lint en archivos editados.
- Scripts sin `import/export` (compatibles con carga clasica).

---

## Fase 1 - Texturas procedurales y bloques

### Completado
- Refactor completo de `js/renderer/textures.js` a namespace global `window.VoxelTextures`.
- Atlas procedural generado por `Canvas 2D` y `THREE.CanvasTexture`.
- Bloques implementados:
  - AIR, GRASS, DIRT, STONE, WOOD, LEAVES, WATER, SAND, SNOW, COAL_ORE, IRON_ORE, BEDROCK.
- UV por cara con `getBlockUV()`, incluyendo top/bottom/side para bloques que lo requieren.
- Filtros `NearestFilter` para estilo voxel.

### Pendiente fino
- Animacion visual avanzada de agua.
- Ajuste artistico final de texturas para calcar al 100% el prompt.

---

## Fase 2 - Mundo procedural por chunks

### Completado
- Creado `js/world/chunk.js`:
  - `Chunk` + `ChunkManager`;
  - tamaño `16x96x16`;
  - distancia de render por chunks;
  - carga y poda dinamica de chunks alrededor del jugador.
- Generacion procedural por ruido:
  - elevacion multicapa;
  - cuevas 3D;
  - biomas base (PLAINS, DESERT, FOREST, MOUNTAINS).
- Agua por nivel (`WATER_LEVEL`) y material alpha.
- Arboles procedurales simples en bioma FOREST.
- Face culling manual (solo caras expuestas).
- AO basico por vertice con `vertexColors`.
- Persistencia de bloques modificados (diff) en `localStorage`.

### Pendiente fino
- Altura de mundo 256 (actualmente 96 para rendimiento MVP).
- Cola asíncrona/LRU de chunks más avanzada.

---

## Fase 3 - Controles y fisica jugable

### Completado
- Creado `js/player/controls.js`:
  - Pointer Lock;
  - rotacion yaw/pitch con clamp vertical;
  - WASD, salto, correr y toggle de vuelo (`F`).
- Creado `js/player/physics.js`:
  - gravedad manual;
  - salto;
  - hitbox AABB aproximada;
  - colision por ejes (X/Y/Z) contra bloques.
- Creado `js/player/raycast.js`:
  - raycast de 5 bloques para interaccion de mineria/colocacion.

### Pendiente fino
- Ajuste de movimiento en agua/nado.
- Pulido de precision de colision en bordes extremos.

---

## Fase 4 - Interaccion, HUD y gameplay base

### Completado
- Integrado romper/colocar bloques con click izq/der.
- Rebuild de chunk afectado y vecinos al modificar bloques.
- Hotbar funcional:
  - seleccion por rueda y teclas `1-9`;
  - bloque activo para colocacion.
- Pantalla inicial funcional (`Jugar`/`Cargar` arrancan partida).
- Debug `F3` con FPS, posicion, chunk y bloques.

### Pendiente fino
- Inventario drag-drop completo.
- Crafting 3x3 con recetas.
- Durabilidad/hambre/vida avanzadas.

---

## Fase 5 - Render ambiental, entidades y audio

### Completado
- Creado `js/renderer/skybox.js`:
  - ciclo dia/noche simplificado;
  - luz ambiental + direccional dinamica;
  - fog sincronizada con cielo.
- Creado `js/renderer/entities.js`:
  - flora billboard cruzada (cross-billboard) procedimental;
  - animacion idle sinusoidal.
- Creado `js/audio/sounds.js`:
  - audio procedural para romper/colocar;
  - mute con `M`.

### Pendiente fino
- Sol/luna/estrellas como meshes dedicados.
- Fauna completa (cerdo, vaca, creeper, etc.).
- Particulas de rotura avanzadas.

---

## Fase 6 - Guardado y continuidad

### Completado
- Creado `js/game/save.js`.
- Autoguardado cada 60s de:
  - posicion jugador;
  - orientacion;
  - slot seleccionado.
- Carga de estado al iniciar.
- Guardado de modificaciones del mundo (diff de bloques) en `localStorage`.

### Pendiente fino
- Guardado de inventario completo y crafting.
- Versionado de save para migraciones futuras.

---

## Fase 7 - Estructura de proyecto ampliada

### Completado
- Nuevas carpetas y modulos:
  - `js/world/chunk.js`, `js/world/structures.js`
  - `js/player/controls.js`, `js/player/physics.js`, `js/player/raycast.js`
  - `js/game/items.js`, `js/game/inventory.js`, `js/game/save.js`
  - `js/renderer/entities.js`, `js/renderer/skybox.js`
  - `js/audio/sounds.js`
- `index.html` actualizado con carga ordenada de todos los scripts.

---

## Verificacion tecnica ejecutada

- `ReadLints`: sin errores de linter reportados.
- `node --check` en todos los `.js` del proyecto: sin errores de sintaxis.
- Busqueda de `import/export`: sin coincidencias (compatibilidad de carga clasica).

---

## Resultado jugable actual

- El juego arranca.
- Se genera mundo voxel con chunks alrededor del jugador.
- Hay control FPS con pointer lock, movimiento, salto y vuelo.
- Se pueden romper y colocar bloques.
- Hay ciclo visual dia/noche simplificado, flora billboard y audio basico.

---

## Trabajo restante para cierre total del prompt original

- Inventario/crafting completo.
- Entidades de fauna completas y drops avanzados.
- Sistema survival completo (vida/hambre/daño/regen).
- Chunk manager avanzado (LRU/cola async fina/LOD detallado).
- Pulido visual y de rendimiento para sesiones largas.
