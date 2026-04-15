// js/ui.js — Funzioni di rendering DOM
//
// Ogni funzione riceve dati + contenitore + callbacks.
// Nessuna chiamata API qui — solo costruzione HTML.

// ============================================================
// Helper
// ============================================================

export function pulisciContenitore(contenitore) {
    contenitore.innerHTML = "";
}

export function mostraErrore(messaggio, contenitore) {
    const div = document.createElement("div");
    div.className = "errore";
    div.textContent = messaggio;
    contenitore.prepend(div);

    // Rimuovi dopo 4 secondi
    setTimeout(() => div.remove(), 4000);
}

function mostraVuoto(contenitore, testo) {
    contenitore.innerHTML = `<p class="vuoto">${testo}</p>`;
}

// ============================================================
// Utenti
// ============================================================

/**
 * @param {Array} utenti
 * @param {HTMLElement} contenitore
 * @param {{ onVediPost: Function, onElimina: Function }} callbacks
 */
export function mostraUtenti(utenti, contenitore, callbacks) {
    contenitore.innerHTML = "";

    if (utenti.length === 0) {
        contenitore.innerHTML = '<p class="vuoto">Nessun utente trovato.</p>';
        return;
    }

    utenti.forEach(utente => {
        const card = document.createElement("div");
        card.className = "card";

        // NOTA: Assicurati di aggiungere il tasto "Modifica" qui sotto
        card.innerHTML = `
            <div class="card-header">
                <h3>${utente.nome}</h3>
                <span class="badge sesso-${(utente.sesso || 'Altro').toLowerCase()}">${utente.sesso || '?'}</span>
            </div>
            <div class="card-body">
                <p><strong>Email:</strong> ${utente.email}</p>
                <p><strong>CF:</strong> <span class="cf-text">${utente.codiceFiscale || '-'}</span></p>
                <p><strong>Città:</strong> ${utente.citta || '-'}</p>
                <p><strong>Data di nascita: </strong> ${utente.dataNascita || '-'} </p>
                <p><strong>Telefono:</strong> ${utente.telefono || '-'} </p>
            </div>
            <div class="card-actions">
                <button class="btn-secondario" data-azione="modifica">Modifica</button>
                <button class="btn-primario" data-azione="vedi-post">Vedi Post</button>
                <button class="btn-pericolo" data-azione="elimina">Elimina</button>
            </div>
        `;

        // Gestione Click sui bottoni della card
        card.addEventListener("click", (e) => {
            const bottone = e.target.closest("button");
            if (!bottone) return;

            const azione = bottone.dataset.azione;

            // Questo è il pezzo che fa scattare la funzione in app.js
            if (azione === "modifica") {
                callbacks.onModifica(utente);
            } else if (azione === "vedi-post") {
                callbacks.onVediPost(utente);
            } else if (azione === "elimina") {
                callbacks.onElimina(utente.id);
            }
        });

        contenitore.appendChild(card);
    });
}

// ============================================================
// Post
// ============================================================

/**
 * @param {Array} post
 * @param {HTMLElement} contenitore
 * @param {{ onVediCommenti: Function, onElimina: Function }} callbacks
 */
export function mostraPost(post, contenitore, callbacks) {
    pulisciContenitore(contenitore);

    if (post.length === 0) {
        mostraVuoto(contenitore, "Nessun post trovato");
        return;
    }

    post.forEach(p => {
        const card = document.createElement("div");
        card.className = "card";

        const data = new Date(p.creatoIl);
        const formattata = data.toLocaleDateString("it-IT", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }); 

        card.innerHTML = `
            <h3>${p.titolo}</h3>
            <p class= "data-post">${formattata}</p>
            <p>${p.corpo}</p>
            <div class="azioni">
                <button class="btn-primario" data-azione="vedi-commenti">Vedi Commenti</button>
                <button class="btn-pericolo" data-azione="elimina">Elimina</button>
            </div>
        `;

        card.querySelector('[data-azione="vedi-commenti"]').addEventListener("click", () => {
            callbacks.onVediCommenti(p);
        });

        card.querySelector('[data-azione="elimina"]').addEventListener("click", () => {
            callbacks.onElimina(p.id);
        });

        contenitore.appendChild(card);
    });
}

// ============================================================
// Commenti
// ============================================================

/**
 * @param {Array} commenti
 * @param {HTMLElement} contenitore
 * @param {{ onElimina: Function }} callbacks
 */
export function mostraCommenti(commenti, contenitore, callbacks) {
    pulisciContenitore(contenitore);

    if (commenti.length === 0) {
        mostraVuoto(contenitore, "Nessun commento trovato");
        return;
    }

    commenti.forEach(c => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <h3>${c.nome}</h3>
            <p>${c.email}</p>
            <p>${c.corpo}</p>
            <div class="azioni">
                <button class="btn-pericolo" data-azione="elimina">Elimina</button>
            </div>
        `;

        card.querySelector('[data-azione="elimina"]').addEventListener("click", () => {
            callbacks.onElimina(c.id);
        });

        contenitore.appendChild(card);
    });
}
