// server.js — Entry point del Mini JSONPlaceholder
// Versione aggiornata con supporto MySQL

import "dotenv/config";
import express from "express";
import cors from "cors";
import routeUtenti from "./routes/utenti.js";
import routePost from "./routes/post.js";
import routeCommenti from "./routes/commenti.js";
import authRouter from "./routes/auth.js";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = 3000;

// ============================================================
// Middleware globali
// ============================================================

// 1. Helmet: imposta header HTTP di sicurezza (va PRIMA di tutto il resto)
app.use(helmet());

// 2. CORS: solo il frontend autorizzato può chiamare l'API
//    CORS_ORIGIN è definito in .env (es. http://localhost:8080)
app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
}));

// 3. Rate limiter: applicato PRIMA di express.json() e delle route
//    così richieste in eccesso vengono bloccate immediatamente
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,           // finestra di 15 minuti
    max: 5,                              // max 5 tentativi per IP
    message: { errore: "Troppi tentativi, riprova tra 15 minuti" },
});
app.use("/api/auth/login", loginLimiter);

// 4. Body parser JSON
app.use(express.json());

// 5. Router autenticazione
app.use("/api/auth", authRouter);

// 6. Mini logger: stampa ogni richiesta nel terminale
app.use((req, res, next) => {
    const ora = new Date().toLocaleTimeString("it-IT");
    console.log(`[${ora}] ${req.method} ${req.url}`);
    next();
});

// ============================================================
// Montaggio delle route
// ============================================================

app.use("/api/utenti", routeUtenti);
app.use("/api/post", routePost);
app.use("/api/commenti", routeCommenti);

// ============================================================
// Route di benvenuto (home page)
// ============================================================

app.get("/", (req, res) => {
    res.json({
        messaggio: "Benvenuto nel Mini JSONPlaceholder! 🚀",
        endpoint: {
            utenti: "/api/utenti",
            post: "/api/post",
            commenti: "/api/commenti"
        },
        suggerimento: "Usa Thunder Client o la console del browser per testare le API"
    });
});

// ============================================================
// Avvio del server
// ============================================================

app.listen(PORT, () => {
    console.log("╔══════════════════════════════════════════╗");
    console.log("║   🚀 Mini JSONPlaceholder avviato!       ║");
    console.log(`║   http://localhost:${PORT}                  ║`);
    console.log("╠══════════════════════════════════════════╣");
    console.log("║   Endpoint:                              ║");
    console.log("║   GET /api/utenti                        ║");
    console.log("║   GET /api/post                          ║");
    console.log("║   GET /api/commenti                      ║");
    console.log("╚══════════════════════════════════════════╝");
    console.log("");
});