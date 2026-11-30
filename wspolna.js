// Wspólna gra – konta i ogłoszenia (Firebase), wspólne dla PL i EN (2026-11-30).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendEmailVerification, sendPasswordResetEmail, deleteUser } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, writeBatch, serverTimestamp, collection, query, where,
  orderBy, onSnapshot, Timestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const L = document.documentElement.lang === "en" ? "en" : "pl";
const T = {
  pl: {
    tryby: ["Normal", "Koszmar", "Piekło", "Strefa Grozy", "Super Strefa Grozy", "Uber Strefa Grozy", "Uber Tristram", "Uber Starożytni"],
    infoWyl: "Zaloguj się, aby wstawić ogłoszenie o wspólnej grze.",
    infoZal: n => "Zalogowano jako " + n + ".",
    infoNiepotw: "Potwierdź adres e-mail (link w skrzynce), aby wstawiać ogłoszenia.",
    konto: "Konto", logowanie: "Logowanie", wyloguj: "Wyloguj", dodaj: "Dodaj ogłoszenie",
    nick: "Nick (3–16 znaków: litery, cyfry, _ -)", email: "E-mail", haslo: "Hasło (min. 6 znaków)", haslo2: "Powtórz hasło", hasloL: "Hasło",
    zaloz: "Załóż konto", zaloguj: "Zaloguj", zapomnialem: "Nie pamiętam hasła", pokazHaslo: "Pokaż hasło", ukryjHaslo: "Ukryj hasło",
    rejOk: "Konto założone. Wysłaliśmy link potwierdzający na e-mail (sprawdź też spam) – kliknij go, a potem „Odśwież” w panelu Konto.",
    resetOk: "Jeśli konto istnieje, wysłaliśmy e-mail z linkiem do zmiany hasła (sprawdź też spam).",
    podajEmail: "Wpisz e-mail powyżej.",
    zlyNick: "Nick: 3–16 znaków, tylko litery, cyfry, _ i -.", nickZajety: "Ten nick jest już zajęty.", rozneHasla: "Hasła się różnią.",
    kontoNick: "Nick", kontoEmail: "E-mail", kontoStatus: "Adres e-mail",
    potw: "potwierdzony", niepotw: "niepotwierdzony", wyslijPon: "Wyślij link", odswiez: "Odśwież", wyslano: "Wysłano link (sprawdź też spam).",
    tryb: "Cel", miejsca: "Wolne miejsca", gracze: "Liczba graczy (P1–P8)", poziomOd: "Poziom postaci od", poziomDo: "do", kontakt: "Kontakt", kontaktNick: "Nick / nazwa", inne: "Inne",
    opis: "Opis (do 300 znaków)", wygasa: "Ogłoszenie wygasa po", godz: h => h < 24 ? h + " h" : (h === 24 ? "24 h" : "3 dniach"),
    dodajBtn: "Dodaj ogłoszenie", dodano: "Ogłoszenie dodane.", maks3: "Masz już 3 aktywne ogłoszenia – usuń jedno, aby dodać nowe.",
    zlyPoziom: "Poziom: liczby 1–100, „od” nie większe niż „do”.", brakKontaktu: "Podaj kontakt.",
    brak: "Na razie nie ma żadnych ogłoszeń.", ladowanie: "Wczytywanie ogłoszeń…", usun: "Usuń", usunPyt: "Usunąć?", tak: "Tak", nie: "Nie",
    wolne: n => n + (n === 1 ? " wolne miejsce" : (n >= 2 && n <= 4 ? " wolne miejsca" : " wolnych miejsc")),
    poziom: (a, b) => "poziom " + a + "–" + b, kontaktP: "Kontakt: ",
    zaCzas: ms => "wygasa za " + (ms >= 3600e3 ? Math.floor(ms / 3600e3) + " h" : Math.max(1, Math.ceil(ms / 60e3)) + " min"),
    blad: "Coś poszło nie tak. Spróbuj ponownie.",
    bledy: { "auth/email-already-in-use": "Ten e-mail ma już konto.", "auth/invalid-email": "Nieprawidłowy e-mail.",
      "auth/weak-password": "Hasło jest za słabe (min. 6 znaków).", "auth/invalid-credential": "Zły e-mail lub hasło.",
      "auth/wrong-password": "Zły e-mail lub hasło.", "auth/user-not-found": "Zły e-mail lub hasło.",
      "auth/too-many-requests": "Za dużo prób. Spróbuj za chwilę.", "permission-denied": "Brak uprawnień (czy e-mail jest potwierdzony?)." },
  },
  en: {
    tryby: ["Normal", "Nightmare", "Hell", "Terror Zone", "Super Terror Zone", "Uber Terror Zone", "Uber Tristram", "Uber Ancients"],
    infoWyl: "Log in to post a multiplayer game announcement.",
    infoZal: n => "Logged in as " + n + ".",
    infoNiepotw: "Confirm your e-mail address (link in your inbox) to post announcements.",
    konto: "Account", logowanie: "Log in", wyloguj: "Log out", dodaj: "Add announcement",
    nick: "Nickname (3–16 characters: letters, digits, _ -)", email: "E-mail", haslo: "Password (min. 6 characters)", haslo2: "Repeat password", hasloL: "Password",
    zaloz: "Create account", zaloguj: "Log in", zapomnialem: "Forgot password", pokazHaslo: "Show password", ukryjHaslo: "Hide password",
    rejOk: "Account created. We sent a confirmation link to your e-mail (check spam too) – click it, then “Refresh” in the Account panel.",
    resetOk: "If the account exists, we sent an e-mail with a password reset link (check spam too).",
    podajEmail: "Enter your e-mail above.",
    zlyNick: "Nickname: 3–16 characters, only letters, digits, _ and -.", nickZajety: "This nickname is already taken.", rozneHasla: "Passwords do not match.",
    kontoNick: "Nickname", kontoEmail: "E-mail", kontoStatus: "E-mail address",
    potw: "confirmed", niepotw: "not confirmed", wyslijPon: "Resend link", odswiez: "Refresh", wyslano: "Link sent (check spam too).",
    tryb: "Goal", miejsca: "Open slots", gracze: "Player count (P1–P8)", poziomOd: "Character level from", poziomDo: "to", kontakt: "Contact", kontaktNick: "Nickname / name", inne: "Other",
    opis: "Description (up to 300 characters)", wygasa: "Expires after", godz: h => h < 72 ? h + " h" : "3 days",
    dodajBtn: "Add announcement", dodano: "Announcement added.", maks3: "You already have 3 active announcements – delete one to add a new one.",
    zlyPoziom: "Level: numbers 1–100, “from” not greater than “to”.", brakKontaktu: "Enter a contact.",
    brak: "There are no announcements yet.", ladowanie: "Loading announcements…", usun: "Delete", usunPyt: "Delete?", tak: "Yes", nie: "No",
    wolne: n => n + (n === 1 ? " open slot" : " open slots"),
    poziom: (a, b) => "level " + a + "–" + b, kontaktP: "Contact: ",
    zaCzas: ms => "expires in " + (ms >= 3600e3 ? Math.floor(ms / 3600e3) + " h" : Math.max(1, Math.ceil(ms / 60e3)) + " min"),
    blad: "Something went wrong. Please try again.",
    bledy: { "auth/email-already-in-use": "This e-mail already has an account.", "auth/invalid-email": "Invalid e-mail.",
      "auth/weak-password": "Password is too weak (min. 6 characters).", "auth/invalid-credential": "Wrong e-mail or password.",
      "auth/wrong-password": "Wrong e-mail or password.", "auth/user-not-found": "Wrong e-mail or password.",
      "auth/too-many-requests": "Too many attempts. Try again in a moment.", "permission-denied": "Not allowed (is your e-mail confirmed?)." },
  },
}[L];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = L;  // e-maile Firebase (potwierdzenie, reset hasła) w języku strony
const db = getFirestore(app);

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NICK_RE = /^[A-Za-z0-9_ąćęłńóśźżĄĆĘŁŃÓŚŹŻ-]{3,16}$/;
const blad = e => T.bledy[e && e.code] || T.blad;

let user = null, nick = null, admin = false, rejestracja = false;
let panel = null, ogloszenia = null;
let tryb = +(document.querySelector("[data-t].wyb")?.dataset.t || 0);

// ---------- przyciski konta ----------
function rysujKonto() {
  $("bKonto").textContent = T.konto;
  $("bLog").textContent = user ? T.wyloguj : T.logowanie;
  $("info").textContent = !user ? T.infoWyl : (!user.emailVerified ? T.infoNiepotw : T.infoZal(nick || user.email));
  $("dodajRzad").hidden = !(user && user.emailVerified && nick);
}
$("bKonto").addEventListener("click", e => { e.preventDefault(); pokaz(user ? "konto" : "rej"); });
$("bLog").addEventListener("click", async e => {
  e.preventDefault();
  if (user) { await signOut(auth); pokaz(null, true); } else pokaz("log");
});
$("bDodaj").addEventListener("click", e => { e.preventDefault(); pokaz("dodaj"); });

function pokaz(p, wymus) {
  panel = (!wymus && panel === p) ? null : p;
  const el = $("panel");
  el.hidden = !panel;
  // tabelka graczy: nad formularzem ogłoszenia, pod panelami logowania / konta
  const tg = document.querySelector(".tab-graczy");
  if (panel === "dodaj") el.before(tg); else el.after(tg);
  // przy otwartym formularzu dolny „Dodaj ogłoszenie” zbędny (formularz ma własny)
  $("dodajRzad").style.display = panel === "dodaj" ? "none" : "";
  if (!panel) { el.innerHTML = ""; return; }
  el.innerHTML = { rej: htmlRej, log: htmlLog, konto: htmlKonto, dodaj: htmlDodaj }[panel]();
  ({ rej: podepnijRej, log: podepnijLog, konto: podepnijKonto, dodaj: podepnijDodaj })[panel]();
  el.querySelectorAll('input[type="password"]').forEach(oko);
  if (wymus !== "bez-przewijania") el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
// ikonka oka przy haśle: pokaż / ukryj
const OKO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12z"/><circle cx="12" cy="12" r="3.2"/>';
const OKO_ZAKR = '<line x1="3" y1="21" x2="21" y2="3"/>';
function oko(inp) {
  const w = document.createElement("span"); w.className = "haslo";
  inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
  const b = document.createElement("button"); b.type = "button"; b.className = "oko";
  const rysuj = () => { const jawne = inp.type === "text"; b.innerHTML = OKO + (jawne ? OKO_ZAKR : "") + "</svg>"; b.title = b.ariaLabel = jawne ? T.ukryjHaslo : T.pokazHaslo; };
  b.addEventListener("click", () => { inp.type = inp.type === "password" ? "text" : "password"; rysuj(); inp.focus(); });
  rysuj(); w.appendChild(b);
}
const wynik = (t, ok) => { const w = $("wynik"); if (w) { w.textContent = t; w.classList.toggle("ok", !!ok); } };

// ---------- rejestracja ----------
const htmlRej = () => `<form class="formularz" id="f" novalidate>
  <label>${T.nick}<input name="nick" maxlength="16" autocomplete="nickname" required></label>
  <label>${T.email}<input name="email" type="email" autocomplete="email" required></label>
  <label>${T.haslo}<input name="h1" type="password" autocomplete="new-password" minlength="6" required></label>
  <label>${T.haslo2}<input name="h2" type="password" autocomplete="new-password" minlength="6" required></label>
  <div class="wroc"><button class="przycisk" type="submit">${T.zaloz}</button></div>
  <p class="wynik" id="wynik"></p></form>`;
function podepnijRej() {
  $("f").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, n = f.nick.value.trim(), btn = f.querySelector("button");
    if (!NICK_RE.test(n)) return wynik(T.zlyNick);
    if (f.h1.value !== f.h2.value) return wynik(T.rozneHasla);
    btn.disabled = true; wynik("…");
    try {
      if ((await getDoc(doc(db, "nicki", n.toLowerCase()))).exists()) { btn.disabled = false; return wynik(T.nickZajety); }
      rejestracja = true;
      const cred = await createUserWithEmailAndPassword(auth, f.email.value.trim(), f.h1.value);
      try {
        const b = writeBatch(db);
        b.set(doc(db, "uzytkownicy", cred.user.uid), { nick: n, utworzono: serverTimestamp() });
        b.set(doc(db, "nicki", n.toLowerCase()), { uid: cred.user.uid });
        await b.commit();
      } catch (err) {  // nick zajęty w międzyczasie – konto bez nicku usuwamy
        await deleteUser(cred.user).catch(() => {});
        rejestracja = false; btn.disabled = false;
        return wynik(err.code === "permission-denied" ? T.nickZajety : blad(err));
      }
      nick = n; rejestracja = false;
      await sendEmailVerification(cred.user).catch(() => {});
      rysujKonto();
      pokaz("konto", "bez-przewijania");
      wynik(T.rejOk, true);
    } catch (err) { rejestracja = false; btn.disabled = false; wynik(blad(err)); }
  });
}

// ---------- logowanie ----------
const htmlLog = () => `<form class="formularz" id="f" novalidate>
  <label>${T.email}<input name="email" type="email" autocomplete="email" required></label>
  <label>${T.hasloL}<input name="h" type="password" autocomplete="current-password" required></label>
  <div class="wroc"><button class="przycisk" type="submit">${T.zaloguj}</button></div>
  <p class="link"><a href="#" id="reset">${T.zapomnialem}</a></p>
  <p class="wynik" id="wynik"></p></form>`;
function podepnijLog() {
  $("f").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("button");
    btn.disabled = true; wynik("…");
    try { await signInWithEmailAndPassword(auth, f.email.value.trim(), f.h.value); pokaz(null, true); }
    catch (err) { btn.disabled = false; wynik(blad(err)); }
  });
  $("reset").addEventListener("click", async e => {
    e.preventDefault();
    const em = $("f").email.value.trim();
    if (!em) return wynik(T.podajEmail);
    try { await sendPasswordResetEmail(auth, em); wynik(T.resetOk, true); } catch (err) { wynik(err.code === "auth/user-not-found" ? T.resetOk : blad(err), err.code === "auth/user-not-found"); }
  });
}

// ---------- konto ----------
const htmlKonto = () => `<div class="formularz">
  <table class="dane"><tr><th>${T.kontoNick}</th><td>${esc(nick || "–")}</td></tr>
  <tr><th>${T.kontoEmail}</th><td>${esc(user.email)}</td></tr>
  <tr><th>${T.kontoStatus}</th><td>${user.emailVerified ? T.potw : T.niepotw}</td></tr></table>
  ${user.emailVerified ? "" : `<div class="rzad konto"><a class="przycisk" href="#" id="ponow">${T.wyslijPon}</a><a class="przycisk" href="#" id="odswiez">${T.odswiez}</a></div>`}
  <p class="wynik" id="wynik"></p></div>`;
function podepnijKonto() {
  $("ponow")?.addEventListener("click", async e => {
    e.preventDefault();
    try { await sendEmailVerification(user); wynik(T.wyslano, true); } catch (err) { wynik(blad(err)); }
  });
  $("odswiez")?.addEventListener("click", async e => {
    e.preventDefault();
    await user.reload(); await user.getIdToken(true);
    user = auth.currentUser; rysujKonto(); pokaz("konto", "bez-przewijania"); rysujListe();
  });
}

// ---------- dodawanie ogłoszenia ----------
const htmlDodaj = () => `<form class="formularz" id="f" novalidate>
  <div class="dwa">
    <label>${T.tryb}<select name="tryb">${T.tryby.map((t, i) => `<option value="${i}"${i === tryb ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label>${T.wygasa}<select name="godziny">${[2,6,24,72].map(h => `<option value="${h}"${h === 6 ? " selected" : ""}>${T.godz(h)}</option>`).join("")}</select></label>
  </div>
  <div class="dwa">
    <label>${T.gracze}<select name="gracze">${[1,2,3,4,5,6,7,8].map(n => `<option value="${n}">Players ${n}</option>`).join("")}</select></label>
    <label>${T.miejsca}<select name="miejsca">${[1,2,3,4,5,6,7].map(n => `<option>${n}</option>`).join("")}</select></label>
  </div>
  <div class="dwa">
    <label>${T.poziomOd}<input name="od" type="number" min="1" max="100" value="1"></label>
    <label>${T.poziomDo}<input name="do" type="number" min="1" max="100" value="100"></label>
  </div>
  <div class="dwa kontakt">
    <label>${T.kontakt}<select name="ktyp">${["Discord", "Steam", "BattleTag", "Reddit"].map(k => `<option>${k}</option>`).join("")}<option value="">${T.inne}</option></select></label>
    <label>${T.kontaktNick}<input name="kontakt" maxlength="48" required></label>
  </div>
  <label>${T.opis}<textarea name="opis" maxlength="300"></textarea></label>
  <div class="wroc"><button class="przycisk" type="submit">${T.dodajBtn}</button></div>
  <p class="wynik" id="wynik"></p></form>`;
function podepnijDodaj() {
  $("f").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("button");
    const od = parseInt(f.od.value, 10), dO = parseInt(f.do.value, 10), kontakt = (f.ktyp.value ? f.ktyp.value + ": " : "") + f.kontakt.value.trim(), kontaktPusty = !f.kontakt.value.trim();
    if (!(od >= 1 && od <= 100 && dO >= od && dO <= 100)) return wynik(T.zlyPoziom);
    if (kontaktPusty) return wynik(T.brakKontaktu);
    const teraz = Date.now();
    const zajete = (ogloszenia || []).filter(o => o.uid === user.uid && o.koniec > teraz).map(o => o.id);
    const slot = [1, 2, 3].map(n => user.uid + "_" + n).find(id => !zajete.includes(id));
    if (!slot) return wynik(T.maks3);
    btn.disabled = true; wynik("…");
    try {
      // token logowania pamięta stan sprzed kliknięcia linku w mailu – odśwież, jeśli jeszcze „niepotwierdzony”
      if (!(await user.getIdTokenResult()).claims.email_verified) { await user.reload(); await user.getIdToken(true); }
      const t = +f.tryb.value;
      await setDoc(doc(db, "ogloszenia", slot), {
        uid: user.uid, nick, tryb: t, miejsca: +f.miejsca.value, gracze: +f.gracze.value, poziomOd: od, poziomDo: dO,
        kontakt, opis: f.opis.value.trim().slice(0, 300), godziny: +f.godziny.value, jezyk: L, utworzono: serverTimestamp(),
      });
      ustawTryb(t);
      pokaz(null, true);
      $("lista").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (err) { btn.disabled = false; wynik(blad(err)); }
  });
}

// ---------- lista ogłoszeń ----------
function ustawTryb(t) {
  tryb = t;
  document.querySelectorAll("[data-t]").forEach(x => x.classList.toggle("wyb", +x.dataset.t === t));
  rysujListe();
}
document.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => ustawTryb(+b.dataset.t)));

function rysujListe() {
  const el = $("lista");
  if (!ogloszenia) { el.innerHTML = `<p class="pusto">${T.ladowanie}</p>`; return; }
  const teraz = Date.now();
  const lst = ogloszenia.filter(o => o.koniec > teraz);
  if (!lst.length) { el.innerHTML = `<p class="pusto">${T.brak}</p>`; return; }
  el.innerHTML = lst.map(o => `<div class="ogl">
    <div class="ogl-gora"><b>${esc(o.nick)}</b> <span class="jez">${o.jezyk === "en" ? "EN" : "PL"}</span>
      <span class="czas">${T.zaCzas(o.koniec - teraz)}</span></div>
    <div class="ogl-info"><span class="tryb nw">${T.tryby[o.tryb] || ""}</span> · ${o.gracze ? `<span class="nw">Players ${o.gracze}</span> · ` : ""}<span class="nw">${T.wolne(o.miejsca)}</span> · <span class="nw">${T.poziom(o.poziomOd, o.poziomDo)}</span></div>
    <div class="ogl-kontakt">${/^(Discord|Steam|BattleTag|Reddit): /.test(o.kontakt) ? "" : T.kontaktP}${esc(o.kontakt)}</div>
    ${o.opis ? `<div class="ogl-opis">${esc(o.opis)}</div>` : ""}
    ${user && (o.uid === user.uid || admin) ? `<span class="usun-box"><button class="usun" data-id="${esc(o.id)}">${T.usun}</button></span>` : ""}
  </div>`).join("");
}
$("lista").addEventListener("click", async e => {
  if (e.target.classList.contains("nie")) {  // „Nie” – wróć do „Usuń”
    const box = e.target.parentNode, u = box.querySelector(".usun");
    u.classList.remove("pewny"); u.textContent = T.usun; e.target.remove(); box.querySelector(".pyt")?.remove();
    return;
  }
  const id = e.target.dataset?.id;
  if (!id || !e.target.classList.contains("usun")) return;
  const b = e.target;
  if (!b.classList.contains("pewny")) {  // pierwsze kliknięcie: [Tak] [Nie]
    b.classList.add("pewny"); b.textContent = T.tak;
    const n = document.createElement("button"); n.className = "nie"; n.textContent = T.nie;
    b.after(n);
    return;
  }
  try { await deleteDoc(doc(db, "ogloszenia", id)); } catch (err) { b.textContent = blad(err); }
});

const q = query(collection(db, "ogloszenia"), where("utworzono", ">", Timestamp.fromMillis(Date.now() - 72 * 3600e3)), orderBy("utworzono", "desc"));
onSnapshot(q, snap => {
  ogloszenia = snap.docs.map(d => {
    const o = d.data({ serverTimestamps: "estimate" });
    const start = o.utworzono ? o.utworzono.toMillis() : Date.now();
    return { ...o, id: d.id, koniec: start + o.godziny * 3600e3 };
  });
  rysujListe();
}, () => { $("lista").innerHTML = `<p class="pusto">${T.blad}</p>`; });
setInterval(rysujListe, 60e3);

// ---------- stan logowania ----------
onAuthStateChanged(auth, async u => {
  user = u; nick = null; admin = false;
  if (u && u.emailVerified) {
    try { if (!(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true); } catch (_) {}
  }
  if (u && !rejestracja) {
    try { const s = await getDoc(doc(db, "uzytkownicy", u.uid)); nick = s.exists() ? s.data().nick : null; } catch (_) {}
    try { admin = (await getDoc(doc(db, "admini", u.uid))).exists(); } catch (_) {}
  }
  rysujKonto(); rysujListe();
  if (!u && (panel === "konto" || panel === "dodaj")) pokaz(null, true);
});
rysujKonto(); rysujListe();
