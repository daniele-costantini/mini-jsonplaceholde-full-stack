import { Router } from "express";
import {
    trovaUtenti, trovaUtentePerId, creaUtente,
    sostituisciUtente, aggiornaUtente, eliminaUtente
} from "../database/queries/utenti.js";
import { richiediAutenticazione, richiediRuolo } from "../middleware/autenticazione.js";

const router = Router();

// GET — pubblica
router.get("/", async (req, res) => {
    try {
        const { citta } = req.query;
        const risultato = await trovaUtenti(citta);
        res.json(risultato);
    } catch (errore) {
        console.error("Errore GET /api/utenti:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// GET /:id — pubblica
router.get("/:id", async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const utente = await trovaUtentePerId(id);
        if (!utente) return res.status(404).json({ errore: `Utente con id ${id} non trovato` });
        res.json(utente);
    } catch (errore) {
        console.error("Errore GET /api/utenti/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// POST — pubblica (registrazione)
router.post("/", async (req, res) => {
    try {
        const { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password } = req.body;
        if (!nome || !email || !codiceFiscale || !sesso) {
            return res.status(400).json({ errore: "I campi nome, email, codiceFiscale e sesso sono obbligatori." });
        }
        if (codiceFiscale.length !== 16) {
            return res.status(400).json({ errore: "Il codice fiscale deve essere di 16 caratteri." });
        }
        if (!password || password.length < 8) {
            return res.status(400).json({ errore: "La password è obbligatoria e deve essere di almeno 8 caratteri." });
        }
        const nuovo = await creaUtente({ nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password });
        res.status(201).json(nuovo);
    } catch (errore) {
        console.error("Errore POST /api/utenti:", errore);
        res.status(500).json({ errore: errore.message });
    }
});

// PUT — protetta
router.put("/:id", richiediAutenticazione, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono } = req.body;
        if (!nome || !email || !codiceFiscale || !sesso) {
            return res.status(400).json({ errore: "I campi 'nome', 'email', 'codiceFiscale' e 'sesso' sono obbligatori" });
        }
        const aggiornato = await sostituisciUtente(id, { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono });
        if (!aggiornato) return res.status(404).json({ errore: `Utente con id ${id} non trovato` });
        res.json(aggiornato);
    } catch (errore) {
        console.error("Errore PUT /api/utenti/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// PATCH — protetta
router.patch("/:id", richiediAutenticazione, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono } = req.body;
        const utente = await aggiornaUtente(id, { nome, email, citta, codiceFiscale, sesso, dataNascita, telefono });
        if (!utente) return res.status(404).json({ errore: `Utente con id ${id} non trovato` });
        res.json(utente);
    } catch (errore) {
        console.error("Errore PATCH /api/utenti/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// DELETE — protetta, solo admin
router.delete("/:id", richiediAutenticazione, richiediRuolo("admin"), async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const rimosso = await eliminaUtente(id);
        if (!rimosso) return res.status(404).json({ errore: `Utente con id ${id} non trovato` });
        res.json({ messaggio: "Utente eliminato", utente: rimosso });
    } catch (errore) {
        console.error("Errore DELETE /api/utenti/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

export default router;