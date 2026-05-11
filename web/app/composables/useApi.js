const BASE_URL = '/api'

async function leggiRisposta(risposta) {
    const contentType = risposta.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
        throw new Error(`Risposta non JSON dal server (status ${risposta.status})`)
    }
    return risposta.json()
}

async function tentaRefresh() {
    const refreshToken = localStorage.getItem('refreshToken')
    if (!refreshToken) return false

    try {
        const risposta = await fetch(`${BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
        })
        if (!risposta.ok) {
            localStorage.removeItem('accessToken')
            localStorage.removeItem('refreshToken')
            localStorage.removeItem('utente')
            return false
        }
        const { accessToken } = await leggiRisposta(risposta)
        localStorage.setItem('accessToken', accessToken)
        return true
    } catch {
        return false
    }
}

async function chiamataApi(percorso, opzioni = {}, tentativo = 1) {
    const token = localStorage.getItem('accessToken')
    const headers = {
        'Content-Type': 'application/json',
        ...opzioni.headers
    }
    if (token) headers['Authorization'] = `Bearer ${token}`

    let risposta
    try {
        risposta = await fetch(`${BASE_URL}${percorso}`, { ...opzioni, headers })
    } catch {
        throw new Error('Impossibile connettersi al server. Il backend è in esecuzione?')
    }

    if (risposta.status === 401 && tentativo === 1) {
        const ok = await tentaRefresh()
        if (ok) return chiamataApi(percorso, opzioni, 2)
    }

    if (!risposta.ok) {
        let messaggio = `Errore HTTP ${risposta.status}`
        try {
            const corpo = await leggiRisposta(risposta)
            if (corpo.errore) messaggio = corpo.errore
        } catch (_) {}
        throw new Error(messaggio)
    }

    return leggiRisposta(risposta)
}

export function useApi() {
    return {
        // Utenti
        ottieniUtenti: () => chiamataApi('/utenti'),
        creaUtente: (dati) => chiamataApi('/utenti', { method: 'POST', body: JSON.stringify(dati) }),
        aggiornaUtente: (id, dati) => chiamataApi(`/utenti/${id}`, { method: 'PUT', body: JSON.stringify(dati) }),
        eliminaUtente: (id) => chiamataApi(`/utenti/${id}`, { method: 'DELETE' }),

        // Post
        ottieniPost: (userId, pagina = 1, limite = 3) => {
            const params = new URLSearchParams({ pagina, limite })
            if (userId) params.set('userId', userId)
            return chiamataApi(`/post?${params}`)
        },
        creaPost: (dati) => chiamataApi('/post', { method: 'POST', body: JSON.stringify(dati) }),
        eliminaPost: (id) => chiamataApi(`/post/${id}`, { method: 'DELETE' }),

        // Commenti
        ottieniCommenti: (postId) => {
            const query = postId ? `?postId=${postId}` : ''
            return chiamataApi(`/commenti${query}`)
        },
        creaCommento: (dati) => chiamataApi('/commenti', { method: 'POST', body: JSON.stringify(dati) }),
        eliminaCommento: (id) => chiamataApi(`/commenti/${id}`, { method: 'DELETE' }),

        // Auth
        login: (email, password) => chiamataApi('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
        logout: (refreshToken) => chiamataApi('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) })
    }
}
