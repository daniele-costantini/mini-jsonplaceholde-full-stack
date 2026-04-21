import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { creaUtente, trovaUtentePerEmail } from "../database/queries/utenti.js";

const router = Router();

router.post("/registrazione", async (req, res) => {
    try {
        const {nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password} = req.body;

        if(!nome || !email || !codiceFiscale || !sesso) {
            return res.status(400).json({errore: "I campi nome, email, codiceFiscale e sesso sono obbligatori"})
        }
        if (codiceFiscale.length !== 16) {
            return res.status(400).json({ errore: "Il codice fiscale deve essere di 16 caratteri." });
        }
        if (!password || password.length < 8) {
            return res.status(400).json({ errore: "La password è obbligatoria e deve essere di almeno 8 caratteri." });
        }

        const utente = await creaUtente({ nome, email, citta, codiceFiscale, sesso, dataNascita, telefono, password });

        const token = jwt.sign(
            { id: utente.id, email: utente.email, ruolo: utente.ruolo },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.status(201).json({ token, utente: { id: utente.id, nome: utente.nome, email: utente.email, ruolo: utente.ruolo } });
    } catch (errore) {
        if (errore.code === "ER_DUP_ENTRY") {
            return res.status(409).json({errore: "Email già registrata."});
        }
        console.error("Errore POST /api/auth/registrazione:", errore);
        res.status(500).json({ errore: "Errore interno del server" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const {email, password} = req.body;

        if (!email || !password) {
            return res.status(400).json({errore: "Email e password sono obbligatorie."});
        }

        const utente = await trovaUtentePerEmail(email);
        if (!utente) return res.status(401).json({errore: "Credenziali non valide"});

        const valida = await bcrypt.compare(password, utente.password);
        if (!valida) return res.status(401).json({errore: "Credenziali non valide"});

        const token = jwt.sign(
            { id: utente.id, email: utente.email, ruolo: utente.ruolo },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.json({ token, utente: { id: utente.id, nome: utente.nome, email: utente.email, ruolo: utente.ruolo } });
    } catch (errore) {
        console.error("Errore POST /api/auth/login:", errore);
        res.status(500).json({errore: "Errore interno del server"});
    }
});

export default router;