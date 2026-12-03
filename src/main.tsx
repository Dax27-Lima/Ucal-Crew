import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode
} from "react";
import { createRoot } from "react-dom/client";
import {
  Music,
  Camera,
  Gamepad2,
  Trophy,
  Pencil,
  BookOpen,
  Users,
  CalendarDays,
  Search,
  Plus,
  Heart,
  X,
  LockKeyhole,
  MapPin,
  Lightbulb,
  Check
} from "lucide-react";
import QRCode from "qrcode";
import {
  CATEGORIES,
  COLORS,
  PROPOSAL_STATES,
  TABLE_STATES,
  STORAGE_KEY,
  initialState,
  readState,
  newId,
  getCategory,
  isCategory,
  isPublicUrl,
  formatDate,
  dateInput,
  normalize,
  type AppState,
  type Card,
  type CardColor,
  type CategoryId,
  type Proposal,
  type Activity,
  type TableStatus,
  type ProposalStatus
} from "./data";
import "./styles.css";

const ICONS = {
  musica: Music,
  fotografia: Camera,
  videojuegos: Gamepad2,
  deporte: Trophy,
  diseno: Pencil,
  estudios: BookOpen
};

type Update = (change: (state: AppState) => AppState) => void;

const go = (path: string) => {
  window.location.hash = path;
};

function useRoute() {
  const [route, setRoute] = useState(() => location.hash.slice(1) || "/");
  useEffect(() => {
    const update = () => setRoute(location.hash.slice(1) || "/");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return route;
}

function Modal({
  title,
  notice,
  children
}: {
  title: string;
  notice: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = ref.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previous?.isConnected) previous.focus();
      else document.getElementById("wall-search")?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={event => {
        event.preventDefault();
        go("/");
      }}
    >
      <div className="modal-heading">
        <h2 id="modal-title">{title}</h2>
        <button className="icon-button" aria-label="Cerrar ventana" onClick={() => go("/")}>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="modal-content">
        {notice && <p className="inline-notice" role="status">{notice}</p>}
        {children}
      </div>
    </dialog>
  );
}

function CategorySelect({
  value,
  onChange,
  label = "Categoría",
  allowNew = false
}: {
  value: CategoryId | "nueva";
  onChange: (value: CategoryId | "nueva") => void;
  label?: string;
  allowNew?: boolean;
}) {
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={event => onChange(event.target.value as CategoryId | "nueva")}
      >
        {CATEGORIES.map(category => (
          <option key={category.id} value={category.id}>{category.name}</option>
        ))}
        {allowNew && <option value="nueva">Nueva categoría</option>}
      </select>
    </label>
  );
}

function AliasField({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      Seudónimo
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        minLength={2}
        maxLength={20}
        required
        autoComplete="off"
        placeholder="Por ejemplo: Luna_93"
      />
      <small>Entre 2 y 20 caracteres.</small>
    </label>
  );
}

function PrivacyNote() {
  return (
    <p className="privacy">
      <LockKeyhole size={19} aria-hidden="true" />
      Usa un seudónimo. No publiques datos personales.
    </p>
  );
}

function Note({
  card,
  highlight = false,
  onClick
}: {
  card: Card;
  highlight?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      id={`card-${card.id}`}
      className={`note ${highlight ? "just-added" : ""}`}
      style={{ backgroundColor: COLORS[card.color] }}
      onClick={onClick}
      aria-label={`${card.interest} — ${card.alias}`}
    >
      <span className="note-alias">{card.alias}</span>
      <strong>{card.interest}</strong>
      <span className="note-bottom">
        Leer tarjeta
        {card.liked && <Heart size={15} fill="currentColor" aria-label="Te interesa" />}
      </span>
    </button>
  );
}

function CardForm({
  category,
  profile,
  existing,
  onSave
}: {
  category: CategoryId;
  profile: string;
  existing?: Card;
  onSave: (card: Card) => void;
}) {
  const [alias, setAlias] = useState(existing?.alias ?? profile);
  const [selected, setSelected] = useState(existing?.category ?? category);
  const [interest, setInterest] = useState(existing?.interest ?? "");
  const [message, setMessage] = useState(existing?.message ?? "");
  const [color, setColor] = useState<CardColor>(existing?.color ?? "amarillo");
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (alias.trim().length < 2 || alias.trim().length > 20) {
      setError("Escribe un seudónimo de entre 2 y 20 caracteres.");
      return;
    }
    if (!interest.trim() || interest.length > 60) {
      setError("Escribe un interés de entre 1 y 60 caracteres.");
      return;
    }
    if (message.length > 180) {
      setError("El mensaje no puede superar los 180 caracteres.");
      return;
    }
    onSave({
      id: existing?.id ?? newId(),
      alias: alias.trim(),
      category: selected,
      interest: interest.trim(),
      message: message.trim(),
      color,
      liked: existing?.liked ?? false
    });
  }

  return (
    <form onSubmit={submit} noValidate className="form-stack">
      <PrivacyNote />
      <div className="two-columns">
        <AliasField value={alias} onChange={setAlias} />
        <CategorySelect
          value={selected}
          onChange={value => isCategory(value) && setSelected(value)}
        />
      </div>
      <label>
        Interés o tema
        <input
          value={interest}
          onChange={event => setInterest(event.target.value)}
          maxLength={60}
          required
          placeholder="¿Qué te gustaría compartir?"
        />
        <small>{interest.length}/60 caracteres</small>
      </label>
      <label>
        Mensaje breve <span className="muted">(opcional)</span>
        <textarea
          value={message}
          onChange={event => setMessage(event.target.value)}
          maxLength={180}
          rows={3}
          placeholder="Cuenta un poco más sobre tu interés."
        />
        <small>{message.length}/180 caracteres</small>
      </label>
      <fieldset className="color-field">
        <legend>Color de tarjeta</legend>
        <div className="swatches">
          {(Object.keys(COLORS) as CardColor[]).map(option => (
            <label
              key={option}
              style={{ backgroundColor: COLORS[option] }}
              className={color === option ? "selected" : ""}
            >
              <input
                type="radio"
                name="card-color"
                value={option}
                checked={color === option}
                onChange={() => setColor(option)}
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <p className="eyebrow">Así se verá tu tarjeta</p>
        <article className="note preview-note" style={{ backgroundColor: COLORS[color] }}>
          <span className="note-alias">{alias.trim() || "Tu seudónimo"}</span>
          <strong>{interest.trim() || "Tu interés va aquí"}</strong>
          <p>{message.trim() || "Un nuevo punto de encuentro."}</p>
          <small>{getCategory(selected).name}</small>
        </article>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" type="submit">
          {existing ? "Guardar tarjeta" : "Colocar en el muro"}
        </button>
        <button type="button" onClick={() => go("/")}>Cancelar</button>
      </div>
    </form>
  );
}

function ActivityList({ activities }: { activities: Activity[] }) {
  if (!activities.length) {
    return <p className="empty">Todavía no hay actividades aquí. Puedes proponer un tema.</p>;
  }

  return (
    <div className="activity-list">
      {[...activities].sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).map(activity => (
        <article key={activity.id} className="activity-row">
          <CalendarDays aria-hidden="true" />
          <div>
            <h4>{activity.title}</h4>
            <p>{formatDate(activity.date)} · hora de Lima</p>
            <p>{activity.place} · Mesa {activity.table}</p>
          </div>
          <button
            aria-label={`Ver actividad: ${activity.title}`}
            onClick={() => go(`/actividad/${activity.id}`)}
          >
            Ver actividad
          </button>
        </article>
      ))}
    </div>
  );
}

function Community({
  category,
  state,
  update,
  notify
}: {
  category: CategoryId;
  state: AppState;
  update: Update;
  notify: (message: string) => void;
}) {
  const details = getCategory(category);
  const member = state.joined.includes(category);
  const [alias, setAlias] = useState(state.profile);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const messages = state.messages.filter(item => item.category === category);
  const next = [...state.activities]
    .filter(item => item.category === category)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];

  function join(event: FormEvent) {
    event.preventDefault();
    const selectedAlias = state.profile || alias.trim();
    if (selectedAlias.length < 2 || selectedAlias.length > 20) {
      setError("Escribe un seudónimo de entre 2 y 20 caracteres para unirte.");
      return;
    }
    update(current => ({
      ...current,
      profile: selectedAlias,
      joined: [...new Set([...current.joined, category])]
    }));
    setError("");
    notify(`Ya formas parte de la comunidad de ${details.name}.`);
  }

  function publishMessage(event: FormEvent) {
    event.preventDefault();
    if (!message.trim() || message.length > 180) {
      setError("Escribe un mensaje de entre 1 y 180 caracteres.");
      return;
    }
    update(current => ({
      ...current,
      messages: [
        ...current.messages,
        {
          id: newId(),
          category,
          alias: current.profile,
          text: message.trim()
        }
      ]
    }));
    setMessage("");
    setError("");
    notify("Mensaje publicado en esta demostración.");
  }

  return (
    <div className="form-stack">
      <p className="lead">{details.description}</p>
      <div className="tags">
        {details.tags.map(tag => <span key={tag}>{tag}</span>)}
      </div>

      {member ? (
        <div className="membership">
          <button className="joined" disabled>
            <Check size={18} aria-hidden="true" /> Ya formas parte
          </button>
          <span>Participas como <strong>{state.profile}</strong></span>
          <button
            onClick={() => {
              update(current => ({
                ...current,
                joined: current.joined.filter(item => item !== category)
              }));
              notify("Has salido de la comunidad.");
            }}
          >
            Salir de la comunidad
          </button>
        </div>
      ) : (
        <form onSubmit={join} noValidate className="join-form">
          {!state.profile
            ? <AliasField value={alias} onChange={setAlias} />
            : <p>Participarás como <strong>{state.profile}</strong>.</p>}
          <button className="primary" type="submit">
            <Users size={18} aria-hidden="true" /> Unirme a esta comunidad
          </button>
        </form>
      )}

      <section>
        <h3>Próxima actividad</h3>
        <ActivityList activities={next ? [next] : []} />
      </section>

      <section>
        <h3>Conversación de la comunidad</h3>
        <p className="muted">Los mensajes iniciales son ejemplos ficticios.</p>
        <div className="messages">
          {messages.length
            ? messages.map(item => (
              <article className="message" key={item.id}>
                <strong>{item.alias}</strong>
                <p>{item.text}</p>
              </article>
            ))
            : <p className="empty">Aún no hay mensajes. Comparte una idea para empezar.</p>}
        </div>
      </section>

      {member ? (
        <form onSubmit={publishMessage} noValidate className="form-stack">
          <label>
            Comparte una idea
            <textarea
              rows={3}
              maxLength={180}
              value={message}
              onChange={event => setMessage(event.target.value)}
              placeholder="Escribe un mensaje para la comunidad."
            />
            <small>{message.length}/180 caracteres</small>
          </label>
          <PrivacyNote />
          <button className="primary" type="submit">Publicar mensaje</button>
        </form>
      ) : (
        <p className="empty">Únete a esta comunidad para publicar un mensaje.</p>
      )}

      {error && <p role="alert" className="error">{error}</p>}
      <p className="local-note">
        Las publicaciones de esta demostración se guardan en este navegador
        y no se comparten entre dispositivos.
      </p>
      <button onClick={() => go("/comunidades")}>Ver las seis comunidades</button>
    </div>
  );
}

function ActivityDetail({
  activity,
  state,
  update
}: {
  activity: Activity;
  state: AppState;
  update: Update;
}) {
  const status = TABLE_STATES.find(item => item.id === state.tables[activity.table - 1])!;

  return (
    <div className="form-stack">
      <span className="category-tag">{getCategory(activity.category).name}</span>
      <p className="lead">{activity.description}</p>
      <p className="with-icon">
        <CalendarDays aria-hidden="true" />
        <time dateTime={activity.date}>{formatDate(activity.date)} · hora de Lima</time>
      </p>
      <p className="with-icon">
        <MapPin aria-hidden="true" />
        {activity.place} · Mesa {activity.table}
      </p>

      <div className={`table-status ${status.id}`}>
        <strong>{status.icon} {status.label}</strong>
        <p>{status.description}</p>
      </div>

      <section>
        <h3>Encuentra tu mesa</h3>
        <p className="muted">Esquema orientativo del espacio de demostración.</p>
        <div
          className="space-map"
          role="img"
          aria-label={`Seis mesas. La actividad se realiza en la mesa ${activity.table}.`}
        >
          <div className="map-wall">MURO CONECTA UCAL</div>
          <div className="tables-grid">
            {state.tables.map((table, index) => {
              const info = TABLE_STATES.find(item => item.id === table)!;
              return (
                <div
                  key={index}
                  className={`table ${activity.table === index + 1 ? "selected" : ""}`}
                >
                  <span aria-hidden="true">{info.icon}</span>
                  <strong>Mesa {index + 1}</strong>
                  {activity.table === index + 1 && <span>Tu actividad</span>}
                </div>
              );
            })}
          </div>
          <div className="map-entrance">Entrada al espacio</div>
        </div>
      </section>

      <ul className="status-explanations">
        {TABLE_STATES.map(item => (
          <li key={item.id}>
            <strong>{item.icon} {item.label}</strong>
            <p>{item.description}</p>
          </li>
        ))}
      </ul>

      <button
        className={activity.interested ? "selected-button" : "primary"}
        aria-pressed={activity.interested}
        onClick={() => update(current => ({
          ...current,
          activities: current.activities.map(item =>
            item.id === activity.id ? { ...item, interested: !item.interested } : item
          )
        }))}
      >
        <Heart size={18} fill={activity.interested ? "currentColor" : "none"} aria-hidden="true" />
        {activity.interested ? "Interés registrado · Retirar" : "Me interesa participar"}
      </button>
      <p className="local-note">
        Esto registra tu intención de participar. No confirma asistencia ni reserva un lugar.
      </p>
    </div>
  );
}

function ProposalForm({
  profile,
  onSave
}: {
  profile: string;
  onSave: (proposal: Proposal) => void;
}) {
  const [alias, setAlias] = useState(profile);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CategoryId | "nueva">("nueva");
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (alias.trim().length < 2 || alias.trim().length > 20) {
      setError("Escribe un seudónimo de entre 2 y 20 caracteres.");
      return;
    }
    if (!title.trim() || title.length > 60) {
      setError("El nombre del tema debe tener entre 1 y 60 caracteres.");
      return;
    }
    if (!description.trim() || description.length > 180) {
      setError("La descripción debe tener entre 1 y 180 caracteres.");
      return;
    }
    onSave({
      id: newId(),
      alias: alias.trim(),
      title: title.trim(),
      description: description.trim(),
      category,
      status: "Propuesto"
    });
  }

  return (
    <form onSubmit={submit} noValidate className="form-stack">
      <PrivacyNote />
      <AliasField value={alias} onChange={setAlias} />
      <label>
        Nombre del tema
        <input value={title} onChange={event => setTitle(event.target.value)} maxLength={60} required />
      </label>
      <label>
        Descripción breve
        <textarea
          value={description}
          onChange={event => setDescription(event.target.value)}
          rows={3}
          maxLength={180}
          required
        />
        <small>{description.length}/180 caracteres</small>
      </label>
      <CategorySelect
        label="Categoría relacionada"
        value={category}
        onChange={setCategory}
        allowNew
      />
      <p className="muted">
        Las propuestas se revisan para evaluar su incorporación a la programación.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" type="submit">Enviar propuesta</button>
        <button type="button" onClick={() => go("/")}>Cancelar</button>
      </div>
    </form>
  );
}

function ProposalDetail({ proposal }: { proposal: Proposal }) {
  return (
    <div className="form-stack">
      <p className="muted">
        Propuesta de {proposal.alias} ·{" "}
        {proposal.category === "nueva" ? "Nueva categoría" : getCategory(proposal.category).name}
      </p>
      <p className="lead">{proposal.description}</p>
      <p>Estado actual: <strong>{proposal.status}</strong></p>
      <ol className="proposal-progress">
        {PROPOSAL_STATES.map(status => (
          <li
            key={status}
            className={proposal.status === status ? "current" : ""}
            aria-current={proposal.status === status ? "step" : undefined}
          >
            {status}
          </li>
        ))}
      </ol>
      <p>Las propuestas se revisan para evaluar su incorporación a la programación.</p>
      <p className="local-note">
        En esta demostración, los estados se actualizan desde los controles de demostración.
      </p>
      <button onClick={() => go("/propuestas")}>Ver todas las propuestas</button>
    </div>
  );
}

function ActivityEditor({
  activity,
  onSave
}: {
  activity: Activity;
  onSave: (activity: Activity) => void;
}) {
  const [title, setTitle] = useState(activity.title);
  const [category, setCategory] = useState(activity.category);
  const [date, setDate] = useState(dateInput(activity.date));
  const [place, setPlace] = useState(activity.place);
  const [table, setTable] = useState(activity.table);
  const [description, setDescription] = useState(activity.description);
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const timestamp = Date.parse(`${date}-05:00`);
    if (!title.trim() || title.length > 100 || !place.trim() || place.length > 100) {
      setError("Completa el nombre y el lugar, con un máximo de 100 caracteres cada uno.");
      return;
    }
    if (!description.trim() || description.length > 500) {
      setError("Escribe una descripción de entre 1 y 500 caracteres.");
      return;
    }
    if (!Number.isFinite(timestamp) || timestamp <= Date.now()) {
      setError("Elige una fecha y hora futuras. El horario se interpreta en hora de Lima.");
      return;
    }
    onSave({
      ...activity,
      title: title.trim(),
      category,
      date: new Date(timestamp).toISOString(),
      place: place.trim(),
      table,
      description: description.trim()
    });
    setError("");
  }

  return (
    <form onSubmit={submit} noValidate className="form-stack editor">
      <label>
        Nombre de la actividad
        <input value={title} onChange={event => setTitle(event.target.value)} maxLength={100} />
      </label>
      <div className="two-columns">
        <CategorySelect
          value={category}
          onChange={value => isCategory(value) && setCategory(value)}
        />
        <label>
          Fecha y hora de Lima
          <input
            type="datetime-local"
            value={date}
            onChange={event => setDate(event.target.value)}
          />
        </label>
        <label>
          Lugar
          <input value={place} onChange={event => setPlace(event.target.value)} maxLength={100} />
        </label>
        <label>
          Mesa
          <select value={table} onChange={event => setTable(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6].map(number => (
              <option key={number} value={number}>Mesa {number}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Descripción de la actividad
        <textarea
          value={description}
          onChange={event => setDescription(event.target.value)}
          maxLength={500}
          rows={3}
        />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="primary" type="submit">Guardar actividad</button>
    </form>
  );
}

function DemoControls({
  state,
  update,
  notify,
  onReset,
  communityUrl
}: {
  state: AppState;
  update: Update;
  notify: (message: string) => void;
  onReset: () => void;
  communityUrl: string;
}) {
  const sortedActivities = [...state.activities]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const [activityId, setActivityId] = useState(sortedActivities[0]?.id ?? "");
  const activity = state.activities.find(item => item.id === activityId);
  const [publicUrl, setPublicUrl] = useState(state.publicUrl);
  const [urlError, setUrlError] = useState("");

  return (
    <div className="form-stack controls">
      <p className="warning">
        Estos son controles del prototipo, sin autenticación ni permisos de administración reales.
        Los cambios solo afectan a este navegador.
      </p>

      <section>
        <h3>Estado de las propuestas</h3>
        {state.proposals.length ? state.proposals.map(proposal => (
          <div className="control-row" key={proposal.id}>
            <label>
              Estado de {proposal.title}
              <select
                value={proposal.status}
                onChange={event => {
                  const status = event.target.value as ProposalStatus;
                  update(current => ({
                    ...current,
                    proposals: current.proposals.map(item =>
                      item.id === proposal.id ? { ...item, status } : item
                    )
                  }));
                  notify(`“${proposal.title}”: ${status}.`);
                }}
              >
                {PROPOSAL_STATES.map(status => <option key={status}>{status}</option>)}
              </select>
            </label>
            <button
              className="danger-text"
              aria-label={`Eliminar propuesta: ${proposal.title}`}
              onClick={() => update(current => ({
                ...current,
                proposals: current.proposals.filter(item => item.id !== proposal.id)
              }))}
            >
              Eliminar
            </button>
          </div>
        )) : <p className="empty">No hay propuestas. Puedes crear una desde el muro.</p>}
      </section>

      <section>
        <h3>Editar la próxima actividad</h3>
        {activity ? (
          <>
            <label>
              Actividad a editar
              <select value={activityId} onChange={event => setActivityId(event.target.value)}>
                {sortedActivities.map(item => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
              </select>
            </label>
            <ActivityEditor
              key={activity.id}
              activity={activity}
              onSave={updated => {
                update(current => ({
                  ...current,
                  activities: current.activities.map(item =>
                    item.id === updated.id ? updated : item
                  )
                }));
                notify("Actividad actualizada.");
              }}
            />
          </>
        ) : <p className="empty">No hay actividades. Restablece los datos para recuperarlas.</p>}
      </section>

      <section>
        <h3>Estado de las mesas</h3>
        <div className="two-columns">
          {state.tables.map((status, index) => (
            <label key={index}>
              Estado de Mesa {index + 1}
              <select
                value={status}
                onChange={event => {
                  const value = event.target.value as TableStatus;
                  update(current => ({
                    ...current,
                    tables: current.tables.map((item, position) =>
                      index === position ? value : item
                    )
                  }));
                  notify(`Mesa ${index + 1} actualizada.`);
                }}
              >
                {TABLE_STATES.map(item => (
                  <option key={item.id} value={item.id}>{item.icon} {item.label}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      <details>
        <summary>Editar o eliminar tarjetas ({state.cards.length})</summary>
        {state.cards.length ? state.cards.map(card => (
          <div className="control-row" key={card.id}>
            <div><strong>{card.interest}</strong><p>{card.alias}</p></div>
            <div className="actions">
              <button
                aria-label={`Editar tarjeta: ${card.interest}`}
                onClick={() => go(`/editar/${card.id}`)}
              >
                Editar
              </button>
              <button
                className="danger-text"
                aria-label={`Eliminar tarjeta: ${card.interest}`}
                onClick={() => {
                  update(current => ({
                    ...current,
                    cards: current.cards.filter(item => item.id !== card.id)
                  }));
                  notify("Tarjeta eliminada.");
                }}
              >
                Eliminar
              </button>
            </div>
          </div>
        )) : <p className="empty">No hay tarjetas. Añade una desde el muro.</p>}
      </details>

      <details>
        <summary>Eliminar mensajes de comunidades ({state.messages.length})</summary>
        {state.messages.map(message => (
          <div className="control-row" key={message.id}>
            <div>
              <strong>{message.alias} · {getCategory(message.category).name}</strong>
              <p>{message.text}</p>
            </div>
            <button
              className="danger-text"
              aria-label={`Eliminar mensaje de ${message.alias}: ${message.text}`}
              onClick={() => update(current => ({
                ...current,
                messages: current.messages.filter(item => item.id !== message.id)
              }))}
            >
              Eliminar
            </button>
          </div>
        ))}
        {!state.messages.length && <p className="empty">No quedan mensajes.</p>}
      </details>

      <details>
        <summary>Configuración del QR</summary>
        <form
          className="form-stack"
          noValidate
          onSubmit={event => {
            event.preventDefault();
            const value = publicUrl.trim();
            if (!isPublicUrl(value)) {
              setUrlError("Introduce una dirección http:// o https:// válida, sin credenciales.");
              return;
            }
            update(current => ({ ...current, publicUrl: value }));
            setUrlError("");
            notify("Dirección del QR actualizada.");
          }}
        >
          <label>
            Dirección accesible de la aplicación
            <input
              type="url"
              value={publicUrl}
              onChange={event => setPublicUrl(event.target.value)}
              placeholder="https://tu-sitio.example"
              maxLength={500}
            />
          </label>
          <p className="local-note">
            Si dejas este campo vacío, se usa VITE_PUBLIC_URL o la URL actual.
            En localhost, configura una dirección accesible desde el celular:
            por ejemplo, la IP del equipo en la misma red Wi-Fi.
          </p>
          <p className="break-word">Destino actual: {communityUrl}</p>
          {urlError && <p role="alert" className="error">{urlError}</p>}
          <button type="submit">Guardar dirección del QR</button>
        </form>
      </details>

      <section className="reset-box">
        <h3>Restablecer la demostración</h3>
        <p>
          Recupera los ejemplos y genera nuevas fechas futuras.
          Elimina las aportaciones, afinidades, membresías y ajustes de este navegador.
        </p>
        <button className="danger" onClick={onReset}>Restablecer datos iniciales</button>
      </section>
    </div>
  );
}

function QRPanel({ url }: { url: string }) {
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setImage("");
    setFailed(false);
    QRCode.toDataURL(url, { width: 180, margin: 4, errorCorrectionLevel: "M" })
      .then(value => { if (active) setImage(value); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [url]);

  return (
    <div className="qr-block">
      {image
        ? <img src={image} width={180} height={180} alt="QR para abrir las comunidades de Muro Conecta UCAL" />
        : <p>{failed ? "Usa el enlace para abrir las comunidades." : "Preparando QR…"}</p>}
      <a href={url}>Abrir comunidades</a>
    </div>
  );
}

function App() {
  const [state, setState] = useState<AppState>(readState);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [highlight, setHighlight] = useState("");
  const route = useRoute();

  const update: Update = change => setState(current => change(current));
  const notify = (message: string) => setToast(message);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!highlight) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`card-${highlight}`)?.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    }, 100);
    const clear = window.setTimeout(() => setHighlight(""), 1900);
    return () => {
      clearTimeout(timer);
      clearTimeout(clear);
    };
  }, [highlight]);

  const envUrl = import.meta.env.VITE_PUBLIC_URL;
  const configuredUrl = state.publicUrl ||
    (typeof envUrl === "string" && isPublicUrl(envUrl) ? envUrl : "");
  const url = new URL(configuredUrl || window.location.href);
  url.hash = "/comunidades";
  const communityUrl = url.href;

  const nextActivity = [...state.activities]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];

  const query = normalize(search.trim());
  const matches = (card: Card) =>
    normalize(`${card.alias} ${card.interest} ${card.message}`).includes(query);
  const matchingCards = state.cards.filter(matches);

  function saveCard(card: Card, editing: boolean) {
    update(current => ({
      ...current,
      profile: card.alias,
      cards: editing
        ? current.cards.map(item => item.id === card.id ? card : item)
        : [card, ...current.cards]
    }));
    setSearch("");
    go("/");
    setHighlight(card.id);
    notify(editing ? "Tarjeta actualizada." : `Tu tarjeta ya está en ${getCategory(card.category).name}.`);
  }

  function reset() {
    if (!window.confirm(
      "¿Restablecer la demostración? Se eliminarán las aportaciones y los cambios guardados en este navegador."
    )) return;
    setState(initialState());
    setSearch("");
    go("/");
    notify("Demostración restablecida. Ya puedes empezar un nuevo recorrido.");
  }

  const [section, id] = route.split("/").filter(Boolean);
  let modalTitle = "No encontramos esta vista";
  let modalContent: ReactNode = (
    <p>La dirección no corresponde a un contenido disponible. Cierra esta ventana para volver al muro.</p>
  );

  if (section === "publicar" && isCategory(id)) {
    modalTitle = "Añade tu tarjeta";
    modalContent = <CardForm category={id} profile={state.profile} onSave={card => saveCard(card, false)} />;
  }

  if (section === "editar") {
    const card = state.cards.find(item => item.id === id);
    if (card) {
      modalTitle = "Editar tarjeta";
      modalContent = (
        <CardForm
          category={card.category}
          profile={state.profile}
          existing={card}
          onSave={value => saveCard(value, true)}
        />
      );
    }
  }

  if (section === "categoria" && isCategory(id)) {
    const category = getCategory(id);
    const cards = state.cards.filter(item => item.category === id);
    modalTitle = category.name;
    modalContent = (
      <div className="form-stack">
        <p className="lead">{category.description}</p>
        <p>{cards.length} publicaciones</p>
        <div className="actions">
          <button className="primary" onClick={() => go(`/publicar/${id}`)}>
            <Plus size={18} aria-hidden="true" /> Añadir tarjeta
          </button>
          <button onClick={() => go(`/comunidades/${id}`)}>Ver comunidad</button>
        </div>
        <div className="notes-grid">
          {cards.map(card => <Note key={card.id} card={card} onClick={() => go(`/tarjeta/${card.id}`)} />)}
        </div>
        {!cards.length && <p className="empty">Sé la primera persona en compartir un interés aquí.</p>}
        <h3>Actividades relacionadas</h3>
        <ActivityList activities={state.activities.filter(item => item.category === id)} />
      </div>
    );
  }

  if (section === "tarjeta") {
    const card = state.cards.find(item => item.id === id);
    if (card) {
      modalTitle = card.interest;
      modalContent = (
        <div className="form-stack">
          <article className="full-note" style={{ backgroundColor: COLORS[card.color] }}>
            <p className="note-alias">{card.alias} · {getCategory(card.category).name}</p>
            <h3>{card.interest}</h3>
            <p>{card.message || "Esta tarjeta no incluye un mensaje adicional."}</p>
          </article>
          <div className="actions">
            <button
              className={card.liked ? "selected-button" : "primary"}
              aria-pressed={card.liked}
              onClick={() => update(current => ({
                ...current,
                cards: current.cards.map(item =>
                  item.id === card.id ? { ...item, liked: !item.liked } : item
                )
              }))}
            >
              <Heart size={18} fill={card.liked ? "currentColor" : "none"} aria-hidden="true" />
              También me interesa ({card.liked ? 1 : 0})
            </button>
            <button onClick={() => go(`/comunidades/${card.category}`)}>Ver comunidad</button>
          </div>
          <p className="muted">Puedes activar o retirar tu afinidad cuando quieras.</p>
          <h3>Actividades relacionadas</h3>
          <ActivityList activities={state.activities.filter(item => item.category === card.category)} />
        </div>
      );
    }
  }

  if (section === "comunidades" && !id) {
    modalTitle = "Encuentra tu comunidad";
    modalContent = (
      <div className="form-stack">
        <p className="lead">Explora comunidades por categoría.</p>
        <div className="community-grid">
          {CATEGORIES.map(category => {
            const Icon = ICONS[category.id];
            return (
              <button
                key={category.id}
                className="community-tile"
                onClick={() => go(`/comunidades/${category.id}`)}
              >
                <span className="community-icon" style={{ background: category.color, color: category.ink }}>
                  <Icon aria-hidden="true" />
                </span>
                <strong>{category.name}</strong>
                <span>{category.description}</span>
                {state.joined.includes(category.id) && <span className="member-label">✓ Ya formas parte</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (section === "comunidades" && isCategory(id)) {
    modalTitle = `Comunidad de ${getCategory(id).name}`;
    modalContent = <Community category={id} state={state} update={update} notify={notify} />;
  }

  if (section === "actividad") {
    const activity = state.activities.find(item => item.id === id);
    if (activity) {
      modalTitle = activity.title;
      modalContent = <ActivityDetail activity={activity} state={state} update={update} />;
    }
  }

  if (section === "proponer") {
    modalTitle = "Propón tu tema";
    modalContent = (
      <ProposalForm
        profile={state.profile}
        onSave={proposal => {
          update(current => ({
            ...current,
            profile: proposal.alias,
            proposals: [proposal, ...current.proposals]
          }));
          notify("Propuesta recibida con el estado “Propuesto”.");
          go(`/propuestas/${proposal.id}`);
        }}
      />
    );
  }

  if (section === "propuestas" && !id) {
    modalTitle = "Temas que pueden conectarnos";
    modalContent = (
      <div className="form-stack">
        <p>Las propuestas se revisan para evaluar su incorporación a la programación.</p>
        <button className="primary" onClick={() => go("/proponer")}>Proponer tema</button>
        {state.proposals.map(proposal => (
          <button className="proposal-row" key={proposal.id} onClick={() => go(`/propuestas/${proposal.id}`)}>
            <strong>{proposal.title}</strong>
            <span>{proposal.alias}</span>
            <span className="status-chip">{proposal.status}</span>
          </button>
        ))}
        {!state.proposals.length && <p className="empty">Comparte el primer tema que te gustaría explorar.</p>}
      </div>
    );
  }

  if (section === "propuestas" && id) {
    const proposal = state.proposals.find(item => item.id === id);
    if (proposal) {
      modalTitle = proposal.title;
      modalContent = <ProposalDetail proposal={proposal} />;
    }
  }

  if (section === "controles") {
    modalTitle = "Controles de demostración";
    modalContent = (
      <DemoControls
        state={state}
        update={update}
        notify={notify}
        onReset={reset}
        communityUrl={communityUrl}
      />
    );
  }

  return (
    <>
      <a className="skip-link" href="#wall-search">Ir a la búsqueda del muro</a>
      <div className="page-shell">
        <div className="topline">
          <span>UCAL CREW · Encuentra lo que te conecta</span>
          <span className="demo-label">Prototipo de demostración</span>
        </div>

        {storageError && (
          <p className="error" role="alert">
            No se pudieron guardar los cambios. Revisa que el navegador permita almacenamiento
            y tenga espacio disponible. Los cambios actuales podrían perderse al recargar.
          </p>
        )}

        <main className="wall">
          <div className="main-panel">
            <header className="brand-header">
              <span className="spark" aria-hidden="true">✦</span>
              <h1>MURO CONECTA UCAL</h1>
              <div className="crew-logo" aria-label="UCAL CREW">UCAL<br />CREW</div>
            </header>

            <div className="wall-toolbar">
              <div>
                <h2>Un interés puede ser el comienzo.</h2>
                <p>Elige una categoría, lee las tarjetas y comparte lo que te gusta.</p>
              </div>
              <label className="search-box">
                <Search size={20} aria-hidden="true" />
                <span className="sr-only">Buscar tarjetas</span>
                <input
                  id="wall-search"
                  type="search"
                  placeholder="Interés, mensaje o seudónimo"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </label>
              <p className="search-count" role="status">
                {query ? `${matchingCards.length} resultados` : `${state.cards.length} tarjetas para conectar`}
              </p>
              {query && matchingCards.length === 0 && (
                <div className="search-empty">
                  <p>No encontramos tarjetas. Prueba otra palabra o comparte tu propio interés.</p>
                  <button onClick={() => setSearch("")}>Limpiar búsqueda</button>
                </div>
              )}
            </div>

            <div className="category-grid">
              {CATEGORIES.map(category => {
                const Icon = ICONS[category.id];
                const allCards = state.cards.filter(card => card.category === category.id);
                const visibleCards = allCards.filter(matches);
                return (
                  <section
                    key={category.id}
                    className="category-panel"
                    aria-label={category.name}
                    style={{ "--category": category.color } as CSSProperties}
                  >
                    <h2 className="category-heading" style={{ background: category.color, color: category.ink }}>
                      <Icon aria-hidden="true" />
                      {category.name}
                    </h2>
                    <div className="example"><span>{category.example}</span></div>
                    <div className="pocket">
                      {visibleCards.slice(0, 2).map(card => (
                        <Note
                          key={card.id}
                          card={card}
                          highlight={highlight === card.id}
                          onClick={() => go(`/tarjeta/${card.id}`)}
                        />
                      ))}
                      {!visibleCards.length && (
                        <p className="empty">
                          {query ? "Sin coincidencias aquí." : "Este bolsillo espera tu primera tarjeta."}
                        </p>
                      )}
                    </div>
                    <div className="category-meta">
                      <span>{allCards.length} publicaciones</span>
                      <button
                        className="text-button"
                        aria-label={`Ver todas las tarjetas de ${category.name}`}
                        onClick={() => go(`/categoria/${category.id}`)}
                      >
                        Ver todas
                      </button>
                    </div>
                    <button className="add-card" onClick={() => go(`/publicar/${category.id}`)}>
                      <Plus size={17} aria-hidden="true" /> Añadir tarjeta
                    </button>
                    <button className="text-button community-access" onClick={() => go(`/categoria/${category.id}`)}>
                      <Users size={16} aria-hidden="true" /> Comunidad y actividades
                    </button>
                  </section>
                );
              })}
            </div>

            <div className="wall-bottom">
              <PrivacyNote />
              <div className="blank-cards" aria-hidden="true">
                {Object.entries(COLORS).map(([name, color]) => <span key={name} style={{ background: color }} />)}
              </div>
              <p>Tu próxima conexión puede empezar con una tarjeta.</p>
            </div>
          </div>

          <aside className="side-panel" aria-label="Conecta y participa">
            <section className="connect-section">
              <h2 className="side-title purple">CONECTA Y<br />PARTICIPA</h2>
              <QRPanel url={communityUrl} />
              <p className="side-invitation">Explora comunidades por categoría</p>
              <button className="primary full-width" onClick={() => go("/comunidades")}>
                <Users size={18} aria-hidden="true" /> Explorar comunidades
              </button>
            </section>

            <section className="next-section">
              <h2 className="side-title yellow">PRÓXIMA ACTIVIDAD</h2>
              {nextActivity ? (
                <article className="pinned-activity">
                  <span className="eyebrow">{getCategory(nextActivity.category).name}</span>
                  <h3>{nextActivity.title}</h3>
                  <p><CalendarDays size={16} aria-hidden="true" /> {formatDate(nextActivity.date)}</p>
                  <small>Hora de Lima</small>
                  <p><MapPin size={16} aria-hidden="true" /> {nextActivity.place} · Mesa {nextActivity.table}</p>
                  <button onClick={() => go(`/actividad/${nextActivity.id}`)}>Ver actividad</button>
                </article>
              ) : (
                <p className="empty">Aún no hay actividades. Propón un tema para comenzar.</p>
              )}
              <p className="side-caption">Puedes participar aquí.</p>
            </section>

            <section>
              <h2 className="side-title lime">PROPÓN TU TEMA</h2>
              <p className="side-invitation">¿No encuentras tu interés? Propón un tema</p>
              <div className="proposal-pocket">
                {state.proposals.slice(0, 2).map(proposal => (
                  <button
                    className="proposal-note"
                    key={proposal.id}
                    onClick={() => go(`/propuestas/${proposal.id}`)}
                  >
                    <Lightbulb size={20} aria-hidden="true" />
                    <strong>{proposal.title}</strong>
                    <span className="status-chip">{proposal.status}</span>
                  </button>
                ))}
                {!state.proposals.length && <p className="empty">Tu idea puede ser la primera.</p>}
              </div>
              <button className="full-width" onClick={() => go("/proponer")}>
                <Plus size={18} aria-hidden="true" /> Proponer tema
              </button>
              <button className="text-button full-width" onClick={() => go("/propuestas")}>
                Consultar propuestas y estados
              </button>
              <div className="status-legend">
                {PROPOSAL_STATES.map(status => <span key={status}>{status}</span>)}
              </div>
              <p className="local-note">
                Las propuestas se revisan para evaluar su incorporación a la programación.
              </p>
            </section>
          </aside>
        </main>

        <footer className="page-footer">
          <p>
            Prototipo de demostración. Los usuarios, las actividades y las publicaciones iniciales son ficticios.
            Las aportaciones se guardan en este navegador y no se comparten entre dispositivos.
          </p>
          <button className="text-button" onClick={() => go("/controles")}>Controles de demostración</button>
        </footer>
      </div>

      {route === "/" && toast && <div className="toast" role="status">{toast}</div>}
      {route !== "/" && (
        <Modal key={route} title={modalTitle} notice={toast}>
          {modalContent}
        </Modal>
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
