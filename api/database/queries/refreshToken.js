import pool from "../connessione.js";

export const salvaRefreshToken = async (utenteId, token, scadenza) => {
    const [risultato] = await pool.query(
        "INSERT INTO refresh_token (utenteId, token, scadenza) VALUES (?, ?, ?)",
        [utenteId, token, scadenza]
    );
    return risultato;
};

export const trovaRefreshToken = async (token) => {
    const [rows] = await pool.query(
        "SELECT * FROM refresh_token WHERE token = ?",
        [token]
    );
    return rows[0];
};

export const eliminaRefreshToken = async (token) => {
    const [risultato] = await pool.query(
        "DELETE FROM refresh_token WHERE token = ?",
        [token]
    );
    return risultato;
};