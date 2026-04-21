import { Router } from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { trovaUtentePerEmail, trovaUtentePerId } from "../database/queries/utenti.js";
import { salvaRefreshToken, trovaRefreshToken, eliminaRefreshToken } from "../database/queries/refreshToken.js";

const router = Router();

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const utente = await trovaUtentePerEmail(email);
        
        if (!utente || !(await bcrypt.compare(password, utente.password))) {
            return res.status(401).json({ errore: "Credenziali non valide" });
        }

        const accessToken = jwt.sign(
            { id: utente.id, email: utente.email, ruolo: utente.ruolo },
            process.env.JWT_SECRET,
            { expiresIn: "15m" }
        );

        const refreshToken = crypto.randomUUID();
        const scadenza = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await salvaRefreshToken(utente.id, refreshToken, scadenza);

        res.json({ accessToken, refreshToken, utente: { id: utente.id, nome: utente.nome, ruolo: utente.ruolo } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ errore: "Errore nel server" });
    }
});

router.post("/refresh", async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ errore: "Token mancante" });

        const record = await trovaRefreshToken(refreshToken);
        if (!record || new Date(record.scadenza) < new Date()) {
            return res.status(401).json({ errore: "Refresh token non valido" });
        }

        const utente = await trovaUtentePerId(record.utenteId);
        const accessToken = jwt.sign(
            { id: utente.id, email: utente.email, ruolo: utente.ruolo },
            process.env.JWT_SECRET,
            { expiresIn: "15m" }
        );

        res.json({ accessToken });
    } catch (err) {
        console.error(err);
        res.status(500).json({ errore: "Errore nel server" });
    }
});

router.post("/logout", async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ errore: "Refresh token mancante" });

        await eliminaRefreshToken(refreshToken);
        res.json({ messaggio: "Logout effettuato" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ errore: "Errore nel server" });
    }
});

export default router;