/**
 * Lo que el usuario esta viendo, en texto, para que ReelBot de soporte con contexto:
 * pagina, titulos visibles, mensajes de error en pantalla, elementos guiables y los
 * ultimos errores de red/JS. Viaja con cada mensaje del chat (campo "screen").
 * Nunca lee valores de inputs ni query strings (pueden traer datos o tokens).
 */

const MAX = 1800;
const recent = [];

function remember(msg) {
  const text = String(msg ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
  if (!text || recent.at(-1)?.endsWith(text)) return;
  recent.push(`${new Date().toTimeString().slice(0, 8)} ${text}`);
  if (recent.length > 6) recent.shift();
}

const pathOf = (input) => {
  try {
    return new URL(typeof input === "string" ? input : input.url, location.href).pathname;
  } catch {
    return "?";
  }
};

let installed = false;
export function installErrorCapture() {
  if (installed) return;
  installed = true;
  window.addEventListener("error", (e) => remember(`JS error: ${e.message}`));
  window.addEventListener("unhandledrejection", (e) => remember(`Unhandled: ${e.reason?.message || e.reason}`));
  const origFetch = window.fetch;
  window.fetch = async (input, init) => {
    try {
      const res = await origFetch(input, init);
      // opaque = peticiones no-cors (analytics): siempre status 0, no son errores.
      if (!res.ok && res.type !== "opaque") remember(`HTTP ${res.status} on ${pathOf(input)}`);
      return res;
    } catch (err) {
      if (err?.name !== "AbortError") remember(`Network error on ${pathOf(input)}: ${err?.message}`);
      throw err;
    }
  };
}

const visible = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !el.closest("[data-chat-dock]");
};

const texts = (selector, n) => [
  ...new Set(
    [...document.querySelectorAll(selector)]
      .filter(visible)
      .map((el) => el.innerText.replace(/\s+/g, " ").trim().slice(0, 140))
      .filter(Boolean),
  ),
].slice(0, n);

export function screenSnapshot() {
  try {
    const lines = [`Page: ${location.pathname}`];
    const headings = texts("h1, h2, h3", 6);
    if (headings.length) lines.push(`Headings visible: ${headings.join(" | ")}`);
    const shown = texts('[role="alert"], .text-red-300, .text-red-400, .text-red-500', 5);
    if (shown.length) lines.push(`Error messages shown on screen: ${shown.join(" | ")}`);
    const ids = [...new Set([...document.querySelectorAll("[data-tour]")].filter(visible).map((el) => el.dataset.tour))];
    if (ids.length) lines.push(`Guide targets visible: ${ids.join(", ")}`);
    if (recent.length) lines.push(`Recent errors in the app:\n${recent.join("\n")}`);
    return lines.join("\n").slice(0, MAX);
  } catch {
    return `Page: ${location.pathname}`;
  }
}
