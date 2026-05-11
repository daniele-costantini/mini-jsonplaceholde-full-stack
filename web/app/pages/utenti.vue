<template>
    <section>
        <h2>Utenti</h2>

        <!-- Login / stato autenticazione -->
        <div class="login-box">
            <div v-if="!utente">
                <h3>Login</h3>
                <form @submit.prevent="handleLogin">
                    <input v-model="loginEmail" type="email" placeholder="Email" required>
                    <input v-model="loginPassword" type="password" placeholder="Password" required>
                    <button type="submit">Accedi</button>
                </form>
                <p class="stato-login">Non sei autenticato</p>
            </div>
            <p v-else class="stato-login">Loggato come <strong>{{ utente.nome }}</strong></p>
        </div>

        <!-- Form crea / modifica utente (solo se loggato) -->
        <form v-if="utente" class="form-utente-grid" @submit.prevent="handleSubmitUtente">
            <h3 class="span-2">{{ utenteInModifica ? `✏️ Modifica: ${utenteInModifica.nome}` : '👤 Nuovo Utente' }}</h3>

            <input v-model="form.nome" class="span-2" type="text" placeholder="Nome" required>
            <input v-model="form.email" class="span-2" type="email" placeholder="Email" required>
            <input v-model="form.password" type="password" placeholder="Password (min 8 caratteri)" minlength="8">
            <input v-model="form.citta" type="text" placeholder="Città">
            <input
                v-model="form.codiceFiscale"
                type="text"
                placeholder="Es. RSSMRA90A01H501A"
                pattern="^[A-Za-z]{6}[0-9]{2}[A-Za-z][0-9]{2}[A-Za-z][0-9]{3}[A-Za-z]$"
                maxlength="16"
                required
            >
            <select v-model="form.sesso" required>
                <option value="">Sesso...</option>
                <option value="M">M</option>
                <option value="F">F</option>
                <option value="Altro">Altro</option>
            </select>
            <input v-model="form.dataNascita" type="date">
            <input v-model="form.telefono" type="text" placeholder="Telefono">

            <div class="form-azioni">
                <button v-if="utenteInModifica" type="button" class="btn-secondario" @click="resetForm">Annulla</button>
                <button type="submit">{{ utenteInModifica ? 'Salva Modifiche' : 'Crea Utente' }}</button>
            </div>
        </form>

        <!-- Ricerca -->
        <input v-model="ricerca" class="ricerca-utenti" type="text" placeholder="Cerca utenti...">

        <!-- Errore -->
        <div v-if="errore" class="errore">{{ errore }}</div>

        <!-- Lista utenti -->
        <p v-if="caricamento" class="vuoto">Caricamento...</p>
        <template v-else>
            <p v-if="utentiFiltrati.length === 0" class="vuoto">Nessun utente trovato.</p>
            <div v-for="u in utentiFiltrati" :key="u.id" class="card card-utente">
                <div class="card-grad-header" :style="{ background: sfumatura(u.id) }">
                    <div class="avatar-lg">{{ iniziali(u.nome) }}</div>
                    <div>
                        <h3>{{ u.nome }}</h3>
                        <span :class="`badge sesso-${(u.sesso || 'Altro').toLowerCase()}`">{{ u.sesso || '?' }}</span>
                    </div>
                </div>
                <div class="card-body">
                    <p><strong>Email:</strong> {{ u.email }}</p>
                    <p><strong>CF:</strong> <span class="cf-text">{{ u.codiceFiscale || '-' }}</span></p>
                    <p><strong>Città:</strong> {{ u.citta || '-' }}</p>
                    <p><strong>Data di nascita:</strong> {{ u.dataNascita || '-' }}</p>
                    <p><strong>Telefono:</strong> {{ u.telefono || '-' }}</p>
                </div>
                <div class="card-actions">
                    <button v-if="puoModificare(u)" class="btn-secondario" @click="iniziaModifica(u)">Modifica</button>
                    <button class="btn-primario" @click="vediPost(u)">Vedi Post</button>
                    <button v-if="puoEliminare(u)" class="btn-pericolo" @click="elimina(u.id)">Elimina</button>
                </div>
            </div>
        </template>
    </section>
</template>

<script setup>
const api = useApi()
const { utente, setAuth, clearAuth } = useAuth()
const { aggiorna: aggiornaStats } = useStats()

// ---- Login ----
const loginEmail = ref('')
const loginPassword = ref('')

async function handleLogin() {
    try {
        const { accessToken, refreshToken, utente: utenteData } = await api.login(loginEmail.value, loginPassword.value)
        setAuth(accessToken, refreshToken, utenteData)
        loginEmail.value = ''
        loginPassword.value = ''
        await carica()
    } catch (err) {
        alert('Login fallito: ' + err.message)
    }
}

// ---- Form utente ----
const form = reactive({ nome: '', email: '', password: '', citta: '', codiceFiscale: '', sesso: '', dataNascita: '', telefono: '' })
const utenteInModifica = ref(null)

function iniziaModifica(u) {
    utenteInModifica.value = u
    Object.assign(form, {
        nome: u.nome,
        email: u.email,
        password: '',
        citta: u.citta || '',
        codiceFiscale: u.codiceFiscale || '',
        sesso: u.sesso || '',
        dataNascita: u.dataNascita || '',
        telefono: u.telefono || ''
    })
}

function resetForm() {
    utenteInModifica.value = null
    Object.assign(form, { nome: '', email: '', password: '', citta: '', codiceFiscale: '', sesso: '', dataNascita: '', telefono: '' })
}

async function handleSubmitUtente() {
    const dati = { ...form }
    if (!dati.password) delete dati.password

    try {
        if (utenteInModifica.value) {
            const aggiornato = await api.aggiornaUtente(utenteInModifica.value.id, dati)
            if (utente.value?.id === utenteInModifica.value.id) {
                setAuth(
                    localStorage.getItem('accessToken'),
                    localStorage.getItem('refreshToken'),
                    { ...utente.value, ...aggiornato }
                )
            }
        } else {
            await api.creaUtente(dati)
        }
        resetForm()
        await carica()
        await aggiornaStats()
    } catch (err) {
        mostraErrore(err.message)
    }
}

// ---- Lista ----
const tutti = ref([])
const ricerca = ref('')
const caricamento = ref(false)
const errore = ref('')

const utentiFiltrati = computed(() => {
    const testo = ricerca.value.toLowerCase()
    return tutti.value.filter(u =>
        u.nome.toLowerCase().includes(testo) ||
        u.email.toLowerCase().includes(testo)
    )
})

async function carica() {
    caricamento.value = true
    try {
        tutti.value = await api.ottieniUtenti()
    } catch (err) {
        mostraErrore(err.message)
    } finally {
        caricamento.value = false
    }
}

function mostraErrore(msg) {
    errore.value = msg
    setTimeout(() => errore.value = '', 4000)
}

function puoModificare(u) {
    return utente.value?.ruolo === 'admin' || utente.value?.id === u.id
}

function puoEliminare(u) {
    return utente.value?.ruolo === 'admin' || utente.value?.id === u.id
}

async function elimina(id) {
    if (!confirm('Sei sicuro?')) return
    try {
        await api.eliminaUtente(id)
        if (utente.value?.id === id) {
            const refreshToken = localStorage.getItem('refreshToken')
            try { if (refreshToken) await api.logout(refreshToken) } catch (_) {}
            clearAuth()
        }
        await carica()
        await aggiornaStats()
    } catch (err) {
        mostraErrore(err.message)
    }
}

function vediPost(u) {
    navigateTo({ path: '/post', query: { userId: u.id, nomeUtente: u.nome } })
}

const SFUMATURE = [
    'linear-gradient(135deg, #667eea, #764ba2)',
    'linear-gradient(135deg, #f093fb, #f5576c)',
    'linear-gradient(135deg, #4facfe, #00f2fe)',
    'linear-gradient(135deg, #43e97b, #38f9d7)',
    'linear-gradient(135deg, #fa709a, #fee140)',
    'linear-gradient(135deg, #a18cd1, #fbc2eb)',
    'linear-gradient(135deg, #fccb90, #d57eeb)',
    'linear-gradient(135deg, #84fab0, #8fd3f4)',
]
function sfumatura(id) { return SFUMATURE[(id || 0) % SFUMATURE.length] }
function iniziali(nome) { return (nome || '?')[0].toUpperCase() }

onMounted(carica)
</script>
