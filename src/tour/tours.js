/**
 * Catalogo de la guia en pantalla. Los ids tienen que coincidir con
 * reelmotion_mcp/tours.py (el agente los pide con <<TOUR:id>> / <<HIGHLIGHT:id>>).
 *
 * Paso: { target, text: {en, es}, route?, advance? }
 *  - target: valor de data-tour="..." del elemento a señalar.
 *  - route: si la URL actual no empieza asi, se navega antes de mostrar el paso.
 *  - advance: "click" = avanza cuando el usuario hace clic en el elemento;
 *             por defecto avanza con el boton "Siguiente".
 *  - wait: ms maximos esperando el elemento (por defecto 8s).
 */

export const TOURS = {
  crear_video: [
    { route: "/app", exact: true, target: "chat.quick_create", advance: "click",
      text: { es: "Toca «Crear» para empezar.", en: "Tap “Create” to start." } },
    { target: "chat.quick_create_video", advance: "click",
      text: { es: "Ahora elige «Crear video».", en: "Now pick “Create video”." } },
    { target: "chat.composer", wait: 90000,
      text: { es: "ReelBot te va a preguntar qué quieres. Escribe tu idea aquí con tus palabras y envíala. Antes de generar te dice cuántos tokens cuesta.", en: "ReelBot will ask what you want. Type your idea here in your own words and send it. It tells you the token cost before generating." } },
  ],
  crear_imagen: [
    { route: "/app", exact: true, target: "chat.quick_create", advance: "click",
      text: { es: "Toca «Crear» para empezar.", en: "Tap “Create” to start." } },
    { target: "chat.quick_create_image", advance: "click",
      text: { es: "Ahora elige «Crear imagen».", en: "Now pick “Create image”." } },
    { target: "chat.composer", wait: 90000,
      text: { es: "Describe la imagen que quieres y envía el mensaje. ReelBot te confirma el costo antes de generar.", en: "Describe the image you want and send it. ReelBot confirms the cost before generating." } },
  ],
  usar_marca: [
    { route: "/app", target: "chat.brand", advance: "click",
      text: { es: "Este botón elige la marca que se aplica a todo lo que generes en el chat. Tócalo. (Si no lo ves, primero crea una marca en «Mis marcas».)", en: "This button picks the brand applied to everything you generate in the chat. Tap it. (Don't see it? Create a brand in “My Brands” first.)" } },
    { target: "chat.composer",
      text: { es: "Listo: escribe lo que quieres crear y ReelBot usará tus colores, logo y estilo.", en: "Done: type what you want to create and ReelBot will use your colors, logo and style." } },
  ],
  crear_marca: [
    { target: "nav.brands", advance: "click",
      text: { es: "Entra a «Mis marcas».", en: "Open “My Brands”." } },
    { route: "/app/brands", target: "brands.new", advance: "click",
      text: { es: "Toca «Nueva marca».", en: "Tap “New brand”." } },
    { target: "brand.ai_fill",
      text: { es: "Lo más fácil: pega la web de tu marca aquí y toca «Rellenar formulario». La IA llena todo por ti.", en: "Easiest way: paste your brand's website here and tap “Fill form”. AI fills everything in for you." } },
    { target: "brand.name",
      text: { es: "Revisa el nombre, logos y colores. Puedes cambiar lo que quieras.", en: "Check the name, logos and colors. Change anything you like." } },
    { target: "brand.save",
      text: { es: "Cuando esté lista, toca «Guardar». Después elígela junto al chat para usarla.", en: "When it's ready, tap “Save”. Then pick it next to the chat to use it." } },
  ],
  biblioteca: [
    { target: "nav.library", advance: "click",
      text: { es: "Entra a «Biblioteca»: ahí está todo lo que generas y subes.", en: "Open “Library”: everything you generate and upload lives there." } },
    { route: "/app/library", target: "library.filters",
      text: { es: "Filtra por tipo (IA, subidos, proyectos...).", en: "Filter by type (AI, uploads, projects...)." } },
    { target: "library.search",
      text: { es: "O búscalo por nombre.", en: "Or search it by name." } },
    { target: "library.grid",
      text: { es: "Toca cualquier archivo para verlo, descargarlo o mandarlo al editor.", en: "Tap any file to view it, download it or send it to the editor." } },
  ],
  proyectos: [
    { target: "nav.projects", advance: "click",
      text: { es: "Entra a «Proyectos».", en: "Open “Projects”." } },
    { route: "/app/projects", target: "projects.new", advance: "click",
      text: { es: "Toca «Nuevo proyecto», ponle nombre y formato. Adentro tendrás un chat que arma tu video toma por toma.", en: "Tap “New project”, give it a name and format. Inside you get a chat that builds your video shot by shot." } },
  ],
  ai_lab: [
    { target: "nav.ai_lab", advance: "click",
      text: { es: "Abre «AI Lab» para generar a mano, eligiendo tú el modelo.", en: "Open “AI Lab” to generate manually, picking the model yourself." } },
    { target: "ailab.tabs",
      text: { es: "Elige Imagen, Video o Voz, escribe tu prompt abajo y toca generar.", en: "Pick Image, Video or Voice, write your prompt below and hit generate." } },
  ],
  comprar_tokens: [
    { route: "/app", target: "header.tokens",
      text: { es: "Aquí ves cuántos tokens te quedan.", en: "This is how many tokens you have left." } },
    { target: "header.buy_tokens", advance: "click",
      text: { es: "Toca «Comprar Tokens» para recargar (100 tokens por dólar).", en: "Tap “Buy Tokens” to top up (100 tokens per dollar)." } },
  ],
  ir_al_editor: [
    { target: "nav.editor", advance: "click",
      text: { es: "Toca «Editor» para abrir el editor de video. En el celular se abre en versión móvil.", en: "Tap “Editor” to open the video editor. On a phone it opens in its mobile layout." } },
  ],
};

// Elementos sueltos ("¿dónde está X?"). route solo para los que no viven en todas las paginas.
export const HIGHLIGHTS = {
  "nav.new_chat": { es: "Aquí empiezas un chat nuevo con ReelBot.", en: "Start a new chat with ReelBot here." },
  "nav.ai_lab": { es: "Aquí está AI Lab.", en: "AI Lab is here." },
  "nav.projects": { es: "Aquí están tus proyectos.", en: "Your projects are here." },
  "nav.editor": { es: "Aquí abres el editor.", en: "Open the editor here." },
  "nav.library": { es: "Aquí está tu Biblioteca.", en: "Your Library is here." },
  "nav.brands": { es: "Aquí están tus marcas.", en: "Your brands are here." },
  "nav.developers": { es: "Aquí sacas tus API keys.", en: "Get your API keys here." },
  "chat.composer": { route: "/app", es: "Escribe aquí lo que quieres crear.", en: "Type what you want to create here." },
  "chat.brand": { route: "/app", es: "Aquí eliges la marca para el chat.", en: "Pick the brand for the chat here." },
  "header.tokens": { route: "/app", es: "Este es tu saldo de tokens.", en: "This is your token balance." },
  "header.buy_tokens": { route: "/app", es: "Aquí compras más tokens.", en: "Buy more tokens here." },
  "brands.new": { route: "/app/brands", es: "Aquí creas una marca nueva.", en: "Create a new brand here." },
  "projects.new": { route: "/app/projects", es: "Aquí creas un proyecto nuevo.", en: "Create a new project here." },
};

export function highlightSteps(id) {
  const h = HIGHLIGHTS[id];
  if (!h) return null;
  return [{ target: id, route: h.route, text: { es: h.es, en: h.en } }];
}
