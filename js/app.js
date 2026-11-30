/* =========================================================
   CineBook – Cinema Ticket Booking System (UI Prototype)
   Plain JavaScript, no frameworks.
   Each section maps to a Java module – see docs/UI-DESIGN.md
   ========================================================= */

// =========================================================
// 1. DATA  (Java module: MovieAndLocation)
// =========================================================
const MOVIES = [
  { id: 1, title: "Avengers: Doomsday", genre: "Action / Sci-Fi",    duration: "2h 30m", rating: "PG-13", score: 8.7, icon: "🛡️", colors: ["#1a2a6c", "#b21f1f"] },
  { id: 2, title: "Spider-Man",         genre: "Action / Adventure", duration: "2h 15m", rating: "PG-13", score: 8.4, icon: "🕷️", colors: ["#c31432", "#240b36"] },
  { id: 3, title: "Inside Out 2",       genre: "Animation / Family", duration: "1h 40m", rating: "PG",    score: 8.1, icon: "😊", colors: ["#f7971e", "#8e2de2"] },
  { id: 4, title: "Dune: Part Three",   genre: "Sci-Fi / Drama",     duration: "2h 45m", rating: "PG-13", score: 8.9, icon: "🏜️", colors: ["#c79081", "#3a1c0b"] }
];

const LOCATIONS = [
  { id: 1, name: "Aeon Mall 1",         address: "Sothearos Blvd, Chamkarmon",  icon: "🏬" },
  { id: 2, name: "Aeon Mall 2",         address: "Sen Sok, Phnom Penh",         icon: "🏢" },
  { id: 3, name: "Aeon Mall 3",         address: "Mean Chey, Phnom Penh",       icon: "🏙️" },
  { id: 4, name: "Chip Mong Mega Mall", address: "Street 271, Phnom Penh",      icon: "🎪" },
  { id: 5, name: "Sorya Center Point",  address: "Street 63, Daun Penh",        icon: "🛍️" },
  { id: 6, name: "Exchange Square",     address: "Street 106, Daun Penh",       icon: "🏦" }
];

const SHOWTIMES = ["10:00 AM", "1:00 PM", "4:00 PM", "7:00 PM"];

// =========================================================
// 2. HALLS & PRICES  (Java module: HallAndSnacks)
// =========================================================
const HALLS = [
  { id: 1, name: "Hall 1", type: "2D",  price: 5.00,  icon: "🎞️", features: ["Standard digital screen", "Comfort seats", "Dolby 7.1 sound"] },
  { id: 2, name: "Hall 2", type: "3D",  price: 7.00,  icon: "🕶️", features: ["3D glasses included", "Large screen", "Dolby Atmos"] },
  { id: 3, name: "Hall 3", type: "VIP", price: 12.00, icon: "👑", features: ["Luxury recliner seats", "Free popcorn & drink", "Only 8 seats"] }
];

// Seats that are already taken (demo data)
const PRE_BOOKED = {
  "2D":  ["A3", "B4", "C1", "C2", "D5"],
  "3D":  ["A1", "B3", "B4", "D6"],
  "VIP": ["V2", "V7"]
};

// =========================================================
// 3. APPLICATION STATE  (Java module: BookingState)
// =========================================================
const state = { movie: null, location: null, date: null, time: null, hall: null, seats: [] };
const bookings = [];        // confirmed bookings this session
let nextBookingId = 1001;   // BK1001, BK1002, ...
let bookingMode = false;    // true while the customer is inside the booking flow

const STEPS       = ["movies", "location", "showtime", "hall", "seats", "confirm", "receipt"];
const STEP_LABELS = ["Movie", "Location", "Showtime", "Hall", "Seats", "Confirmation", "Receipt"];
const DATES       = buildDates(5);

function resetState() {
  state.movie = null; state.location = null; state.date = null;
  state.time = null;  state.hall = null;     state.seats = [];
}

// =========================================================
// 4. HELPERS
// =========================================================
const $ = (id) => document.getElementById(id);
const money = (n) => "$" + n.toFixed(2);

function buildDates(count) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const list = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    list.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      day: i === 0 ? "Today" : days[d.getDay()],
      num: String(d.getDate()).padStart(2, "0"),
      month: months[d.getMonth()],
      label: `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`
    });
  }
  return list;
}

function posterHTML(movie, size = "") {
  return `
    <div class="poster ${size}" style="background: linear-gradient(160deg, ${movie.colors[0]}, ${movie.colors[1]})">
      <span class="poster-tag">NOW SHOWING</span>
      <span class="poster-icon">${movie.icon}</span>
      <span class="poster-title">${movie.title}</span>
    </div>`;
}

function showToast(message, type = "info") {
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => (toast.className = "toast"), 3000);
}

function openModal({ icon, title, text, confirmText, cancelText, onConfirm }) {
  $("modalIcon").textContent = icon;
  $("modalTitle").textContent = title;
  $("modalText").textContent = text;
  $("modalConfirm").textContent = confirmText;
  $("modalCancel").textContent = cancelText;
  $("modalConfirm").onclick = () => { closeModal(); onConfirm(); };
  $("modalCancel").onclick = closeModal;
  $("modal").classList.remove("hidden");
}
function closeModal() { $("modal").classList.add("hidden"); }

// =========================================================
// 5. NAVIGATION
// =========================================================
function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === "screen-" + name));
  document.querySelectorAll(".context").forEach((el) => (el.innerHTML = contextHTML()));
  updateNav(name);
  updateProgress(name);
  window.scrollTo(0, 0);
}

function updateNav(name) {
  let active = "movies";
  if (name === "home" || name === "exit") active = "home";
  if (name === "bookings") active = "bookings";
  document.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("active", b.dataset.nav === active));
}

function updateProgress(name) {
  const bar = $("progress");
  const index = STEPS.indexOf(name);
  if (!bookingMode || index === -1) { bar.classList.add("hidden"); return; }
  bar.classList.remove("hidden");
  bar.innerHTML = STEP_LABELS.map((label, i) => {
    const done = i < index || name === "receipt";
    const cls = done ? "done" : i === index ? "active" : "";
    const line = i > 0 ? `<div class="step-line ${i <= index ? "done" : ""}"></div>` : "";
    return `${line}<div class="step ${cls}"><span class="step-dot">${done ? "✓" : i + 1}</span>${label}</div>`;
  }).join("");
}

// Chips showing what the customer picked so far
function contextHTML() {
  const items = [];
  if (state.movie)    items.push("🎬 " + state.movie.title);
  if (state.location) items.push("📍 " + state.location.name);
  if (state.date)     items.push("📅 " + state.date.label);
  if (state.time)     items.push("🕐 " + state.time);
  if (state.hall)     items.push(`🏛️ ${state.hall.name} · ${state.hall.type}`);
  return items.map((t) => `<span class="ctx-chip">${t}</span>`).join("");
}

function goHome()      { bookingMode = false; resetState(); renderHome(); showScreen("home"); }
function startBooking(){ bookingMode = true;  resetState(); renderMovies(); showScreen("movies"); }
function viewMovies()  { bookingMode = false; resetState(); renderMovies(); showScreen("movies"); }
function viewBookings(){ bookingMode = false; renderBookings(); showScreen("bookings"); }
function showExit()    { bookingMode = false; resetState(); showScreen("exit"); }

// =========================================================
// 6. HOME SCREEN
// =========================================================
function renderHome() {
  $("heroPosters").innerHTML = MOVIES.slice(0, 3).map((m) => posterHTML(m)).join("");
  $("featured").innerHTML = MOVIES.map((m) => `
    <div class="featured-item" onclick="selectMovie(${m.id})">
      ${posterHTML(m)}
      <h4>${m.title}</h4>
      <p>${m.genre} · <span class="rating">★ ${m.score}</span></p>
    </div>`).join("");
}

// =========================================================
// 7. MOVIE SELECTION
// =========================================================
function renderMovies() {
  $("moviesTitle").textContent = bookingMode ? "Choose a Movie" : "Now Showing";
  $("moviesSubtitle").textContent = bookingMode ? "Step 1 – pick the movie you want to watch" : "Browse all movies in our cinemas";
  $("movieGrid").innerHTML = MOVIES.map((m) => `
    <div class="movie-card">
      ${posterHTML(m)}
      <div class="movie-info">
        <h3>${m.title}</h3>
        <div class="meta">
          <span class="chip">${m.genre}</span>
        </div>
        <div class="meta">
          <span>⏱ ${m.duration}</span>
          <span>•</span>
          <span class="chip">${m.rating}</span>
          <span class="rating">★ ${m.score}</span>
        </div>
        <button class="btn btn-primary btn-block" onclick="selectMovie(${m.id})">Book Now</button>
      </div>
    </div>`).join("");
}

function selectMovie(id) {
  bookingMode = true;
  resetState();
  state.movie = MOVIES.find((m) => m.id === id);
  renderLocations();
  showScreen("location");
}

// =========================================================
// 8. LOCATION SELECTION
// =========================================================
function renderLocations() {
  $("locationGrid").innerHTML = LOCATIONS.map((l) => `
    <div class="select-card ${state.location && state.location.id === l.id ? "selected" : ""}">
      <div class="card-icon">${l.icon}</div>
      <h3>${l.name}</h3>
      <p class="muted">📍 ${l.address}</p>
      <p class="muted">3 halls · 2D · 3D · VIP</p>
      <button class="btn btn-primary btn-block" onclick="selectLocation(${l.id})">Select Location</button>
    </div>`).join("");
}

function selectLocation(id) {
  state.location = LOCATIONS.find((l) => l.id === id);
  renderLocations();
  renderShowtimes();
  showScreen("showtime");
}

// =========================================================
// 9. DATE & SHOWTIME SELECTION
// =========================================================
function renderShowtimes() {
  $("dateList").innerHTML = DATES.map((d) => `
    <button class="date-chip ${state.date && state.date.key === d.key ? "selected" : ""}" onclick="selectDate('${d.key}')">
      <span class="d">${d.day}</span>
      <span class="n">${d.num}</span>
      <span class="m">${d.month}</span>
    </button>`).join("");

  $("timeList").innerHTML = SHOWTIMES.map((t) => `
    <button class="time-btn ${state.time === t ? "selected" : ""}" onclick="selectTime('${t}')">${t}</button>`).join("");
}

function selectDate(key) {
  state.date = DATES.find((d) => d.key === key);
  renderShowtimes();
  showScreen("showtime");
}

function selectTime(time) {
  state.time = time;
  renderShowtimes();
  showScreen("showtime");
}

function goToHalls() {
  if (!state.date) { showToast("Please select a date.", "error"); return; }
  if (!state.time) { showToast("Please select a showtime.", "error"); return; }
  renderHalls();
  showScreen("hall");
}

// =========================================================
// 10. HALL SELECTION
// =========================================================
function renderHalls() {
  $("hallGrid").innerHTML = HALLS.map((h) => {
    const total = seatRows(h).flat().length;
    const free = total - getBookedSeats(h).length;
    return `
      <div class="select-card ${h.type === "VIP" ? "hall-vip" : ""} ${state.hall && state.hall.id === h.id ? "selected" : ""}">
        <div class="card-icon">${h.icon}</div>
        <p class="muted">${h.name}</p>
        <span class="hall-badge">${h.type}</span>
        <div class="price">${money(h.price)} <small>/ ticket</small></div>
        <ul class="features">${h.features.map((f) => `<li>${f}</li>`).join("")}</ul>
        <p class="muted">💺 ${free} of ${total} seats available</p>
        <button class="btn btn-primary btn-block" onclick="selectHall(${h.id})">Select ${h.name}</button>
      </div>`;
  }).join("");
}

function selectHall(id) {
  state.hall = HALLS.find((h) => h.id === id);
  state.seats = [];
  renderSeats();
  showScreen("seats");
}

// =========================================================
// 11. SEAT SELECTION  (Java module: SeatSelector)
// =========================================================

// 2D / 3D → 4 rows × 6 columns, VIP → 2 rows × 4 columns
function seatRows(hall) {
  if (hall.type === "VIP") {
    return [["V1", "V2", "V3", "V4"], ["V5", "V6", "V7", "V8"]];
  }
  return ["A", "B", "C", "D"].map((row) => [1, 2, 3, 4, 5, 6].map((col) => row + col));
}

// Unique key for one show: same movie + location + date + time + hall
function showKey(s) {
  return [s.movie.id, s.location.id, s.date.key, s.time, s.hall.id].join("|");
}

// Demo booked seats + seats confirmed by customers for this exact show
function getBookedSeats(hall = state.hall) {
  const key = showKey({ ...state, hall });
  const fromBookings = bookings.filter((b) => showKey(b) === key).flatMap((b) => b.seats);
  return [...PRE_BOOKED[hall.type], ...fromBookings];
}

function renderSeats() {
  const hall = state.hall;
  const isVip = hall.type === "VIP";
  const booked = getBookedSeats();

  $("seatHallTitle").textContent =
    `${hall.name} – ${hall.type} · ${isVip ? "2 rows × 4 seats" : "4 rows × 6 seats"} · ${money(hall.price)} per ticket`;

  $("seatMap").innerHTML = seatRows(hall).map((row) => {
    const label = isVip ? "" : row[0][0];
    const half = row.length / 2;
    const seats = row.map((id, i) => {
      let status = "available";
      if (booked.includes(id)) status = "booked";
      else if (state.seats.includes(id)) status = "selected";
      const aisle = i === half ? `<div class="aisle"></div>` : "";
      return `${aisle}<button class="seat ${status} ${isVip ? "vip" : ""}" title="Seat ${id}" onclick="toggleSeat('${id}')">${id}</button>`;
    }).join("");
    return `<div class="seat-row"><span class="row-label">${label}</span>${seats}<span class="row-label">${label}</span></div>`;
  }).join("");

  $("selectedSeats").innerHTML = state.seats.length
    ? state.seats.map((s) => `<span class="seat-chip">${s}</span>`).join("")
    : `<span class="muted">No seats selected yet – tap a green seat</span>`;

  $("seatSummary").innerHTML = summaryHTML(state);
}

function toggleSeat(id) {
  if (getBookedSeats().includes(id)) {
    showToast("This seat is already booked. Please select another seat.", "error");
    return;
  }
  const index = state.seats.indexOf(id);
  if (index === -1) state.seats.push(id);   // select
  else state.seats.splice(index, 1);        // unselect
  renderSeats();
}

function goToConfirm() {
  if (state.seats.length === 0) { showToast("Please select at least one seat.", "error"); return; }
  renderConfirm();
  showScreen("confirm");
}

// =========================================================
// 12. SUMMARY & PRICING
// =========================================================
function calcTotal(s) { return s.hall ? s.hall.price * s.seats.length : 0; }

function detailRows(s) {
  return [
    ["Movie",             s.movie ? s.movie.title : "—"],
    ["Cinema Location",   s.location ? s.location.name : "—"],
    ["Date",              s.date ? s.date.label : "—"],
    ["Showtime",          s.time || "—"],
    ["Hall Number",       s.hall ? s.hall.name : "—"],
    ["Hall Type",         s.hall ? s.hall.type : "—"],
    ["Selected Seats",    s.seats.length ? s.seats.join(", ") : "—"],
    ["Price per Ticket",  s.hall ? money(s.hall.price) : "—"],
    ["Number of Tickets", s.seats.length]
  ];
}

function summaryHTML(s) {
  const rows = detailRows(s).map(([k, v]) => `<div class="detail-row"><span>${k}</span><span>${v}</span></div>`).join("");
  const n = s.seats.length;
  return `
    ${rows}
    <div class="total-row"><span>Total Price</span><strong>${money(calcTotal(s))}</strong></div>
    <div class="calc">${s.hall.type} Ticket = ${money(s.hall.price)} · ${n} Ticket${n === 1 ? "" : "s"} = ${money(calcTotal(s))}</div>`;
}

// =========================================================
// 13. CONFIRMATION
// =========================================================
function renderConfirm() {
  const m = state.movie;
  $("confirmDetails").innerHTML = `
    <div class="confirm-movie">
      ${posterHTML(m, "sm")}
      <div>
        <h3>${m.title}</h3>
        <p class="muted">${m.genre} · ${m.duration}</p>
        <span class="chip">${state.hall.type} · ${state.seats.length} ticket(s)</span>
      </div>
    </div>
    ${summaryHTML(state)}`;
}

function askCancel() {
  openModal({
    icon: "⚠️",
    title: "Cancel Booking?",
    text: "Your selected seats will be released and you will return to the main menu.",
    confirmText: "Yes, Cancel",
    cancelText: "Keep Booking",
    onConfirm: () => { goHome(); showToast("Booking cancelled. Back to main menu.", "info"); }
  });
}

function confirmBooking() {
  const booking = {
    id: "BK" + nextBookingId++,
    movie: state.movie, location: state.location, date: state.date,
    time: state.time, hall: state.hall, seats: [...state.seats],
    total: calcTotal(state), status: "CONFIRMED"
  };
  bookings.push(booking);
  $("bookingCount").textContent = bookings.length;
  renderReceipt(booking, true);
  showScreen("receipt");
  showToast(`Booking ${booking.id} confirmed!`, "success");
}

// =========================================================
// 14. RECEIPT  (Java module: ReceiptDisplay)
// =========================================================
function renderReceipt(b, justBooked) {
  const cell = (label, value) => `<div><label>${label}</label><span>${value}</span></div>`;
  $("receipt").innerHTML = `
    ${justBooked ? `
      <div class="success-banner">
        <div class="success-icon">✓</div>
        <h2>Booking Successful!</h2>
        <p class="muted">Your digital ticket is ready.</p>
      </div>` : ""}
    <div class="ticket">
      <div class="ticket-head">
        <div class="ticket-logo">🎬 CineBook</div>
        <h2>Cinema Booking Receipt</h2>
        <div class="ticket-id">BOOKING ID: ${b.id}</div>
      </div>
      <div class="ticket-body">
        <h3>${b.movie.title}</h3>
        <p class="muted">${b.movie.genre} · ${b.movie.duration} · ${b.movie.rating}</p>
        <div class="ticket-grid">
          ${cell("Location", b.location.name)}
          ${cell("Date", b.date.label)}
          ${cell("Showtime", b.time)}
          ${cell("Hall", b.hall.name)}
          ${cell("Hall Type", b.hall.type)}
          ${cell("Seat Numbers", b.seats.join(", "))}
          ${cell("Ticket Price", money(b.hall.price))}
          ${cell("Tickets", b.seats.length)}
        </div>
      </div>
      <div class="ticket-cut"></div>
      <div class="ticket-foot">
        ${qrHTML(b.id)}
        <div class="ticket-total">
          <span class="muted">Total Price</span>
          <strong>${money(b.total)}</strong>
          <span class="status">✓ ${b.status}</span>
        </div>
      </div>
      <p class="ticket-note">Show this QR code at the cinema entrance.</p>
    </div>`;
}

// Decorative QR-style pattern (same booking ID → same pattern)
function qrHTML(text) {
  const N = 21;
  let seed = 0;
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const random = () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 16) & 1; };

  const finder = (r, c) => {
    for (const [or, oc] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
      const y = r - or, x = c - oc;
      if (y >= -1 && y <= 7 && x >= -1 && x <= 7) {
        if (y < 0 || x < 0 || y > 6 || x > 6) return false;         // white separator
        if (y === 0 || y === 6 || x === 0 || x === 6) return true;   // outer ring
        return y >= 2 && y <= 4 && x >= 2 && x <= 4;                 // center block
      }
    }
    return null;
  };

  let cells = "";
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const f = finder(r, c);
      const on = f !== null ? f : random() === 1;
      cells += `<i class="${on ? "on" : ""}"></i>`;
    }
  }
  return `<div class="qr">${cells}</div>`;
}

// =========================================================
// 15. MY BOOKINGS
// =========================================================
function renderBookings() {
  if (bookings.length === 0) {
    $("bookingList").innerHTML = `
      <div class="empty">
        <div class="exit-icon">🎟️</div>
        <h3>No bookings yet</h3>
        <p class="muted">Your confirmed tickets will appear here.</p>
        <button class="btn btn-primary" onclick="startBooking()">Book a Ticket</button>
      </div>`;
    return;
  }
  $("bookingList").innerHTML = bookings.slice().reverse().map((b) => `
    <div class="booking-item">
      ${posterHTML(b.movie, "sm")}
      <div class="info">
        <strong>${b.movie.title}</strong>
        <span class="muted">📍 ${b.location.name} · 📅 ${b.date.label} · 🕐 ${b.time}</span>
        <span class="muted">🏛️ ${b.hall.name} (${b.hall.type}) · 💺 ${b.seats.join(", ")}</span>
        <span class="status" style="align-self:flex-start">${b.id} · ${b.status}</span>
      </div>
      <span class="total">${money(b.total)}</span>
      <button class="btn btn-outline" onclick="viewReceipt('${b.id}')">View Ticket</button>
    </div>`).join("");
}

function viewReceipt(id) {
  bookingMode = false;
  renderReceipt(bookings.find((b) => b.id === id), false);
  showScreen("receipt");
}

// =========================================================
// 16. START APP
// =========================================================
document.querySelectorAll("[data-nav]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.nav;
    if (target === "home") goHome();
    else if (target === "movies") viewMovies();
    else viewBookings();
  });
});
$("logo").addEventListener("click", goHome);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

goHome();
