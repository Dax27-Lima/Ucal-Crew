export const STORAGE_KEY = "ucal-crew-demo-v1";

export const CATEGORIES = [
  {
    id: "musica",
    name: "Música",
    example: "Rock",
    color: "#D90078",
    ink: "#FFFFFF",
    description: "Un espacio para compartir canciones y descubrir nuevos sonidos.",
    tags: ["Rock", "Conciertos", "Playlists"]
  },
  {
    id: "fotografia",
    name: "Fotografía",
    example: "Retrato",
    color: "#00AAB8",
    ink: "#123034",
    description: "Encuentra otras miradas y sal a explorar con tu cámara o celular.",
    tags: ["Retrato", "Fotografía urbana", "Luz natural"]
  },
  {
    id: "videojuegos",
    name: "Videojuegos",
    example: "Cooperativos",
    color: "#FFD600",
    ink: "#25272B",
    description: "Forma equipo y descubre experiencias para jugar en compañía.",
    tags: ["Cooperativos", "Estrategia", "Juegos de mesa"]
  },
  {
    id: "deporte",
    name: "Deporte",
    example: "Vóley",
    color: "#FF8500",
    ink: "#25272B",
    description: "Comparte una pausa activa y encuentra gente con ganas de jugar.",
    tags: ["Vóley", "Pausas activas", "Trabajo en equipo"]
  },
  {
    id: "diseno",
    name: "Diseño",
    example: "Ilustración",
    color: "#943EB3",
    ink: "#FFFFFF",
    description: "Intercambia ideas, comparte procesos y crea junto a otras personas.",
    tags: ["Ilustración", "Diseño gráfico", "Bocetos"]
  },
  {
    id: "estudios",
    name: "Estudios",
    example: "IA",
    color: "#9DC329",
    ink: "#25272B",
    description: "Explora herramientas y hábitos para aprender en comunidad.",
    tags: ["Inteligencia artificial", "Organización", "Aprendizaje"]
  }
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const COLORS = {
  amarillo: "#FFF0A3",
  rosa: "#F8BBD2",
  celeste: "#BDE7F4",
  verde: "#C6E9CE",
  lila: "#DCC8F0"
} as const;

export type CardColor = keyof typeof COLORS;

export const PROPOSAL_STATES = [
  "Propuesto",
  "En preparación",
  "Próxima fecha"
] as const;

export type ProposalStatus = (typeof PROPOSAL_STATES)[number];

export const TABLE_STATES = [
  {
    id: "buscando",
    icon: "＋",
    label: "Buscamos gente",
    description: "Acércate a la mesa y pregunta cómo sumarte a la actividad."
  },
  {
    id: "en-partida",
    icon: "◷",
    label: "En partida: espera la siguiente ronda",
    description: "La actividad ya empezó. Acércate y espera el inicio de la siguiente ronda."
  },
  {
    id: "libre",
    icon: "◇",
    label: "Mesa libre: inicia una actividad",
    description: "Puedes proponer una actividad y convocar a quienes estén cerca."
  }
] as const;

export type TableStatus = (typeof TABLE_STATES)[number]["id"];

export interface Card {
  id: string;
  alias: string;
  category: CategoryId;
  interest: string;
  message: string;
  color: CardColor;
  liked: boolean;
}

export interface Proposal {
  id: string;
  alias: string;
  title: string;
  description: string;
  category: CategoryId | "nueva";
  status: ProposalStatus;
}

export interface Activity {
  id: string;
  title: string;
  category: CategoryId;
  date: string;
  place: string;
  table: number;
  description: string;
  interested: boolean;
}

export interface CommunityMessage {
  id: string;
  category: CategoryId;
  alias: string;
  text: string;
}

export interface AppState {
  version: 1;
  startedAt: string;
  profile: string;
  cards: Card[];
  proposals: Proposal[];
  activities: Activity[];
  joined: CategoryId[];
  messages: CommunityMessage[];
  tables: TableStatus[];
  publicUrl: string;
}

export const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function getCategory(id: CategoryId) {
  return CATEGORIES.find(category => category.id === id)!;
}

export function isCategory(value: unknown): value is CategoryId {
  return CATEGORIES.some(category => category.id === value);
}

export function isPublicUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 500) return false;
  if (value === "") return true;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

export function initialState(): AppState {
  const seeds: Array<
    [CategoryId, string, string, string, CardColor]
  > = [
    [
      "musica", "Luna_93", "Heroes — David Bowie",
      "Una canción que me acompaña cuando necesito inspiración. ¿Cuál compartirías tú?",
      "amarillo"
    ],
    [
      "musica", "PixelSon", "Conciertos y rock alternativo",
      "Me gustaría intercambiar recomendaciones y conversar sobre música entre clases.",
      "lila"
    ],
    [
      "fotografia", "Álbum_23", "Retrato",
      "Quiero practicar retratos con luz natural y aprender de otras miradas.",
      "amarillo"
    ],
    [
      "fotografia", "LuzNómada", "Fotografía urbana",
      "Busco ideas para fotografiar detalles cotidianos del campus.",
      "verde"
    ],
    [
      "videojuegos", "GamerLima", "Juegos cooperativos",
      "Me gustan los juegos donde resolvemos desafíos en equipo.",
      "rosa"
    ],
    [
      "videojuegos", "SquadPlay", "Partidas en equipo",
      "¿Armamos una partida para conocernos? También me interesan los juegos de mesa.",
      "celeste"
    ],
    [
      "deporte", "VóleyFan", "Vóley",
      "Me gustaría encontrar un grupo para jugar sin importar el nivel.",
      "verde"
    ],
    [
      "deporte", "RedAlta", "Deporte entre clases",
      "Una pausa para movernos y compartir un buen momento.",
      "rosa"
    ],
    [
      "diseno", "ArteLima", "Ilustración",
      "Quiero intercambiar bocetos y probar ejercicios de dibujo en grupo.",
      "rosa"
    ],
    [
      "diseno", "Vector_01", "Diseño gráfico",
      "Me interesan los afiches, la tipografía y las ideas que nacen al colaborar.",
      "lila"
    ],
    [
      "estudios", "DataUCAL", "Inteligencia artificial",
      "Me interesa explorar sus posibilidades y revisar sus respuestas con criterio.",
      "celeste"
    ],
    [
      "estudios", "PromptLab", "Herramientas de IA para estudiar",
      "Compartamos formas de organizar apuntes y aprender sin dejar de pensar por nuestra cuenta.",
      "amarillo"
    ]
  ];

  const activities: Array<[CategoryId, string, string]> = [
    [
      "musica",
      "Conversatorio: canciones que nos acompañan",
      "Trae el nombre de una canción y cuenta qué significa para ti. No necesitas preparar una presentación."
    ],
    [
      "videojuegos",
      "Juegos de mesa cooperativos",
      "Resolveremos un desafío en equipo. Las reglas se explican al inicio de cada ronda."
    ],
    [
      "fotografia",
      "Encuentro de fotografía",
      "Practicaremos encuadres y retratos con luz natural. Puedes participar con un celular."
    ],
    [
      "diseno",
      "Sesión de ilustración",
      "Dibujaremos a partir de una idea compartida. Puedes traer tu cuaderno y lápices."
    ],
    [
      "deporte",
      "Pausa activa: conexión y vóley",
      "Una conversación para organizar un grupo de vóley y compartir una pausa activa."
    ],
    [
      "estudios",
      "IA para aprender con criterio",
      "Intercambia ideas para estudiar, contrastar fuentes y usar herramientas de IA de manera responsable."
    ]
  ];

  return {
    version: 1,
    startedAt: new Date().toISOString(),
    profile: "",
    cards: seeds.map(([category, alias, interest, message, color], index) => ({
      id: `ejemplo-${index + 1}`,
      category,
      alias,
      interest,
      message,
      color,
      liked: false
    })),
    proposals: [
      {
        id: "propuesta-ejemplo",
        alias: "CrewIdeas",
        title: "Juegos de mesa",
        description: "Una pausa para conocer a otras personas con juegos cooperativos.",
        category: "videojuegos",
        status: "Propuesto"
      }
    ],
    activities: activities.map(([category, title, description], index) => {
      const date = new Date();
      date.setUTCDate(date.getUTCDate() + index + 1);
      date.setUTCHours(20, 0, 0, 0);
      return {
        id: `actividad-${index + 1}`,
        category,
        title,
        description,
        date: date.toISOString(),
        table: index + 1,
        place: "Espacio UCAL CREW",
        interested: false
      };
    }),
    joined: [],
    messages: CATEGORIES.flatMap((category, index) => [
      {
        id: `mensaje-${index}-1`,
        category: category.id,
        alias: seeds[index * 2][1],
        text: `¡Hola! Me gustaría compartir ideas sobre ${category.example.toLowerCase()}.`
      },
      {
        id: `mensaje-${index}-2`,
        category: category.id,
        alias: seeds[index * 2 + 1][1],
        text: "Podemos empezar por la próxima actividad. ¡Todas las ideas suman!"
      }
    ]),
    tables: ["buscando", "en-partida", "libre", "buscando", "libre", "buscando"],
    publicUrl: ""
  };
}

// Se valida cada registro antes de utilizarlo.
// Un registro inválido se descarta sin romper los demás.
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown, min: number, max: number): value is string =>
  typeof value === "string" &&
  value.trim().length >= min &&
  value.length <= max;

const validId = (value: unknown): value is string => text(value, 1, 80);

const validDate = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= 40 &&
  Number.isFinite(Date.parse(value));

function validCard(value: unknown): value is Card {
  return object(value) &&
    validId(value.id) &&
    text(value.alias, 2, 20) &&
    isCategory(value.category) &&
    text(value.interest, 1, 60) &&
    text(value.message, 0, 180) &&
    typeof value.color === "string" &&
    Object.hasOwn(COLORS, value.color) &&
    typeof value.liked === "boolean";
}

function validProposal(value: unknown): value is Proposal {
  return object(value) &&
    validId(value.id) &&
    text(value.alias, 2, 20) &&
    text(value.title, 1, 60) &&
    text(value.description, 1, 180) &&
    (isCategory(value.category) || value.category === "nueva") &&
    PROPOSAL_STATES.some(status => status === value.status);
}

function validActivity(value: unknown): value is Activity {
  return object(value) &&
    validId(value.id) &&
    text(value.title, 1, 100) &&
    isCategory(value.category) &&
    validDate(value.date) &&
    text(value.place, 1, 100) &&
    typeof value.table === "number" &&
    Number.isInteger(value.table) &&
    value.table >= 1 && value.table <= 6 &&
    text(value.description, 1, 500) &&
    typeof value.interested === "boolean";
}

function validMessage(value: unknown): value is CommunityMessage {
  return object(value) &&
    validId(value.id) &&
    isCategory(value.category) &&
    text(value.alias, 2, 20) &&
    text(value.text, 1, 180);
}

function validTable(value: unknown): value is TableStatus {
  return TABLE_STATES.some(state => state.id === value);
}

function records<T extends { id: string }>(
  value: unknown,
  valid: (item: unknown) => item is T,
  fallback: T[]
): T[] {
  if (!Array.isArray(value)) return fallback;
  const seen = new Set<string>();
  return value.filter(valid).filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function readState(): AppState {
  const fallback = initialState();
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!object(raw) || raw.version !== 1) return fallback;

    const tableValues = Array.isArray(raw.tables) ? raw.tables : [];
    return {
      version: 1,
      startedAt: validDate(raw.startedAt) ? raw.startedAt : fallback.startedAt,
      profile: text(raw.profile, 2, 20) ? raw.profile : "",
      cards: records(raw.cards, validCard, fallback.cards),
      proposals: records(raw.proposals, validProposal, fallback.proposals),
      activities: records(raw.activities, validActivity, fallback.activities),
      messages: records(raw.messages, validMessage, fallback.messages),
      joined: Array.isArray(raw.joined)
        ? [...new Set(raw.joined.filter(isCategory))]
        : [],
      tables: fallback.tables.map((status, index) =>
        validTable(tableValues[index]) ? tableValues[index] : status
      ),
      publicUrl: isPublicUrl(raw.publicUrl) ? raw.publicUrl : ""
    };
  } catch {
    return fallback;
  }
}

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Lima"
  }).format(new Date(value));

export const dateInput = (value: string) =>
  new Date(Date.parse(value) - 5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);

export const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
