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
    setTimeout(() => div.remove(), 4000);
}

function mostraVuoto(contenitore, testo) {
    contenitore.innerHTML = `<p class="vuoto">${testo}</p>`;
}

// ============================================================
// Utenti
// ============================================================
export function mostraUtenti(utenti, contenitore, callbacks, utenteLoggato) {
    contenitore.innerHTML = "";

    if (utenti.length === 0) {
        contenitore.innerHTML = '<p class="vuoto">Nessun utente trovato.</p>';
        return;
    }

    const isAdmin = utenteLoggato?.ruolo === "admin";

    utenti.forEach(utente => {
        const isProprietario = utenteLoggato?.id === utente.id;
        const puoModificare = isAdmin || isProprietario;
        const puoEliminare = isAdmin || isProprietario;

        const card = document.createElement("div");
        card.className = "card";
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
                ${puoModificare ? `<button class="btn-secondario" data-azione="modifica">Modifica</button>` : ""}
                <button class="btn-primario" data-azione="vedi-post">Vedi Post</button>
                ${puoEliminare ? `<button class="btn-pericolo" data-azione="elimina">Elimina</button>` : ""}
            </div>
        `;

        card.addEventListener("click", (e) => {
            const bottone = e.target.closest("button");
            if (!bottone) return;
            const azione = bottone.dataset.azione;

            if (azione === "modifica") callbacks.onModifica(utente);
            else if (azione === "vedi-post") callbacks.onVediPost(utente);
            else if (azione === "elimina") callbacks.onElimina(utente.id);
        });

        contenitore.appendChild(card);
    });
}

// ============================================================
// Post
// ============================================================
export function mostraPost(post, contenitore, callbacks, utenteLoggato) {
    contenitore.innerHTML = "";

    if (post.length === 0) {
        mostraVuoto(contenitore, "Nessun post trovato");
        return;
    }

    post.forEach(p => {
        const card = document.createElement("div");
        card.className = "card";

        const data = new Date(p.creatoIl || p.createdAt || Date.now());
        const formattata = data.toLocaleDateString("it-IT", {
            day: "numeric", month: "long", year: "numeric"
        });

        const puoEliminare = utenteLoggato && (
            utenteLoggato.id === p.userId || utenteLoggato.ruolo === "admin"
        );

        card.innerHTML = `
            <h3>${p.titolo}</h3>
            <p class="data-post">${formattata}</p>
            <p>${p.corpo}</p>
            <div class="azioni">
                <button class="btn-primario" data-azione="vedi-commenti">Vedi Commenti</button>
                ${puoEliminare ? `<button class="btn-pericolo" data-azione="elimina">Elimina</button>` : ""}
            </div>
        `;

        card.querySelector('[data-azione="vedi-commenti"]').addEventListener("click", () => {
            callbacks.onVediCommenti(p);
        });

        const btnElimina = card.querySelector('[data-azione="elimina"]');
        if (btnElimina) {
            btnElimina.addEventListener("click", () => {
                callbacks.onElimina(p.id);
            });
        }

        contenitore.appendChild(card);
    });
}

// ============================================================
// Commenti
// ============================================================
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