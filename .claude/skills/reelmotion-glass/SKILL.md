---
name: reelmotion-glass
description: Rediseña cualquier pantalla, modal o componente de Reelmotion (/app/*) con el estilo "Apple glass" de la app (vidrio, radios amplios, acento rosa #DC569D, spotlight) y lo simplifica "a prueba de dummies". Úsalo cuando el usuario diga "rediseña esto", "ahora esto" con un screenshot, "está horrible", "que se vea como el login/perfil/developers", "aplica el diseño", o pida restyle de cualquier página/modal de la app. NO usar para el editor externo, landing ni páginas legales.
---

# Reelmotion Glass

Objetivo: que cada pantalla se vea como el modal de login y sea **obvia para alguien que nunca usó la app**. Siempre responde en español.

## Paso 1 — Mira la UI real ANTES de diseñar (obligatorio)

No diseñes a ciegas desde el código. Abre la pantalla con Playwright (servidor MCP `playwright-edge`; carga los tools con ToolSearch `select:mcp__playwright-edge__browser_navigate,mcp__playwright-edge__browser_resize,mcp__playwright-edge__browser_take_screenshot,mcp__playwright-edge__browser_snapshot,mcp__playwright-edge__browser_click`).

1. El dev server ya suele estar corriendo en `http://localhost:5174` (no lo arranques dos veces; si no responde, `npm run dev` en background).
2. `browser_resize` 1440×900 → `browser_navigate` a la ruta → `browser_take_screenshot`.
3. `browser_resize` 375×812 → screenshot (mobile).
4. Si redirige al login / no hay sesión: pide al usuario que inicie sesión en esa ventana de Playwright, o trabaja con el screenshot que mandó. No inventes cómo se ve.
5. `browser_snapshot` para ver textos, botones y estados.

## Paso 2 — Auditoría "a prueba de dummies"

Con el screenshot delante, escribe (para ti) una lista corta:

- **¿Cuál es la UNA acción principal?** Debe ser el único botón rosa visible. Todo lo demás es ghost.
- **¿Qué sobra?** Badges BETA/NEW, textos técnicos, duplicados (otra barra de tokens, otra campana, otro botón comprar), opciones que nadie usa, código comentado. Quítalo.
- **¿Qué asusta?** Jerga (mono/uppercase por todos lados, IDs, "scopes") → lenguaje humano; deja `font-mono` solo para código/keys/URLs.
- **¿Se entiende en 3 segundos?** Título grande + una línea de subtítulo. Estados vacíos con icono y qué hacer.
- **Mobile:** nada de scroll horizontal, segmented controls a ancho completo, tap targets ≥ 40px.

No cambies lógica de negocio (fetch, validaciones, pagos, envío del chat). Solo piel y simplificación.

## Paso 3 — Aplica el sistema (reusar, no reinventar)

Todo vive en `src/ui/`. Importa, no copies clases a mano.

| Necesitas | Usa |
|---|---|
| Modal | `Modal` de `src/ui/modal.jsx` (`size="sm|md|lg|xl"`, `dismissable`, ya usa portal + Esc) |
| Input con label flotante | `Field` de `src/ui/field.jsx` (`label`, `error`, `trailing`) |
| Input simple | `fieldClass(error, "px-4 py-3")` |
| Botón principal | `BTN_GLOW` (rosa, 52px) — uno por pantalla |
| Botón secundario | `BTN_GHOST` |
| Tarjeta dentro de página | `SURFACE` (+ `group/card`, `onMouseMove={trackSpotlight}`, `<div aria-hidden className={SPOTLIGHT} />`) |
| Panel / modal grande | `CARD_GLASS` |
| Pastilla (estado, link, chip) | `PILL` |
| Animación de entrada | clases `ui-pop`, `ui-fade`, `ui-float` |

Reglas visuales:
- Fondo: **no pongas fondo en el `<main>`** de la página — el layout ya pinta `#0A0A0B`. `bg-[#212121]`, `bg-[#171717]`, `bg-gray-*` sólidos = se ve gris. Bórralos.
- Acento: rosa `#DC569D`. El amarillo `#F2D543` es legado → reemplázalo.
- Bordes `border-white/[0.08]`, superficies `bg-white/[0.03–0.06]`, nunca `border-gray-800`.
- Radios: inputs/botones `rounded-2xl`, tarjetas `rounded-[20px]`, paneles `rounded-[24px–28px]`, pastillas `rounded-full`.
- Jerarquía: h1 `text-3xl md:text-[40px] font-semibold tracking-tight`, subtítulo `text-[15px] text-gray-400`, números grandes `text-4xl font-semibold tabular-nums`.
- Tabs/filtros = segmented control: contenedor `p-1 rounded-2xl bg-white/[0.04] border border-white/[0.06]`, activo `bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]`.
- Listas tipo Ajustes de iPhone: `divide-y divide-white/[0.06]` con icono en tile `w-9 h-9 rounded-xl bg-[#DC569D]/10 text-[#DC569D]`.
- Decoración: 1–2 orbes `blur-3xl` rosas/violetas `pointer-events-none`, nada de grids de fondo.

## Trampas conocidas

- **Modal abierto desde el sidebar se queda atrapado** en el menú: un ancestro con `backdrop-blur` rompe `position: fixed`. Usa `createPortal(..., document.body)` (o `src/ui/modal.jsx`, que ya lo hace).
- **Tailwind v4:** `bg-opacity-*` no existe → `bg-black/60`.
- **Comprar tokens:** nunca linkees a `/buy-tokens` ni dupliques el modal; usa `window.dispatchEvent(new Event("openTokenModal"))`.
- **ESLint** marca `icon: Icon` destructurado como no usado (falso positivo). Preferible pasar elementos (`icon: <Mail size={18} />`). Si ya existía el error antes, no es tuyo: compara con `git show HEAD:<archivo> | npx eslint --stdin --stdin-filename <archivo>`.
- **i18n:** textos nuevos van en `src/i18n/translations.js` (es/en) vía `useI18n()`, no hardcodeados.

## Paso 4 — Verifica

1. `npx eslint <archivos tocados>` (solo se toleran errores preexistentes).
2. Build **sin tocar `dist/`** (el dev server lo usa):
   `npx vite build --outDir "<scratchpad>/dist-check"`
3. Vuelve a Playwright: screenshot 1440 y 375 de la misma ruta y compáralo con el "antes". Revisa: fondo no gris, un solo botón rosa, sin scroll horizontal en mobile, hover/spotlight funcionando.
4. Si no pudiste verlo (sin sesión), dilo explícitamente.

## Paso 5 — Reporta

En español, corto, en viñetas por zona de la pantalla (encabezado, tarjetas, formulario, mobile). Menciona lo que se quitó por simple. Cierra con una línea de lo que no se verificó y riesgos.
