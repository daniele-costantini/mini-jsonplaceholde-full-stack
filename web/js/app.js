import * as api from "./api.js";
import * as ui from "./ui.js";

// ============================================================
// Stato dell'Applicazione
// ============================================================
let utenteSelezionato = null; // Memorizza { id, nome }
let postSelezionato = null;   // Memorizza { id, titolo }
let utenteInModifica = null;
let paginaCorrente = 1;
const LIMITE = 3;

// ============================================================
// Riferimenti DOM
// ============================================================
const sezioni = {
    utenti: document.getElementById("sezione-utenti"),
    post: document.getElementById("sezione-post"),
    commenti: document.getElementById("sezione-commenti"),
};

const navBottoni = {
    utenti: document.getElementById("nav-utenti"),
    post: document.getElementById("nav-post"),
    commenti: document.getElementById("nav-commenti"),
};

const liste = {
    utenti: document.getElementById("lista-utenti"),
    post: document.getElementById("lista-post"),
    commenti: document.getElementById("lista-commenti"),
};

const breadcrumbs = {
    post: document.getElementById("breadcrumb-post"),
    commenti: document.getElementById("breadcrumb-commenti"),
};

const titoli = {
    post: document.getElementById("titolo-post"),
    commenti: document.getElementById("titolo-commenti"),
};

// ============================================================
// Navigazione
// ============================================================
function mostraSezione(nome) {
    for (const [chiave, sezione] of Object.entries(sezioni)) {
        sezione.classList.toggle("nascosta", chiave !== nome);
        navBottoni[chiave].classList.toggle("attivo", chiave === nome);
    }
}

navBottoni.utenti.addEventListener("click", async () => {
    utenteSelezionato = null;
    paginaCorrente = 1; // Reset pagina
    mostraSezione("utenti");
    await caricaUtenti();
});

navBottoni.post.addEventListener("click", async () => {
    utenteSelezionato = null;
    paginaCorrente = 1; 
    breadcrumbs.post.innerHTML = "";
    titoli.post.textContent = "Post";
    document.getElementById("post-userId").value = "";
    mostraSezione("post");
    await caricaPost();
});

navBottoni.commenti.addEventListener("click", async () => {
    postSelezionato = null;
    breadcrumbs.commenti.innerHTML = "";
    titoli.commenti.textContent = "Commenti";
    document.getElementById("commento-postId").value = "";
    mostraSezione("commenti");
    await caricaCommenti();
});

// ============================================================
// Login
// ============================================================
document.getElementById("form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    try {
        const {token, utente} = await api.login(email, password);
        localStorage.setItem("token", token);
        localStorage.setItem("utente", JSON.stringify(utente));
        aggiornaStatoLogin();
    } catch (errore) {
        alert("Login fallito: " + errore.message);
    }
});

document.getElementById("btn-logout").addEventListener("click", logout);

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("utente");
    aggiornaStatoLogin();
}

function getUtenteLoggato() {
    const raw = localStorage.getItem("utente");
    return raw ? JSON.parse(raw) : null;
}

function aggiornaStatoLogin() {
    const utente = JSON.parse(localStorage.getItem("utente") || "null");
    document.getElementById("stato-login").textContent = utente ? `Loggato come ${utente.nome} ` : "Non sei autenticato"; 
    document.getElementById("form-utente").style.display = utente?.ruolo === "admin" ? "" : "none";
}

// ============================================================
// Statistiche
// ============================================================
async function aggiornaStatistiche() {
    try {
        const [utenti, post, commenti] = await Promise.all([
            api.ottieniUtenti(),
            api.ottieniPost(),
            api.ottieniCommenti()
        ]);
        // Nota: ottieniPost ora restituisce { dati, meta }. Se ti serve solo il conteggio totale, 
        // nel backend dovresti avere una rotta separata, altrimenti così conterà solo quelli in pagina.
        // Per semplicità qui lasciamo così o usiamo il meta.pagine se lo modifichi.
        const numPost = post.meta ? (post.meta.pagine * LIMITE) : post.length || 0; // Approssimazione per non rompere il tuo codice
        
        document.getElementById("statistiche").textContent =
            `Utenti: ${utenti.length} | Post: ~${numPost} | Commenti: ${commenti.length}`;
    } catch (err) {
        console.error("aggiornaStatistiche:", err);
    }
}

// ============================================================
// Logica Form Utente
// ============================================================
function compilaFormUtente(utente) {
    utenteInModifica = utente;
    document.getElementById("utente-nome").value = utente.nome;
    document.getElementById("utente-email").value = utente.email;
    document.getElementById("utente-citta").value = utente.citta || "";
    document.getElementById("utente-cf").value = utente.codiceFiscale || "";
    document.getElementById("utente-sesso").value = utente.sesso || "";
    document.getElementById("utente-nascita").value = utente.dataNascita || "";
    document.getElementById("utente-tel").value = utente.telefono || "";

    document.getElementById("titolo-form-utente").textContent = `✏️ Modifica: ${utente.nome}`;
    document.getElementById("btn-utente-submit").textContent = "Salva Modifiche";
    document.getElementById("btn-annulla-modifica").classList.remove("nascosta");
    document.getElementById("form-utente").scrollIntoView({ behavior: "smooth" });
}

function resetFormUtente() {
    utenteInModifica = null;
    document.getElementById("form-utente").reset();
    document.getElementById("titolo-form-utente").textContent = "👤 Nuovo Utente";
    document.getElementById("btn-utente-submit").textContent = "Crea Utente";
    document.getElementById("btn-annulla-modifica").classList.add("nascosta");
}

document.getElementById("form-utente").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dati = {
        nome: document.getElementById("utente-nome").value.trim(),
        email: document.getElementById("utente-email").value.trim(),
        citta: document.getElementById("utente-citta").value.trim(),
        codiceFiscale: document.getElementById("utente-cf").value.trim(),
        sesso: document.getElementById("utente-sesso").value,
        dataNascita: document.getElementById("utente-nascita").value || null,
        telefono: document.getElementById("utente-tel").value.trim()
    };

    try {
        if (utenteInModifica) {
            await api.aggiornaUtente(utenteInModifica.id, dati);
        } else {
            await api.creaUtente(dati);
        }
        resetFormUtente();
        await caricaUtenti();
        await aggiornaStatistiche();
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
});

// ============================================================
// Caricamento Dati e Paginazione
// ============================================================
async function caricaUtenti() {
    try {
        const utenti = await api.ottieniUtenti();
        ui.mostraUtenti(utenti, liste.utenti, {
            onVediPost: vediPostDiUtente,
            onElimina: eliminaUtente,
            onModifica: compilaFormUtente
        }, getUtenteLoggato());
    } catch (err) {
        ui.mostraErrore(err.message, liste.utenti);
    }
}

async function caricaPost(userId = utenteSelezionato?.id) {
    try {
        console.log(`Caricamento post - Pagina: ${paginaCorrente}, Utente: ${userId}`);

        const risultato = await api.ottieniPost(userId, paginaCorrente, LIMITE);
        
        ui.mostraPost(risultato.dati, liste.post, {
            onVediCommenti: vediCommentiDiPost,
            onElimina: eliminaPost,
        }, getUtenteLoggato());

        aggiornaBottoniPaginazione(risultato.meta);
    } catch (err) {
        ui.mostraErrore(err.message, liste.post);
    }
}

function aggiornaBottoniPaginazione(meta) {
    const btnPrec = document.getElementById("btn-precedente");
    const btnSucc = document.getElementById("btn-successiva");
    const info = document.getElementById("info-pagina");

    if (btnPrec) btnPrec.disabled = meta.pagina <= 1;
    if (btnSucc) btnSucc.disabled = meta.pagina >= meta.pagine;
    if (info) info.textContent = `Pagina ${meta.pagina} di ${meta.pagine}`;
}

document.getElementById("btn-precedente").addEventListener("click", () => {
    if (paginaCorrente > 1) {
        paginaCorrente--;
        caricaPost();
    }
});

document.getElementById("btn-successiva").addEventListener("click", () => {
    paginaCorrente++;
    caricaPost();
});

async function caricaCommenti(postId = postSelezionato?.id) {
    try {
        const commenti = await api.ottieniCommenti(postId);
        ui.mostraCommenti(commenti, liste.commenti, {
            onElimina: eliminaCommento,
        });
    } catch (err) {
        ui.mostraErrore(err.message, liste.commenti);
    }
}

// ============================================================
// Drill-down (Navigazione Gerarchica)
// ============================================================
async function vediPostDiUtente(utente) {
    paginaCorrente = 1; 
    utenteSelezionato = { id: utente.id, nome: utente.nome };
    titoli.post.textContent = `Post di ${utente.nome}`;
    breadcrumbs.post.innerHTML = `<a id="torna-utenti" style="cursor:pointer; color:blue; text-decoration:underline;">Utenti</a> &rarr; Post di ${utente.nome}`;
    document.getElementById("post-userId").value = utente.id;

    document.getElementById("torna-utenti").onclick = () => {
        utenteSelezionato = null;
        mostraSezione("utenti");
    };

    mostraSezione("post");
    await caricaPost(utente.id);
}

async function vediCommentiDiPost(post) {
    postSelezionato = { id: post.id, titolo: post.titolo };
    titoli.commenti.textContent = `Commenti al post: ${post.titolo}`;
    breadcrumbs.commenti.innerHTML = `<a id="torna-post" style="cursor:pointer; color:blue; text-decoration:underline;">Post</a> &rarr; Commenti`;
    document.getElementById("commento-postId").value = post.id;

    document.getElementById("torna-post").onclick = () => {
        postSelezionato = null;
        mostraSezione("post");
    };

    mostraSezione("commenti");
    await caricaCommenti(post.id);
}

// ============================================================
// Eliminazione
// ============================================================
async function eliminaUtente(id) {
    if (!confirm("Sei sicuro?")) return;
    try {
        await api.eliminaUtente(id);
        await caricaUtenti();
        await aggiornaStatistiche();
    } catch (err) { ui.mostraErrore(err.message, liste.utenti); }
}

async function eliminaPost(id) {
    if (!confirm("Sei sicuro?")) return;
    try {
        await api.eliminaPost(id);
        await caricaPost();
    } catch (err) { ui.mostraErrore(err.message, liste.post); }
}

async function eliminaCommento(id) {
    if (!confirm("Sei sicuro?")) return;
    try {
        await api.eliminaCommento(id);
        await caricaCommenti();
    } catch (err) { ui.mostraErrore(err.message, liste.commenti); }
}

// ============================================================
// Form Post e Commenti
// ============================================================
document.getElementById("form-post").addEventListener("submit", async (e) => {
    e.preventDefault();
    const inputId = document.getElementById("post-userId").value;
    const dati = {
        userId: parseInt(inputId),
        titolo: document.getElementById("post-titolo").value.trim(),
        corpo: document.getElementById("post-corpo").value.trim()
    };
    try {
        await api.creaPost(dati);
        e.target.reset();
        if (utenteSelezionato) document.getElementById("post-userId").value = utenteSelezionato.id;
        await caricaPost();
    } catch (err) { ui.mostraErrore(err.message, liste.post); }
});

document.getElementById("form-commento").addEventListener("submit", async (e) => {
    e.preventDefault();
    const inputId = document.getElementById("commento-postId").value;
    const dati = {
        postId: parseInt(inputId),
        nome: document.getElementById("commento-nome").value.trim(),
        email: document.getElementById("commento-email").value.trim(),
        corpo: document.getElementById("commento-corpo").value.trim()
    };
    try {
        await api.creaCommento(dati);
        e.target.reset();
        if (postSelezionato) document.getElementById("commento-postId").value = postSelezionato.id;
        await caricaCommenti();
    } catch (err) { ui.mostraErrore(err.message, liste.commenti); }
});

// ============================================================
// Ricerca e Inizializzazione
// ============================================================
document.getElementById("ricerca-utenti").addEventListener("input", (e) => {
    const testo = e.target.value.toLowerCase();
    const cards = document.querySelectorAll("#lista-utenti .card");
    cards.forEach(card => {
        card.style.display = card.textContent.toLowerCase().includes(testo) ? "" : "none";
    });
});

document.getElementById("btn-annulla-modifica").addEventListener("click", resetFormUtente);

// Avvio
aggiornaStatoLogin();
aggiornaStatistiche();
caricaUtenti();