(() => {
  const STATUSES = [
    { id: "pendiente", label: "Pendiente" },
    { id: "en_curso", label: "En curso" },
    { id: "pausada", label: "Pausada" },
    { id: "bloqueada", label: "Bloqueada" },
    { id: "terminada", label: "Terminada" },
  ];
  const STATUS_RANK = { bloqueada: 0, en_curso: 1, pendiente: 2, pausada: 3, terminada: 4 };
  const MONTHS = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
  ];
  const MONTHS_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const YEAR = 2027;
  const WHO_KEY = "trifulca-quien";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const els = {
    gate: document.getElementById("gate"),
    app: document.getElementById("app"),
    loginForm: document.getElementById("loginForm"),
    loginEmail: document.getElementById("loginEmail"),
    loginPass: document.getElementById("loginPass"),
    loginError: document.getElementById("loginError"),
    logoutBtn: document.getElementById("logoutBtn"),
    whoSelect: document.getElementById("whoSelect"),
    whoDot: document.getElementById("whoDot"),
    progress: document.getElementById("progress"),
    nav: document.getElementById("nav"),
    heroPhoto: document.getElementById("heroPhoto"),
    calTitle: document.getElementById("calTitle"),
    calMonths: document.getElementById("calMonths"),
    calGrid: document.getElementById("calGrid"),
    calDayLabel: document.getElementById("calDayLabel"),
    dayEntries: document.getElementById("dayEntries"),
    dayForm: document.getElementById("dayForm"),
    dayCard: document.getElementById("dayCard"),
    dayText: document.getElementById("dayText"),
    dayError: document.getElementById("dayError"),
    calPrev: document.getElementById("calPrev"),
    calNext: document.getElementById("calNext"),
    crew: document.getElementById("crew"),
    board: document.getElementById("board"),
    empty: document.getElementById("empty"),
    search: document.getElementById("search"),
    filterStatus: document.getElementById("filterStatus"),
    filterPerson: document.getElementById("filterPerson"),
    newCard: document.getElementById("newCard"),
    tallyDone: document.getElementById("tallyDone"),
    tallyTotal: document.getElementById("tallyTotal"),
    tallyBar: document.getElementById("tallyBar"),
    balance: document.getElementById("balance"),
    cajaForm: document.getElementById("cajaForm"),
    cajaKind: document.getElementById("cajaKind"),
    cajaAmount: document.getElementById("cajaAmount"),
    cajaText: document.getElementById("cajaText"),
    cajaError: document.getElementById("cajaError"),
    cajaList: document.getElementById("cajaList"),
    editor: document.getElementById("editor"),
    editorForm: document.getElementById("editorForm"),
    editorClose: document.getElementById("editorClose"),
    edTitle: document.getElementById("edTitle"),
    edDetail: document.getElementById("edDetail"),
    edStatus: document.getElementById("edStatus"),
    edAssignees: document.getElementById("edAssignees"),
    edNote: document.getElementById("edNote"),
    edTasks: document.getElementById("edTasks"),
    edTaskInput: document.getElementById("edTaskInput"),
    edTaskAdd: document.getElementById("edTaskAdd"),
    edComments: document.getElementById("edComments"),
    edComment: document.getElementById("edComment"),
    edCommentAdd: document.getElementById("edCommentAdd"),
    edDelete: document.getElementById("edDelete"),
    editorError: document.getElementById("editorError"),
    openDeck: document.getElementById("openDeck"),
    openDeckNav: document.getElementById("openDeckNav"),
    deck: document.getElementById("deck"),
    deckStage: document.getElementById("deckStage"),
    deckCount: document.getElementById("deckCount"),
    deckClose: document.getElementById("deckClose"),
    deckPrev: document.getElementById("deckPrev"),
    deckNext: document.getElementById("deckNext"),
  };

  const view = {
    month: 0,
    day: null,
    query: "",
    status: "",
    person: "",
  };
  let state = { people: [], cards: [], logs: [], moves: [] };
  let draft = null;
  let lenis = null;

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char]));
  }

  function money(amount) {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  function personById(id) {
    return state.people.find((person) => person.id === id) || null;
  }

  function assigneeIds(card) {
    if (Array.isArray(card.assigneeIds)) return card.assigneeIds;
    return card.assigneeId ? [card.assigneeId] : [];
  }

  function assignees(card) {
    return assigneeIds(card).map(personById).filter(Boolean);
  }

  function me() {
    return els.whoSelect.value;
  }

  function statusLabel(id) {
    return STATUSES.find((status) => status.id === id)?.label || id;
  }

  function showError(node, message) {
    node.hidden = !message;
    node.textContent = message || "";
  }

  let staticMode = false;
  const STATIC_STATE = "trifulca-static-state";
  const STATIC_SESSION = "trifulca-static-in";
  const STATIC_USER = "latrifulcaoficial@gmail.com";

  function uid() {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function clip(value, max) {
    return String(value ?? "").trim().slice(0, max);
  }

  function personOk(board, id) {
    return board.people.some((person) => person.id === id);
  }

  function enterStatic() {
    staticMode = true;
    document.body.classList.add("is-static");
    const note = document.getElementById("staticNote");
    if (note) note.hidden = false;
  }

  async function staticBoard() {
    const saved = localStorage.getItem(STATIC_STATE);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        localStorage.removeItem(STATIC_STATE);
      }
    }
    const response = await fetch("data/state.json");
    if (!response.ok) throw new Error("No se pudo cargar el tablero.");
    return response.json();
  }

  function writeStatic(board) {
    localStorage.setItem(STATIC_STATE, JSON.stringify(board));
  }

  function publicBoard(board) {
    return {
      people: board.people,
      cards: board.cards,
      logs: board.logs || [],
      moves: board.moves || [],
      notes: typeof board.notes === "string" ? board.notes : "",
    };
  }

  async function staticApi(path, options = {}) {
    const method = options.method || "GET";
    const body = options.body || {};
    if (path === "/api/login" && method === "POST") {
      const email = clip(body.email, 120).toLowerCase();
      if (email === STATIC_USER && body.password === STATIC_USER) {
        sessionStorage.setItem(STATIC_SESSION, "1");
        return {};
      }
      throw new Error("Email o contraseña incorrectos.");
    }
    if (path === "/api/logout" && method === "POST") {
      sessionStorage.removeItem(STATIC_SESSION);
      return {};
    }
    if (sessionStorage.getItem(STATIC_SESSION) !== "1") {
      showGate();
      throw new Error("auth");
    }

    const board = await staticBoard();
    board.logs = board.logs || [];
    board.moves = board.moves || [];

    if (path === "/api/state" && method === "GET") return { state: publicBoard(board) };

    if (path === "/api/cards" && method === "POST") {
      const card = {
        id: uid(),
        order: Date.now(),
        title: clip(body.title, 140) || "Nueva tarjeta",
        detail: "",
        status: "pendiente",
        assigneeIds: [],
        note: "",
        tasks: [],
        comments: [],
      };
      board.cards.push(card);
      writeStatic(board);
      return { state: publicBoard(board), card };
    }

    const cardMatch = path.match(/^\/api\/cards\/([a-z0-9-]+)$/i);
    if (cardMatch && method === "PATCH") {
      const card = board.cards.find((item) => item.id === cardMatch[1]);
      if (!card) throw new Error("No está la tarjeta.");
      if ("title" in body) card.title = clip(body.title, 140) || card.title;
      if ("detail" in body) card.detail = clip(body.detail, 2000);
      if ("note" in body) card.note = clip(body.note, 500);
      if ("status" in body && STATUSES.some((status) => status.id === body.status)) card.status = body.status;
      if ("assigneeIds" in body) {
        const ids = [];
        for (const id of Array.isArray(body.assigneeIds) ? body.assigneeIds : []) {
          if (personOk(board, id) && !ids.includes(id)) ids.push(id);
        }
        card.assigneeIds = ids;
      }
      if ("tasks" in body && Array.isArray(body.tasks)) {
        card.tasks = body.tasks
          .slice(0, 40)
          .map((task) => ({
            id: typeof task.id === "string" && task.id ? task.id : uid(),
            text: clip(task.text, 300),
            done: Boolean(task.done),
          }))
          .filter((task) => task.text);
      }
      writeStatic(board);
      return { state: publicBoard(board), card };
    }
    if (cardMatch && method === "DELETE") {
      board.cards = board.cards.filter((item) => item.id !== cardMatch[1]);
      board.logs = board.logs.map((log) => (log.cardId === cardMatch[1] ? { ...log, cardId: null } : log));
      writeStatic(board);
      return { state: publicBoard(board) };
    }

    const commentMatch = path.match(/^\/api\/cards\/([a-z0-9-]+)\/comments$/i);
    if (commentMatch && method === "POST") {
      const card = board.cards.find((item) => item.id === commentMatch[1]);
      const message = clip(body.text, 500);
      if (!card) throw new Error("No está la tarjeta.");
      if (!message || !personOk(board, body.personId)) throw new Error("Elegí quién comenta y escribí algo.");
      card.comments.push({
        id: uid(),
        personId: body.personId,
        text: message,
        at: new Date().toISOString(),
      });
      writeStatic(board);
      return { state: publicBoard(board), card };
    }

    const commentDelete = path.match(/^\/api\/cards\/([a-z0-9-]+)\/comments\/([a-z0-9]+)$/i);
    if (commentDelete && method === "DELETE") {
      const card = board.cards.find((item) => item.id === commentDelete[1]);
      if (!card) throw new Error("No está la tarjeta.");
      card.comments = card.comments.filter((comment) => comment.id !== commentDelete[2]);
      writeStatic(board);
      return { state: publicBoard(board), card };
    }

    if (path === "/api/logs" && method === "POST") {
      const message = clip(body.text, 240);
      const date = clip(body.date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !message || !personOk(board, body.personId)) {
        throw new Error("Falta el día, la persona o el texto.");
      }
      const cardId = body.cardId && board.cards.some((card) => card.id === body.cardId) ? body.cardId : null;
      board.logs.push({
        id: uid(),
        date,
        personId: body.personId,
        cardId,
        text: message,
        at: new Date().toISOString(),
      });
      writeStatic(board);
      return { state: publicBoard(board) };
    }

    const logMatch = path.match(/^\/api\/logs\/([a-z0-9]+)$/i);
    if (logMatch && method === "DELETE") {
      board.logs = board.logs.filter((log) => log.id !== logMatch[1]);
      writeStatic(board);
      return { state: publicBoard(board) };
    }

    if (path === "/api/moves" && method === "POST") {
      const amount = Number(body.amount);
      if (
        !["ingreso", "egreso"].includes(body.kind) ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !personOk(board, body.personId)
      ) {
        throw new Error("No se pudo guardar.");
      }
      board.moves.push({
        id: uid(),
        kind: body.kind,
        amount,
        text: clip(body.text, 200),
        personId: body.personId,
        date: /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : new Date().toISOString().slice(0, 10),
      });
      writeStatic(board);
      return { state: publicBoard(board) };
    }

    const moveMatch = path.match(/^\/api\/moves\/([a-z0-9]+)$/i);
    if (moveMatch && method === "DELETE") {
      board.moves = board.moves.filter((move) => move.id !== moveMatch[1]);
      writeStatic(board);
      return { state: publicBoard(board) };
    }

    if (path === "/api/notes" && method === "PATCH") {
      board.notes = clip(body.text, 4000);
      writeStatic(board);
      return { state: publicBoard(board) };
    }

    throw new Error("No se pudo guardar.");
  }

  async function api(path, options = {}) {
    if (staticMode) return staticApi(path, options);
    let response;
    try {
      response = await fetch(path, {
        method: options.method || "GET",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      enterStatic();
      return staticApi(path, options);
    }
    const type = response.headers.get("content-type") || "";
    if (!type.includes("application/json")) {
      enterStatic();
      return staticApi(path, options);
    }
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && path !== "/api/login") {
      showGate();
      throw new Error("auth");
    }
    if (!response.ok) throw new Error(data.error || "No se pudo guardar.");
    return data;
  }

  function showGate() {
    document.body.classList.remove("booting", "is-in");
    els.loginPass.value = "";
  }

  function showApp() {
    document.body.classList.remove("booting");
    document.body.classList.add("is-in");
  }

  function fillPeopleSelect(select, blankLabel) {
    const current = select.value;
    const options = [`<option value="">${esc(blankLabel)}</option>`]
      .concat(state.people.map((person) => `<option value="${person.id}">${esc(person.name)}</option>`));
    select.innerHTML = options.join("");
    if ([...select.options].some((option) => option.value === current)) select.value = current;
  }

  function paintWho() {
    const person = personById(me());
    els.whoDot.style.background = person ? person.color : "transparent";
  }

  function rememberWho() {
    localStorage.setItem(WHO_KEY, me());
    paintWho();
  }

  function cardProgress(card) {
    if (!card.tasks.length) return "";
    const done = card.tasks.filter((task) => task.done).length;
    return `${done}/${card.tasks.length}`;
  }

  function visibleCards() {
    const query = view.query.trim().toLowerCase();
    return state.cards
      .filter((card) => {
        if (view.status && card.status !== view.status) return false;
        if (view.person && !assigneeIds(card).includes(view.person)) return false;
        if (!query) return true;
        const blob = [card.title, card.detail, card.note, ...card.tasks.map((task) => task.text)]
          .join(" ")
          .toLowerCase();
        return blob.includes(query);
      })
      .sort((a, b) => (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9) || a.order - b.order);
  }

  function renderCrew() {
    els.crew.innerHTML = state.people
      .map((person) => {
        const open = state.cards.filter(
          (card) => assigneeIds(card).includes(person.id) && card.status !== "terminada",
        ).length;
        const on = view.person === person.id ? " is-on" : "";
        return `<button type="button" class="crew-person${on}" data-person="${person.id}">
          <i style="background:${person.color}"></i>
          <strong>${esc(person.name)}</strong>
          <span>${open}</span>
        </button>`;
      })
      .join("");
  }

  function renderBoard() {
    const cards = visibleCards();
    const done = state.cards.filter((card) => card.status === "terminada").length;
    els.tallyDone.textContent = String(done);
    els.tallyTotal.textContent = `/${state.cards.length}`;
    els.tallyBar.style.width = `${state.cards.length ? (done / state.cards.length) * 100 : 0}%`;
    els.empty.hidden = cards.length > 0;
    els.board.innerHTML = cards
      .map((card) => {
        const people = assignees(card);
        const progress = cardProgress(card);
        const who = people.length
          ? `<span class="assignee">${people
              .map((person) => `<i style="background:${person.color}"></i><span>${esc(person.name)}</span>`)
              .join("")}</span>`
          : `<span class="assignee is-free">Sin asignar</span>`;
        return `<article class="card in" role="button" tabindex="0" data-status="${card.status}" data-open="${card.id}">
          <header class="card-top">
            <span class="status status-${card.status}">${esc(statusLabel(card.status))}</span>
            ${who}
          </header>
          <h3>${esc(card.title)}</h3>
          <p class="card-text">${esc(card.detail)}</p>
          ${card.note ? `<p class="card-note">${esc(card.note)}</p>` : ""}
          <footer class="card-foot">
            <span>${progress ? `${progress} pasos` : "Sin pasos"}</span>
            <span>${card.comments.length} comentarios</span>
          </footer>
        </article>`;
      })
      .join("");
  }

  function dateKey(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function logsOn(key) {
    return state.logs.filter((log) => log.date === key);
  }

  function renderCalendar() {
    const monthName = MONTHS[view.month];
    els.calTitle.textContent = monthName;
    els.calMonths.innerHTML = MONTHS_SHORT.map((name, index) => {
      const prefix = `${YEAR}-${String(index + 1).padStart(2, "0")}`;
      const count = state.logs.filter((log) => log.date.startsWith(prefix)).length;
      const badge = count ? `<em>${count}</em>` : "";
      const on = index === view.month;
      return `<button type="button" class="cal-month${on ? " is-on" : ""}" data-month="${index}" aria-pressed="${on}">${name}${badge}</button>`;
    }).join("");

    const first = (new Date(YEAR, view.month, 1).getDay() + 6) % 7;
    const total = new Date(YEAR, view.month + 1, 0).getDate();
    const cells = [];
    for (let blank = 0; blank < first; blank += 1) cells.push(`<span class="day is-out"></span>`);
    for (let day = 1; day <= total; day += 1) {
      const weekDay = new Date(YEAR, view.month, day).getDay();
      const weekend = weekDay === 0 || weekDay === 6;
      const selected = view.day === day;
      const people = [...new Set(logsOn(dateKey(YEAR, view.month, day)).map((log) => log.personId))]
        .map(personById)
        .filter(Boolean)
        .slice(0, 4);
      const dots = people.length
        ? `<span class="day-marks">${people.map((person) => `<i style="background:${person.color}"></i>`).join("")}</span>`
        : "";
      cells.push(
        `<button type="button" class="day${weekend ? " is-weekend" : ""}${selected ? " is-selected" : ""}" data-day="${day}" aria-pressed="${selected}" aria-label="${day} de ${monthName}">
          <span>${day}</span>${dots}
        </button>`,
      );
    }
    els.calGrid.innerHTML = cells.join("");
    renderDay();
  }

  function renderDay() {
    if (!view.day) {
      els.calDayLabel.textContent = "Elegí un día";
      els.dayEntries.innerHTML = "";
      els.dayForm.hidden = true;
      return;
    }
    const key = dateKey(YEAR, view.month, view.day);
    els.calDayLabel.textContent = `${view.day} de ${MONTHS[view.month]}`;
    els.dayForm.hidden = false;
    const currentCard = els.dayCard.value;
    els.dayCard.innerHTML = [`<option value="">Sin tarjeta</option>`]
      .concat(state.cards.map((card) => `<option value="${card.id}">${esc(card.title)}</option>`))
      .join("");
    if ([...els.dayCard.options].some((option) => option.value === currentCard)) {
      els.dayCard.value = currentCard;
    }
    const entries = logsOn(key);
    els.dayEntries.innerHTML = entries.length
      ? entries
          .map((log) => {
            const person = personById(log.personId);
            const card = state.cards.find((item) => item.id === log.cardId);
            return `<li class="log">
              <i style="background:${person ? person.color : "#888"}"></i>
              <div>
                <strong>${esc(person ? person.name : "Alguien")}</strong>
                <p>${esc(log.text)}</p>
                ${card ? `<span>${esc(card.title)}</span>` : ""}
              </div>
              <button type="button" data-log="${log.id}" aria-label="Borrar anotación">×</button>
            </li>`;
          })
          .join("")
      : `<li class="cal-empty">Nada este día</li>`;
  }

  function renderCaja() {
    const balance = state.moves.reduce((total, move) => {
      return total + (move.kind === "ingreso" ? move.amount : -move.amount);
    }, 0);
    els.balance.textContent = money(balance);
    els.balance.classList.toggle("is-down", balance < 0);
    const rows = [...state.moves].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    els.cajaList.innerHTML = rows.length
      ? rows
          .map((move) => {
            const person = personById(move.personId);
            const sign = move.kind === "ingreso" ? "+" : "−";
            return `<li class="move move-${move.kind}">
              <div>
                <strong>${esc(move.text)}</strong>
                <span>${esc(move.date)} · ${esc(person ? person.name : "")}</span>
              </div>
              <em>${sign}${money(move.amount)}</em>
              <button type="button" data-move="${move.id}" aria-label="Borrar movimiento">×</button>
            </li>`;
          })
          .join("")
      : `<li class="cal-empty">Sin movimientos</li>`;
  }

  function render() {
    renderCrew();
    renderBoard();
    renderCalendar();
    renderCaja();
    paintWho();
  }

  function paintAssignees() {
    if (!draft) return;
    const ids = new Set(assigneeIds(draft));
    els.edAssignees.innerHTML = state.people
      .map((person) => {
        const on = ids.has(person.id);
        return `<button type="button" class="assignee-chip${on ? " is-on" : ""}" data-assign="${person.id}" aria-pressed="${on}">
          <i style="background:${person.color}"></i>${esc(person.name)}
        </button>`;
      })
      .join("");
  }

  function paintEditorLists() {
    if (!draft) return;
    els.edTasks.innerHTML = draft.tasks
      .map(
        (task) => `<li>
          <label>
            <input type="checkbox" data-task="${task.id}" ${task.done ? "checked" : ""} />
            <span>${esc(task.text)}</span>
          </label>
          <button type="button" data-drop-task="${task.id}" aria-label="Quitar paso">×</button>
        </li>`,
      )
      .join("");
    els.edComments.innerHTML = draft.comments.length
      ? draft.comments
          .map((comment) => {
            const person = personById(comment.personId);
            const when = new Date(comment.at).toLocaleString("es-AR", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });
            return `<li>
              <i style="background:${person ? person.color : "#888"}"></i>
              <div>
                <strong>${esc(person ? person.name : "")}</strong>
                <span>${esc(when)}</span>
                <p>${esc(comment.text)}</p>
              </div>
              <button type="button" data-comment="${comment.id}" aria-label="Borrar comentario">×</button>
            </li>`;
          })
          .join("")
      : `<li class="cal-empty">Sin comentarios</li>`;
  }

  function openEditor(card) {
    draft = structuredClone(card);
    els.edTitle.value = draft.title;
    els.edDetail.value = draft.detail;
    els.edNote.value = draft.note || "";
    els.edStatus.innerHTML = STATUSES.map(
      (status) => `<option value="${status.id}">${status.label}</option>`,
    ).join("");
    els.edStatus.value = draft.status;
    paintAssignees();
    showError(els.editorError, "");
    paintEditorLists();
    lenis?.stop();
    els.editor.showModal();
  }

  function closeEditor() {
    draft = null;
    if (els.editor.open) els.editor.close();
    lenis?.start();
  }

  async function patchDraft(partial) {
    if (!draft) return;
    showError(els.editorError, "");
    try {
      const data = await api(`/api/cards/${draft.id}`, { method: "PATCH", body: partial });
      state = data.state;
      draft = structuredClone(data.card);
      render();
      paintAssignees();
      paintEditorLists();
    } catch (error) {
      if (error.message !== "auth") showError(els.editorError, error.message);
    }
  }

  function requireMe(errorNode) {
    if (me()) return true;
    showError(errorNode, "Elegí quién sos, arriba.");
    els.whoSelect.focus();
    return false;
  }

  function bind() {
    els.openDeck.addEventListener("click", openDeck);
    els.openDeckNav.addEventListener("click", openDeck);
    els.deckClose.addEventListener("click", closeDeck);
    els.deckPrev.addEventListener("click", () => goDeck(0));
    els.deckNext.addEventListener("click", () => goDeck(deckIndex + 1));
    els.deckStage.addEventListener("click", async (event) => {
      const pillar = event.target.closest("[data-pillar]");
      if (pillar) {
        goDeck(Number(pillar.dataset.pillar) + 1);
        return;
      }
      const slide = event.target.closest("[data-slide]");
      if (slide) {
        goDeck(Number(slide.dataset.slide));
        return;
      }
      const item = event.target.closest("[data-item]");
      if (item) {
        deckItem = Number(item.dataset.item);
        renderDeck();
        return;
      }
      if (event.target.closest("#deckNotesEdit")) {
        notesEditing = true;
        renderDeck();
        document.getElementById("deckNotes")?.focus();
        return;
      }
      if (event.target.closest("#deckNotesSave")) {
        const field = document.getElementById("deckNotes");
        if (!field) return;
        try {
          const data = await api("/api/notes", { method: "PATCH", body: { text: field.value } });
          state = data.state;
          notesEditing = false;
          renderDeck();
        } catch (error) {
          if (error.message !== "auth") window.alert(error.message);
        }
      }
    });
    document.addEventListener("keydown", (event) => {
      if (els.deck.hidden) return;
      if (event.target instanceof HTMLTextAreaElement) return;
      if (event.key === "Escape") closeDeck();
      if (event.key === "ArrowRight") goDeck(deckIndex + 1);
      if (event.key === "ArrowLeft" && deckIndex > 0) goDeck(0);
    });

    els.loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      showError(els.loginError, "");
      try {
        await api("/api/login", {
          method: "POST",
          body: { email: els.loginEmail.value, password: els.loginPass.value },
        });
        els.loginPass.value = "";
        await bootData();
      } catch (error) {
        showError(els.loginError, error.message === "auth" ? "Email o contraseña incorrectos." : error.message);
      }
    });

    els.logoutBtn.addEventListener("click", async () => {
      await api("/api/logout", { method: "POST" }).catch(() => undefined);
      showGate();
    });

    els.whoSelect.addEventListener("change", rememberWho);

    els.calPrev.addEventListener("click", () => {
      view.month = (view.month + 11) % 12;
      view.day = null;
      renderCalendar();
    });
    els.calNext.addEventListener("click", () => {
      view.month = (view.month + 1) % 12;
      view.day = null;
      renderCalendar();
    });

    els.calMonths.addEventListener("click", (event) => {
      const button = event.target.closest("[data-month]");
      if (!button) return;
      view.month = Number(button.dataset.month);
      view.day = null;
      renderCalendar();
    });

    els.calGrid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-day]");
      if (!button) return;
      const day = Number(button.dataset.day);
      view.day = view.day === day ? null : day;
      renderCalendar();
      if (view.day && window.innerWidth < 900) {
        document.querySelector(".cal-side").scrollIntoView({ block: "start" });
      }
    });

    els.dayEntries.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-log]");
      if (!button) return;
      const data = await api(`/api/logs/${button.dataset.log}`, { method: "DELETE" });
      state = data.state;
      render();
    });

    els.dayForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      showError(els.dayError, "");
      if (!requireMe(els.dayError) || !view.day) return;
      try {
        const data = await api("/api/logs", {
          method: "POST",
          body: {
            date: dateKey(YEAR, view.month, view.day),
            personId: me(),
            cardId: els.dayCard.value || null,
            text: els.dayText.value,
          },
        });
        state = data.state;
        els.dayText.value = "";
        render();
      } catch (error) {
        if (error.message !== "auth") showError(els.dayError, error.message);
      }
    });

    els.crew.addEventListener("click", (event) => {
      const button = event.target.closest("[data-person]");
      if (!button) return;
      view.person = view.person === button.dataset.person ? "" : button.dataset.person;
      els.filterPerson.value = view.person;
      render();
      document.getElementById("objetivos").scrollIntoView({ block: "start" });
    });

    els.search.addEventListener("input", () => {
      view.query = els.search.value;
      renderBoard();
    });
    els.filterStatus.addEventListener("change", () => {
      view.status = els.filterStatus.value;
      renderBoard();
    });
    els.filterPerson.addEventListener("change", () => {
      view.person = els.filterPerson.value;
      render();
    });

    const openFromCard = (card) => {
      const found = state.cards.find((item) => item.id === card.dataset.open);
      if (found) openEditor(found);
    };
    els.board.addEventListener("click", (event) => {
      const card = event.target.closest("[data-open]");
      if (card) openFromCard(card);
    });
    els.board.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest("[data-open]");
      if (!card || event.target !== card) return;
      event.preventDefault();
      openFromCard(card);
    });

    els.newCard.addEventListener("click", async () => {
      const data = await api("/api/cards", { method: "POST", body: { title: "Nueva tarjeta" } });
      state = data.state;
      render();
      openEditor(data.card);
      els.edTitle.focus();
      els.edTitle.select();
    });

    els.editorForm.addEventListener("submit", (event) => event.preventDefault());
    els.editorClose.addEventListener("click", closeEditor);
    els.editor.addEventListener("close", () => {
      draft = null;
      lenis?.start();
    });

    const saveText = () => {
      if (!draft) return;
      const partial = {};
      if (els.edTitle.value.trim() && els.edTitle.value.trim() !== draft.title) partial.title = els.edTitle.value;
      if (els.edDetail.value !== draft.detail) partial.detail = els.edDetail.value;
      if (els.edNote.value !== (draft.note || "")) partial.note = els.edNote.value;
      if (Object.keys(partial).length) patchDraft(partial);
    };
    els.edTitle.addEventListener("change", saveText);
    els.edDetail.addEventListener("change", saveText);
    els.edNote.addEventListener("change", saveText);
    els.edStatus.addEventListener("change", () => patchDraft({ status: els.edStatus.value }));
    els.edAssignees.addEventListener("click", (event) => {
      const button = event.target.closest("[data-assign]");
      if (!button || !draft) return;
      const id = button.dataset.assign;
      const current = assigneeIds(draft);
      const next = current.includes(id) ? current.filter((item) => item !== id) : current.concat(id);
      patchDraft({ assigneeIds: next });
    });

    els.edTaskAdd.addEventListener("click", () => {
      const text = els.edTaskInput.value.trim();
      if (!draft || !text) return;
      draft.tasks.push({ id: `t${Date.now().toString(36)}`, text, done: false });
      els.edTaskInput.value = "";
      patchDraft({ tasks: draft.tasks });
    });
    els.edTaskInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        els.edTaskAdd.click();
      }
    });
    els.edTasks.addEventListener("click", (event) => {
      const drop = event.target.closest("[data-drop-task]");
      if (!drop || !draft) return;
      draft.tasks = draft.tasks.filter((task) => task.id !== drop.dataset.dropTask);
      patchDraft({ tasks: draft.tasks });
    });
    els.edTasks.addEventListener("change", (event) => {
      const box = event.target.closest("[data-task]");
      if (!box || !draft) return;
      const task = draft.tasks.find((item) => item.id === box.dataset.task);
      if (!task) return;
      task.done = box.checked;
      patchDraft({ tasks: draft.tasks });
    });

    els.edCommentAdd.addEventListener("click", async () => {
      if (!draft) return;
      showError(els.editorError, "");
      const text = els.edComment.value.trim();
      if (!text) return;
      if (!requireMe(els.editorError)) return;
      try {
        const data = await api(`/api/cards/${draft.id}/comments`, {
          method: "POST",
          body: { personId: me(), text },
        });
        state = data.state;
        draft = structuredClone(data.card);
        els.edComment.value = "";
        render();
        paintEditorLists();
      } catch (error) {
        if (error.message !== "auth") showError(els.editorError, error.message);
      }
    });

    els.edComments.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-comment]");
      if (!button || !draft) return;
      try {
        const data = await api(`/api/cards/${draft.id}/comments/${button.dataset.comment}`, { method: "DELETE" });
        state = data.state;
        draft = structuredClone(data.card);
        render();
        paintEditorLists();
      } catch (error) {
        if (error.message !== "auth") showError(els.editorError, error.message);
      }
    });

    els.edDelete.addEventListener("click", async () => {
      if (!draft) return;
      if (!window.confirm("¿Eliminar esta tarjeta?")) return;
      const data = await api(`/api/cards/${draft.id}`, { method: "DELETE" });
      state = data.state;
      closeEditor();
      render();
    });

    els.cajaForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      showError(els.cajaError, "");
      if (!requireMe(els.cajaError)) return;
      try {
        const data = await api("/api/moves", {
          method: "POST",
          body: {
            kind: els.cajaKind.value,
            amount: Number(els.cajaAmount.value),
            text: els.cajaText.value,
            personId: me(),
            date: new Date().toISOString().slice(0, 10),
          },
        });
        state = data.state;
        els.cajaAmount.value = "";
        els.cajaText.value = "";
        renderCaja();
      } catch (error) {
        if (error.message !== "auth") showError(els.cajaError, error.message);
      }
    });

    els.cajaList.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-move]");
      if (!button) return;
      const data = await api(`/api/moves/${button.dataset.move}`, { method: "DELETE" });
      state = data.state;
      renderCaja();
    });

    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href^='#']");
      if (!link) return;
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: target.id === "top" ? 0 : -72, duration: 1.05 });
      else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  }

  function setupScroll() {
    const onScroll = (scroll) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      els.progress.style.transform = `scaleX(${max > 0 ? scroll / max : 0})`;
      els.nav.classList.toggle("is-scrolled", scroll > 12);
      if (!reduced && scroll < window.innerHeight * 1.2) {
        els.heroPhoto.style.transform = `translate3d(0, ${scroll * 0.28}px, 0) scale(1.08)`;
      }
    };
    if (reduced || typeof window.Lenis !== "function") {
      window.addEventListener("scroll", () => onScroll(window.scrollY), { passive: true });
      return;
    }
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ({ scroll }) => onScroll(scroll));
    const raf = (time) => {
      lenis.raf(time);
      window.requestAnimationFrame(raf);
    };
    window.requestAnimationFrame(raf);
  }

  async function bootData() {
    const data = await api("/api/state");
    state = data.state;
    fillPeopleSelect(els.whoSelect, "Quién sos");
    const saved = localStorage.getItem(WHO_KEY) || "";
    if (state.people.some((person) => person.id === saved)) els.whoSelect.value = saved;
    els.filterStatus.innerHTML = [`<option value="">Estado</option>`]
      .concat(STATUSES.map((status) => `<option value="${status.id}">${status.label}</option>`))
      .join("");
    fillPeopleSelect(els.filterPerson, "Persona");
    els.filterPerson.value = view.person;
    showApp();
    render();
  }

  const DEFAULT_NOTES = `Muchas de estas cosas implican un egreso: show multipista, ropa para unificar la estética, posibles cursos, plugins, suscripciones a IA, sesiones y otro contenido, la subida a plataformas, publicidades.

Un objetivo es una buena temporada en septiembre, octubre, noviembre y diciembre de 2027. Lo que entre antes se reparte así: 30% de ganancia y 70% de inversión, a decidir entre todos.

Todos los shows necesitan por lo menos un stage. No podemos estar más de 10 minutos con los instrumentos arriba del escenario. Hay que chequear todo y recién ahí subirnos. Puede ser una persona extra, como el Gula, o el mismo Chelo con un plus.

De cada show se reparte plata en partes iguales para movilidad, sea nafta o Uber. Uses o no uses ese servicio, a cada uno le corresponde.

Se reparte un tercio de lo ganado hasta el momento en partes iguales. Los otros dos tercios se les pagan a las personas que van a trabajar en lo descrito, durante los primeros 45 días del año.`;

  const PILLARS = [
    {
      title: "Generación de canciones",
      lead: "El proceso completo, desde la composición hasta la canción terminada para subir a plataformas.",
      items: [
        "Juntar todos los stems disponibles",
        "Decidir qué se regraba y qué no",
        "Grabación de voces",
        "Mezcla",
        "Master",
        "Pasar el archivo terminado a otro equipo",
        "Suscripción a IA o plugins que hagan falta",
      ],
    },
    {
      title: "Redes sociales",
      lead: "Objetivo principal: encontrar una forma de comunicación efectiva y original.",
      items: [
        "Gestión de la generación de contenido",
        "Calendarizar, antes de la salida de la canción, un contenido donde la canción ya suene",
        "Ideas como sesiones enteras de combos o canciones con invitados",
        "Gestión de contenido en cada show en vivo",
      ],
    },
    {
      title: "Show en vivo",
      lead: "Cinco combos de 5 a 10 minutos arman el show: reguetón retro, cumbia retro, casamiento, pop y actual.",
      items: [
        "Estética de vestimenta: camisetas de fútbol retro y jeans",
        "Que todos tengan sistema de monitoreo",
        "Creación de 5 combos: reguetón retro, cumbia retro, casamiento, pop (Día de enero, Airbag, Tan Biónica) y actual. Cada combo dura entre 5 y 10 minutos",
        "Micrófonos para todos",
        "Actualización del rider técnico",
        "Grabación del show multipista para reemplazos y pistas en vivo",
        "Gestión de pistas en vivo: si hace falta una computadora y quién las dispara",
        "Gestión de ensayos",
      ],
    },
    {
      title: "Contrataciones y gestión administrativa",
      lead: "Contestar, buscar fechas, decidir plata y sostener el equipo.",
      items: [
        "Contestar consultas",
        "Buscar posibilidades de toque",
        "Decidir presupuestos",
        "Registro de ingresos y egresos",
        "Gestión de la sociedad",
        "Gestión del equipo de trabajo",
      ],
    },
  ];

  let deckIndex = 0;
  let deckItem = 0;
  let notesEditing = false;

  function notesText() {
    return state.notes && state.notes.trim() ? state.notes : DEFAULT_NOTES;
  }

  function renderDeck() {
    const total = PILLARS.length + 2;
    els.deckCount.textContent = `${deckIndex + 1} / ${total}`;
    els.deckPrev.disabled = deckIndex === 0;
    els.deckPrev.textContent = deckIndex === 0 ? "Anterior" : "Menú";
    els.deckNext.textContent = deckIndex === total - 1 ? "Cerrar" : "Siguiente";

    if (deckIndex === 0) {
      els.deckStage.innerHTML = `<p class="deck-kicker">Reunión</p>
        <h2 class="deck-title">La Trifulca 2027</h2>
        <p class="deck-lead">Cuatro pilares. Tocá uno para entrar.</p>
        <div class="pillar-grid">
          ${PILLARS.map(
            (pillar, index) => `<button type="button" class="pillar-card" data-pillar="${index}">
              <strong>${esc(pillar.title)}</strong>
              <span>${esc(pillar.lead)}</span>
            </button>`,
          ).join("")}
          <button type="button" class="pillar-card" data-slide="${total - 1}">
            <strong>Plata y show</strong>
            <span>Egresos, temporada, stage, movilidad y el reparto.</span>
          </button>
        </div>`;
      return;
    }

    if (deckIndex === total - 1) {
      els.deckStage.innerHTML = `<p class="deck-kicker">Notas</p>
        <h2 class="deck-title">Plata y show</h2>
        ${
          notesEditing
            ? `<textarea class="deck-notes-edit" id="deckNotes" maxlength="4000">${esc(notesText())}</textarea>
               <div class="deck-notes-actions">
                 <button class="btn btn-cyan" id="deckNotesSave" type="button">Guardar</button>
               </div>`
            : `<p class="deck-notes">${esc(notesText())}</p>
               <div class="deck-notes-actions">
                 <button class="btn btn-ghost" id="deckNotesEdit" type="button">Editar</button>
               </div>`
        }`;
      return;
    }

    const pillar = PILLARS[deckIndex - 1];
    els.deckStage.innerHTML = `<p class="deck-kicker">Pilar ${deckIndex}</p>
      <h2 class="deck-title">${esc(pillar.title)}</h2>
      <p class="deck-lead">${esc(pillar.lead)}</p>
      <div class="deck-items">
        ${pillar.items
          .map(
            (item, index) => `<button type="button" class="deck-item${index === deckItem ? " is-on" : ""}" data-item="${index}">
              <strong>${String(index + 1).padStart(2, "0")}</strong>
              <span>${esc(item)}</span>
            </button>`,
          )
          .join("")}
      </div>`;
  }

  function openDeck() {
    deckIndex = 0;
    deckItem = 0;
    notesEditing = false;
    els.deck.hidden = false;
    renderDeck();
    lenis?.stop();
  }

  function closeDeck() {
    els.deck.hidden = true;
    notesEditing = false;
    if (!els.editor.open) lenis?.start();
  }

  function goDeck(next) {
    const total = PILLARS.length + 2;
    if (next >= total) {
      closeDeck();
      return;
    }
    deckIndex = Math.max(0, next);
    deckItem = 0;
    notesEditing = false;
    renderDeck();
    els.deckStage.scrollTop = 0;
  }

  bind();
  setupScroll();
  api("/api/state")
    .then((data) => {
      state = data.state;
      return bootData();
    })
    .catch(() => showGate());
})();
