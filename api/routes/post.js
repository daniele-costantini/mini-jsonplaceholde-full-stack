import { Router } from "express";
import { richiediAutenticazione } from "../middleware/autenticazione.js";

import {
    trovaPost, trovaPostPerId, creaPost,
    sostituisciPost, aggiornaPost, eliminaPost
} from "../database/queries/post.js";

const router = Router();

// GET /api/post — pubblica
router.get("/", async (req, res) => {
    try {
        const { userId, pagina = 1, limite = 3 } = req.query;
        const risultato = await trovaPost(
            userId ? parseInt(userId) : undefined,
            parseInt(pagina),
            parseInt(limite)
        );
        res.json(risultato);
    } catch (errore) {
        console.error("Errore GET /api/post:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// GET /api/post/:id — pubblica
router.get("/:id", async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const elemento = await trovaPostPerId(id);
        if (!elemento) return res.status(404).json({ errore: `Post con id ${id} non trovato` });
        res.json(elemento);
    } catch (errore) {
        console.error("Errore GET /api/post/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// POST /api/post — protetta
router.post("/", richiediAutenticazione, async (req, res) => {
    try {
        const { userId, titolo, corpo } = req.body;
        if (!userId || !titolo || !corpo) {
            return res.status(400).json({ errore: "I campi 'userId', 'titolo' e 'corpo' sono obbligatori" });
        }
        const nuovoPost = await creaPost({ userId, titolo, corpo });
        res.status(201).json(nuovoPost);
    } catch (errore) {
        console.error("Errore POST /api/post:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// PUT /api/post/:id — protetta con ownership
router.put("/:id", richiediAutenticazione, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const post = await trovaPostPerId(id);
        if (!post) return res.status(404).json({ errore: `Post con id ${id} non trovato` });

        const isAutore = post.userId === req.utente.id;
        const isAdmin = req.utente.ruolo === "admin";
        if (!isAutore && !isAdmin) {
            return res.status(403).json({ errore: "Puoi modificare solo i tuoi post" });
        }

        const { userId, titolo, corpo } = req.body;
        if (!userId || !titolo || !corpo) {
            return res.status(400).json({ errore: "I campi 'userId', 'titolo' e 'corpo' sono obbligatori" });
        }
        const aggiornato = await sostituisciPost(id, { userId, titolo, corpo });
        res.json(aggiornato);
    } catch (errore) {
        console.error("Errore PUT /api/post/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// PATCH /api/post/:id — protetta con ownership
router.patch("/:id", richiediAutenticazione, async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const post = await trovaPostPerId(id);
        if (!post) return res.status(404).json({ errore: `Post con id ${id} non trovato` });

        const isAutore = post.userId === req.utente.id;
        const isAdmin = req.utente.ruolo === "admin";
        if (!isAutore && !isAdmin) {
            return res.status(403).json({ errore: "Puoi modificare solo i tuoi post" });
        }

        const { userId, titolo, corpo } = req.body;
        const elemento = await aggiornaPost(id, { userId, titolo, corpo });
        res.json(elemento);
    } catch (errore) {
        console.error("Errore PATCH /api/post/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

// DELETE /api/post/:id — protetta con ownership
router.delete("/:id", richiediAutenticazione, async (req, res) => {
    try {
        const post = await trovaPostPerId(req.params.id);
        if (!post) return res.status(404).json({ errore: "Post non trovato" });

        const isAutore = post.userId === req.utente.id;
        const isAdmin = req.utente.ruolo === "admin";
        if (!isAutore && !isAdmin) {
            return res.status(403).json({ errore: "Puoi modificare solo i tuoi post" });
        }

        await eliminaPost(req.params.id);
        res.json({ messaggio: "Post eliminato", post });
    } catch (errore) {
        console.error("Errore DELETE /api/post/:id:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

export default router;