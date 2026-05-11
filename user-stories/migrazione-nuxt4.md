# User Story — Migrazione Frontend a Nuxt 4

**Data:** 2026-05-11  
**Branch:** main  
**Autore:** daniele-costantini

---

## Obiettivo

Migrare il frontend del progetto Mini JSONPlaceholder da una SPA vanilla (HTML + CSS + JS puro) a **Nuxt 4** (modalità SPA, JavaScript, tutte le funzionalità esistenti mantenute).

---

## Scelte tecniche iniziali

| Parametro | Scelta |
|---|---|
| Modalità rendering | SPA (`ssr: false`) — il backend è un'API REST separata |
| Linguaggio | JavaScript (no TypeScript) |
| Features portate | Tutte: login/auth, CRUD, paginazione, drill-down, statistiche |
| Versione Nuxt | `~3.12.0` con `future.compatibilityVersion: 4` |

---

## Struttura creata

```
web/
├── nuxt.config.js              # SPA mode + compat v4 + proxy Vite
├── package.json                # nuxt ~3.12.0
└── app/                        # srcDir di Nuxt 4
    ├── app.vue                 # Header, navigazione reattiva, stats globali
    ├── assets/
    │   └── stile.css           # CSS originale + stili vivaci per le card
    ├── composables/
    │   ├── useApi.js           # Tutte le chiamate API (auto-import)
    │   ├── useAuth.js          # Stato login con useState (condiviso tra pagine)
    │   └── useStats.js         # Statistiche globali aggiornabili
    └── pages/
        ├── index.vue           # Redirect automatico a /utenti
        ├── utenti.vue          # Login + CRUD utenti + ricerca + avatar
        ├── post.vue            # Lista post + paginazione + drill-down
        └── commenti.vue        # Lista commenti + drill-down + stile chat
```

---

## Differenze rispetto al frontend vanilla

| Vanilla JS | Nuxt 4 |
|---|---|
| Navigazione con `.nascosta` CSS | Vue Router → URL reali (`/utenti`, `/post`, `/commenti`) |
| Drill-down con variabili globali | Query params URL (`?userId=1&nomeUtente=Mario`) |
| `api.js` importato manualmente | `useApi()` composable auto-importato |
| Stato login in localStorage + DOM | `useAuth()` con `useState` reattivo condiviso |
| `ui.js` con `innerHTML` | Template Vue con `v-for`, `v-if`, `v-model` |
| Sezione attiva con toggle classi | Pagine separate, navigazione nativa browser |

---

## Problemi incontrati e soluzioni

### 1. `Vite Node IPC socket path not configured`
**Causa:** Nuxt 3.13+ introduce un worker con IPC socket Unix, non supportato correttamente su Windows.  
**Soluzione:** Downgrade a `nuxt ~3.12.0` (prima dell'introduzione del worker IPC). Questa versione supporta già `compatibilityVersion: 4`.

---

### 2. `Could not load @nuxt/nitro-server/dist/runtime/handlers/renderer.mjs`
**Causa:** Il primo `npm install` non aveva potuto rimuovere i binari `.node` di Nuxt 3.21.x (bloccati dal processo in esecuzione su Windows — errore EPERM). I file vecchi erano rimasti e confliggevano con 3.12.x.  
**Soluzione:** Cancellazione completa di `node_modules` e `package-lock.json`, reinstallazione pulita.

```bash
rm -rf node_modules package-lock.json
npm install
```

---

### 3. `Unexpected token '<', "<!DOCTYPE "... is not valid JSON`
**Causa:** Il `chiamataApi` chiamava `.json()` su una risposta HTML (risposta di errore non-JSON dal backend, oppure `localStorage` con dati corrotti).  
**Soluzione:** 
- Aggiunto controllo `Content-Type` prima del parsing JSON (`leggiRisposta`)
- Gestione separata dei casi: backend non raggiungibile, risposta HTML su errore, risposta HTML su successo
- Aggiunto try/catch nel `JSON.parse` di `useAuth.js`

---

### 4. Infinite loading senza dati
**Cause multiple:**
1. `CORS_ORIGIN=http://localhost:8080` nel `.env` del backend mentre Nuxt gira su `8081`
2. Pool MySQL senza `connectTimeout` → se Docker non è avviato, le query si bloccano indefinitamente

**Soluzioni:**
- Aggiornato `CORS_ORIGIN=http://localhost:8081` in `api/.env`
- Aggiunto `connectTimeout: 5000` al pool in `api/database/connessione.js`

---

### 5. `EADDRINUSE` / `ENOBUFS` nel proxy Vite
**Causa:** Su Windows, `localhost` viene risolto via DNS in entrambi `127.0.0.1` (IPv4) e `::1` (IPv6). Node.js usa `internalConnectMultiple` per tentare entrambi in parallelo. Con molte richieste concorrenti (stats + utenti + post + commenti al caricamento), il buffer di rete del kernel Windows si esaurisce.  
**Soluzione:** Usare `127.0.0.1` diretto nel target del proxy invece di `localhost`, eliminando il DNS lookup.

```js
// nuxt.config.js
vite: {
    server: {
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:3000',  // IP diretto, no DNS
                changeOrigin: true
            }
        }
    }
}
```

---

### 6. API che riceveva HTML con status 200 (causa radice del punto 3)
**Causa:** Le chiamate fetch nel browser andavano a `http://localhost:3000/api` ma qualcosa su quella porta rispondeva con HTML. Con il Vite proxy le chiamate passano per il server Nuxt (stessa origine → no CORS), che le inoltra al backend Express.  
**Soluzione:** Usare URL relativo `/api` invece di `http://localhost:3000/api` in `useApi.js`, con il proxy Vite che gestisce il forwarding.

---

## Restyling estetico delle card

Aggiornamento visivo con stile **colorato/vivace**:

| Card | Modifica |
|---|---|
| **Utenti** | Header con gradiente dinamico (basato sull'ID), avatar circolare con iniziale del nome |
| **Post** | Striscia colorata in cima (5px), ogni post ha un gradiente unico |
| **Commenti** | Layout chat: avatar colorato a sinistra, nome/email/testo a destra |
| **Tutti** | Bordo rimosso, ombra pronunciata, animazione `translateY(-3px)` al hover |
| **Header** | Gradiente blu → indaco invece di blu piatto |

8 gradienti assegnati ciclicamente tramite `id % 8`, garantendo consistenza tra i refresh.

---

## Comandi per avviare il progetto

```bash
# 1. MySQL (dalla root)
docker compose up -d

# 2. Backend Express (da /api)
cd api && npm run dev        # porta 3000

# 3. Frontend Nuxt (da /web)
cd web && npm run dev        # porta 8081
```

Accesso: [http://localhost:8081](http://localhost:8081)
