const icons = {
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
  patients: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 8v6m-3-3h6"/>',
  form: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6"/>',
  sparkle: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Zm7 12 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/>',
};

const app = document.querySelector("#app");
const state = {
  page: "home",
  editingId: null,
  query: "",
  statusFilter: "Semua status",
  patients: [],
};
let nextPatientNumber = 1;

const navigation = [
  { id: "home", label: "Beranda", icon: "home" },
  { id: "patients", label: "Data Pasien", icon: "patients" },
  { id: "form", label: "Formulir Pasien", icon: "form" },
];

function icon(name, className = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  svg.innerHTML = icons[name];
  return svg;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, action, className = "button", iconName) {
  const node = element("button", className, label);
  node.type = "button";
  node.dataset.action = action;
  if (iconName) node.prepend(icon(iconName));
  return node;
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function getToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function getStats() {
  const today = getToday();
  return {
    total: state.patients.length,
    today: state.patients.filter((patient) => patient.visitDate === today).length,
    waiting: state.patients.filter((patient) => patient.status === "Menunggu").length,
    completed: state.patients.filter((patient) => patient.status === "Selesai").length,
  };
}

function makeStat(label, value, note, iconName) {
  const card = element("article", "stat-card");
  const top = element("div", "stat-top");
  top.append(element("span", "stat-label", label));
  const iconWrap = element("span", "stat-icon");
  iconWrap.append(icon(iconName));
  top.append(iconWrap);
  card.append(top, element("p", "stat-value", String(value)), element("p", "stat-foot", note));
  return card;
}

function getFilteredPatients() {
  const query = state.query.trim().toLocaleLowerCase("id-ID");
  return state.patients.filter((patient) => {
    const matchesQuery =
      !query ||
      [patient.name, patient.medicalId, patient.phone, patient.complaint]
        .some((value) => value.toLocaleLowerCase("id-ID").includes(query));
    const matchesStatus =
      state.statusFilter === "Semua status" || patient.status === state.statusFilter;
    return matchesQuery && matchesStatus;
  });
}

function makePatientTable(patients, { actions = false } = {}) {
  const wrap = element("div", "table-wrap");
  const table = element("table", "patient-table");
  const head = document.createElement("thead");
  const headerRow = document.createElement("tr");
  ["Nama pasien", "ID pasien", "Tanggal kunjungan", "Keluhan", "Status"].forEach((label) => {
    headerRow.append(element("th", "", label));
  });
  if (actions) headerRow.append(element("th", "", "Aksi"));
  head.append(headerRow);
  const body = document.createElement("tbody");

  if (patients.length === 0) {
    const row = document.createElement("tr");
    const cell = element(
      "td",
      "empty-state",
      state.patients.length === 0
        ? "Belum ada data pasien. Tambahkan data pertama untuk memulai."
        : "Data pasien tidak ditemukan. Coba ubah kata kunci atau filter.",
    );
    cell.colSpan = actions ? 6 : 5;
    row.append(cell);
    body.append(row);
  } else {
    patients.forEach((patient) => {
      const row = document.createElement("tr");
      row.append(
        element("td", "patient-name", patient.name),
        element("td", "", patient.medicalId),
        element("td", "", formatDate(patient.visitDate)),
        element("td", "", patient.complaint),
      );
      const statusCell = document.createElement("td");
      const pill = element(
        "span",
        `status-pill status-${patient.status.toLocaleLowerCase("id-ID")}`,
        patient.status,
      );
      statusCell.append(pill);
      row.append(statusCell);

      if (actions) {
        const actionCell = document.createElement("td");
        const editButton = button("", "edit", "icon-button");
        editButton.setAttribute("aria-label", `Ubah data ${patient.name}`);
        editButton.dataset.id = patient.id;
        editButton.append(icon("edit"));
        const deleteButton = button("", "delete", "icon-button danger");
        deleteButton.setAttribute("aria-label", `Hapus data ${patient.name}`);
        deleteButton.dataset.id = patient.id;
        deleteButton.append(icon("trash"));
        actionCell.append(editButton, deleteButton);
        row.append(actionCell);
      }
      body.append(row);
    });
  }

  table.append(head, body);
  wrap.append(table);
  return wrap;
}

function makeHeader() {
  const sidebar = element("aside", "sidebar");
  const brand = element("a", "brand");
  brand.href = "#beranda";
  brand.dataset.page = "home";
  const mark = element("span", "brand-mark");
  mark.append(icon("heart"));
  const brandText = document.createElement("span");
  brandText.append(
    element("span", "brand-name", "Andi Nurul Fasilah"),
    element("span", "brand-caption", "Patient care dashboard"),
  );
  brand.append(mark, brandText);

  const navLabel = element("p", "nav-label", "Menu utama");
  const nav = element("nav", "nav-list");
  nav.setAttribute("aria-label", "Navigasi utama");
  navigation.forEach((item) => {
    const navButton = button(item.label, "navigate", "nav-item");
    navButton.dataset.page = item.id;
    navButton.append(icon(item.icon));
    nav.append(navButton);
  });

  const bottom = element("div", "sidebar-bottom");
  const help = element("div", "help-card");
  help.append(
    element("strong", "", "Tetap terorganisir"),
    element("p", "", "Catat kunjungan dan keluhan pasien dengan rapi dalam satu tempat."),
  );
  const user = element("div", "sidebar-user");
  const userInfo = document.createElement("div");
  userInfo.append(
    element("strong", "", "Andi Nurul Fasilah"),
    element("span", "", "Administrator"),
  );
  user.append(
    element("span", "avatar", "AN"),
    userInfo,
  );
  bottom.append(help, user);
  sidebar.append(brand, navLabel, nav, bottom);

  const main = element("main", "main-area");
  const topbar = element("header", "topbar");
  const crumbs = element("div", "breadcrumbs");
  crumbs.append(document.createTextNode("Dashboard  /  "));
  const currentCrumb = element("strong", "", "Beranda");
  currentCrumb.id = "current-crumb";
  crumbs.append(currentCrumb);
  const actions = element("div", "topbar-actions");
  const today = element("span", "today-label", new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date()));
  const divider = element("span", "topbar-divider");
  const avatar = element("span", "avatar", "AN");
  actions.append(today, divider, avatar);
  topbar.append(crumbs, actions);

  const content = element("section", "page-content");
  content.id = "page-content";
  content.setAttribute("aria-live", "polite");
  const toast = element("div", "toast");
  toast.id = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.hidden = true;
  main.append(topbar, content, toast);
  return [sidebar, main];
}

function renderHome() {
  const content = document.querySelector("#page-content");
  content.replaceChildren();

  const hero = element("section", "hero");
  const copy = element("div", "hero-content");
  copy.append(
    element("p", "eyebrow", "Ruang kerja yang lebih tertata"),
    element("h1", "", "Halo, Andi Nurul Fasilah!"),
    element(
      "p",
      "",
      "Kelola informasi kunjungan pasien dengan praktis, rapi, dan mudah diakses dari mana saja.",
    ),
    button("Tambah data pasien", "new-patient", "button button-white", "plus"),
  );
  const artwork = element("div", "hero-art");
  artwork.append(icon("heart"));
  hero.append(copy, artwork);

  const stats = getStats();
  const statGrid = element("section", "stats-grid");
  statGrid.setAttribute("aria-label", "Ringkasan data pasien");
  statGrid.append(
    makeStat("Total pasien", stats.total, "Seluruh data tercatat", "patients"),
    makeStat("Kunjungan hari ini", stats.today, "Jadwal pada hari ini", "calendar"),
    makeStat("Menunggu", stats.waiting, "Perlu ditangani", "clock"),
    makeStat("Selesai", stats.completed, "Kunjungan tuntas", "check"),
  );

  const panel = element("section", "panel");
  const panelHeading = element("div", "panel-heading");
  panelHeading.append(element("h2", "", "Pasien terbaru"), button("Lihat semua", "navigate", "text-link"));
  panelHeading.lastChild.dataset.page = "patients";
  panel.append(panelHeading, makePatientTable(state.patients.slice(-5).reverse()));

  content.append(hero, statGrid, panel);
}

function renderPatients() {
  const content = document.querySelector("#page-content");
  content.replaceChildren();
  const stats = getStats();
  const statGrid = element("section", "stats-grid");
  statGrid.append(
    makeStat("Total pasien", stats.total, "Seluruh data tercatat", "patients"),
    makeStat("Kunjungan hari ini", stats.today, "Jadwal pada hari ini", "calendar"),
    makeStat("Menunggu", stats.waiting, "Perlu ditangani", "clock"),
    makeStat("Selesai", stats.completed, "Kunjungan tuntas", "check"),
  );

  const header = element("div", "page-header");
  const heading = document.createElement("div");
  heading.append(
    element("p", "eyebrow", "Manajemen pasien"),
    element("h1", "", "Data Pasien"),
    element("p", "page-intro", "Lihat dan kelola catatan kunjungan pasien."),
  );
  header.append(heading, button("Tambah pasien", "new-patient", "button", "plus"));

  const panel = element("section", "panel");
  const toolbar = element("div", "toolbar");
  const search = element("div", "search-wrap");
  search.append(icon("search"));
  const searchInput = element("input", "input search-input");
  searchInput.type = "search";
  searchInput.placeholder = "Cari nama, ID, telepon, atau keluhan...";
  searchInput.setAttribute("aria-label", "Cari data pasien");
  searchInput.value = state.query;
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    refreshPatientTable();
  });
  search.append(searchInput);
  const filter = element("select", "select filter-select");
  filter.setAttribute("aria-label", "Filter berdasarkan status");
  ["Semua status", "Menunggu", "Dalam pemeriksaan", "Selesai"].forEach((status) => {
    const option = element("option", "", status);
    option.value = status;
    filter.append(option);
  });
  filter.value = state.statusFilter;
  filter.addEventListener("change", () => {
    state.statusFilter = filter.value;
    refreshPatientTable();
  });
  toolbar.append(search, filter);

  const tableContainer = element("div");
  tableContainer.id = "patient-table-container";
  panel.append(
    element("div", "panel-heading", ""),
    toolbar,
    tableContainer,
  );
  panel.querySelector(".panel-heading").append(
    element("h2", "", "Daftar pasien"),
    element("span", "stat-label", `${state.patients.length} data`),
  );
  content.append(header, statGrid, panel);
  refreshPatientTable();
}

function field({ label, name, type = "text", required = false, hint, options, full = false, value = "" }) {
  const wrapper = element("div", `form-field${full ? " form-field-full" : ""}`);
  const labelNode = element("label", "", label);
  labelNode.htmlFor = `field-${name}`;
  if (required) labelNode.append(element("span", "required-mark", " *"));
  wrapper.append(labelNode);

  let control;
  if (type === "textarea") {
    control = element("textarea", "textarea");
    control.rows = 3;
  } else if (type === "select") {
    control = element("select", "select");
    const placeholder = element("option", "", "Pilih...");
    placeholder.value = "";
    control.append(placeholder);
    options.forEach((optionText) => {
      const option = element("option", "", optionText);
      option.value = optionText;
      control.append(option);
    });
  } else {
    control = element("input", "input");
    control.type = type;
  }

  control.id = `field-${name}`;
  control.name = name;
  control.value = value;
  if (required) control.required = true;
  if (name === "nik") {
    control.inputMode = "numeric";
    control.pattern = "[0-9]{16}";
    control.maxLength = 16;
    control.title = "NIK harus terdiri dari 16 angka.";
  }
  if (name === "phone") {
    control.inputMode = "tel";
    control.maxLength = 16;
  }
  if (name === "visitDate") control.max = getToday();
  wrapper.append(control);
  if (hint) wrapper.append(element("p", "field-hint", hint));
  return wrapper;
}

function renderForm() {
  const content = document.querySelector("#page-content");
  content.replaceChildren();
  const patient = state.patients.find((item) => item.id === state.editingId);
  const header = element("div", "page-header");
  const heading = document.createElement("div");
  heading.append(
    element("p", "eyebrow", patient ? "Perbarui catatan" : "Catatan baru"),
    element("h1", "", patient ? "Ubah Data Pasien" : "Formulir Pasien"),
    element("p", "page-intro", "Lengkapi informasi pasien dan detail kunjungan."),
  );
  header.append(heading);

  const layout = element("div", "form-layout");
  const panel = element("section", "panel form-panel");
  const form = document.createElement("form");
  form.id = "patient-form";
  form.noValidate = false;
  const identityTitle = element("h2", "form-section-title", "Informasi pasien");
  const identityGrid = element("div", "form-grid");
  identityGrid.append(
    field({ label: "Nama lengkap", name: "name", required: true, value: patient?.name || "" }),
    field({ label: "NIK", name: "nik", required: true, hint: "Masukkan 16 angka.", value: patient?.nik || "" }),
    field({ label: "Tanggal lahir", name: "birthDate", type: "date", required: true, value: patient?.birthDate || "" }),
    field({ label: "Jenis kelamin", name: "gender", type: "select", required: true, options: ["Perempuan", "Laki-laki"], value: patient?.gender || "" }),
    field({ label: "Nomor telepon", name: "phone", type: "tel", required: true, value: patient?.phone || "" }),
    field({ label: "Alamat", name: "address", required: true, value: patient?.address || "" }),
  );

  const visitTitle = element("h2", "form-section-title");
  visitTitle.style.marginTop = "25px";
  visitTitle.textContent = "Informasi kunjungan";
  const visitGrid = element("div", "form-grid");
  visitGrid.append(
    field({ label: "Tanggal kunjungan", name: "visitDate", type: "date", required: true, value: patient?.visitDate || getToday() }),
    field({ label: "Status kunjungan", name: "status", type: "select", required: true, options: ["Menunggu", "Dalam pemeriksaan", "Selesai"], value: patient?.status || "Menunggu" }),
    field({ label: "Keluhan utama", name: "complaint", required: true, full: true, value: patient?.complaint || "" }),
    field({ label: "Catatan tambahan", name: "notes", type: "textarea", full: true, value: patient?.notes || "" }),
  );

  const actions = element("div", "form-actions");
  actions.append(
    button("Batal", "cancel-form", "button button-outline"),
    button(patient ? "Simpan perubahan" : "Simpan data pasien", "submit-form", "button", patient ? "check" : "plus"),
  );
  const submitButton = actions.lastChild;
  submitButton.type = "submit";
  form.append(identityTitle, identityGrid, visitTitle, visitGrid, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const normalizedNik = data.nik.trim();
    if (!/^\d{16}$/.test(normalizedNik)) {
      form.elements.nik.setCustomValidity("NIK harus terdiri dari 16 angka.");
      form.elements.nik.reportValidity();
      form.elements.nik.addEventListener("input", () => form.elements.nik.setCustomValidity(""), { once: true });
      return;
    }

    const duplicate = state.patients.some(
      (item) => item.nik === normalizedNik && item.id !== state.editingId,
    );
    if (duplicate) {
      form.elements.nik.setCustomValidity("NIK ini sudah terdaftar.");
      form.elements.nik.reportValidity();
      form.elements.nik.addEventListener("input", () => form.elements.nik.setCustomValidity(""), { once: true });
      return;
    }

    const updatedPatient = {
      ...data,
      nik: normalizedNik,
      id: state.editingId || `patient-${Date.now()}`,
      medicalId: patient?.medicalId || `PS-${String(nextPatientNumber++).padStart(4, "0")}`,
    };
    if (state.editingId) {
      state.patients = state.patients.map((item) =>
        item.id === state.editingId ? updatedPatient : item,
      );
    } else {
      state.patients.unshift(updatedPatient);
    }
    state.editingId = null;
    state.query = "";
    state.statusFilter = "Semua status";
    navigate("patients");
    showToast(patient ? "Perubahan data pasien tersimpan." : "Data pasien berhasil ditambahkan.");
  });
  panel.append(form);

  const aside = element("aside", "form-aside");
  const asideIcon = element("span", "form-aside-icon");
  asideIcon.append(icon("sparkle"));
  const asideCopy = document.createElement("div");
  asideCopy.append(
    element("h3", "", "Data pasien terlindungi"),
    element(
      "p",
      "",
      "Pastikan informasi yang dimasukkan sudah benar. Gunakan data pasien hanya untuk keperluan pencatatan yang sesuai.",
    ),
    element(
      "div",
      "notice",
      "Catatan: data hanya tersimpan sementara di halaman ini dan akan hilang saat halaman dimuat ulang.",
    ),
  );
  aside.append(asideIcon, asideCopy);
  layout.append(panel, aside);
  content.append(header, layout);
}

function refreshPatientTable() {
  const container = document.querySelector("#patient-table-container");
  if (!container) return;
  container.replaceChildren(makePatientTable(getFilteredPatients(), { actions: true }));
  const count = document.querySelector(".panel-heading .stat-label");
  if (count) count.textContent = `${getFilteredPatients().length} data`;
}

function navigate(page) {
  state.page = page;
  if (page !== "form") state.editingId = null;
  const activePage = page === "form" ? "form" : page;
  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.dataset.page === activePage;
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  const label = navigation.find((item) => item.id === activePage)?.label || "Beranda";
  document.querySelector("#current-crumb").textContent = label;
  if (page === "home") renderHome();
  else if (page === "patients") renderPatients();
  else renderForm();
}

let toastTimeout;
function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

function handleAction(event) {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, page, id } = target.dataset;
  if (action === "navigate") navigate(page);
  if (action === "new-patient") {
    state.editingId = null;
    navigate("form");
  }
  if (action === "cancel-form") navigate("patients");
  if (action === "edit") {
    state.editingId = id;
    navigate("form");
  }
  if (action === "delete") {
    const patient = state.patients.find((item) => item.id === id);
    if (!patient || !window.confirm(`Hapus data pasien ${patient.name}?`)) return;
    state.patients = state.patients.filter((item) => item.id !== id);
    renderPatients();
    showToast("Data pasien telah dihapus.");
  }
}

app.append(...makeHeader());
app.className = "app-shell";
app.addEventListener("click", handleAction);
navigate("home");
