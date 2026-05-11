export function useAuth() {
    const utente = useState('utente', () => {
        if (import.meta.client) {
            const raw = localStorage.getItem('utente')
            if (!raw) return null
            try {
                return JSON.parse(raw)
            } catch {
                localStorage.removeItem('utente')
                return null
            }
        }
        return null
    })

    function setAuth(accessToken, refreshToken, utenteData) {
        localStorage.setItem('accessToken', accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        localStorage.setItem('utente', JSON.stringify(utenteData))
        utente.value = utenteData
    }

    function clearAuth() {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        localStorage.removeItem('utente')
        utente.value = null
    }

    return { utente, setAuth, clearAuth }
}
