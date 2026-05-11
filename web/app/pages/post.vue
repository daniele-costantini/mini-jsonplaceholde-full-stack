<template>
    <section>
        <!-- Breadcrumb drill-down da Utenti -->
        <div v-if="route.query.userId" class="breadcrumb">
            <a @click="navigateTo('/utenti')">Utenti</a> &rarr; Post di {{ route.query.nomeUtente }}
        </div>

        <h2>{{ route.query.userId ? `Post di ${route.query.nomeUtente}` : 'Post' }}</h2>

        <!-- Form nuovo post -->
        <form @submit.prevent="handleSubmit">
            <h3>Nuovo Post</h3>
            <label>User ID</label>
            <input v-model.number="form.userId" type="number" placeholder="Es. 1" required>
            <label>Titolo</label>
            <input v-model="form.titolo" type="text" placeholder="Es. Il mio primo post" required>
            <label>Corpo</label>
            <textarea v-model="form.corpo" placeholder="Scrivi il contenuto del post..." required></textarea>
            <button type="submit">Crea Post</button>
        </form>

        <!-- Errore -->
        <div v-if="errore" class="errore">{{ errore }}</div>

        <!-- Lista post -->
        <p v-if="caricamento" class="vuoto">Caricamento...</p>
        <template v-else>
            <p v-if="posts.length === 0" class="vuoto">Nessun post trovato.</p>
            <div v-for="p in posts" :key="p.id" class="card card-post">
                <div class="post-stripe" :style="{ background: sfumatura(p.id) }"></div>
                <div class="post-body">
                    <h3>{{ p.titolo }}</h3>
                    <p class="data-post">{{ formatData(p.creatoIl || p.createdAt) }}</p>
                    <p>{{ p.corpo }}</p>
                </div>
                <div class="azioni">
                    <button class="btn-primario" @click="vediCommenti(p)">Vedi Commenti</button>
                    <button v-if="puoEliminare(p)" class="btn-pericolo" @click="elimina(p.id)">Elimina</button>
                </div>
            </div>
        </template>

        <!-- Paginazione -->
        <div id="paginazione" style="display:flex; gap:1rem; align-items:center; margin-top:1rem;">
            <button :disabled="pagina <= 1" @click="cambiaPagina(-1)">← Precedente</button>
            <span>Pagina {{ pagina }} di {{ totalePagine }}</span>
            <button :disabled="pagina >= totalePagine" @click="cambiaPagina(1)">Successiva →</button>
        </div>
    </section>
</template>

<script setup>
const api = useApi()
const { utente } = useAuth()
const { aggiorna: aggiornaStats } = useStats()
const route = useRoute()

const posts = ref([])
const pagina = ref(1)
const totalePagine = ref(1)
const caricamento = ref(false)
const errore = ref('')
const LIMITE = 3

const form = reactive({
    userId: route.query.userId ? Number(route.query.userId) : '',
    titolo: '',
    corpo: ''
})

watch(() => route.query.userId, (nuovoId) => {
    pagina.value = 1
    form.userId = nuovoId ? Number(nuovoId) : ''
    carica()
})

async function carica() {
    caricamento.value = true
    try {
        const risultato = await api.ottieniPost(route.query.userId || null, pagina.value, LIMITE)
        posts.value = risultato.dati
        totalePagine.value = risultato.meta?.pagine || 1
    } catch (err) {
        mostraErrore(err.message)
    } finally {
        caricamento.value = false
    }
}

async function cambiaPagina(delta) {
    pagina.value += delta
    await carica()
}

async function handleSubmit() {
    try {
        await api.creaPost({ ...form })
        form.titolo = ''
        form.corpo = ''
        await carica()
        await aggiornaStats()
    } catch (err) {
        mostraErrore(err.message)
    }
}

function puoEliminare(p) {
    return utente.value && (utente.value.id === p.userId || utente.value.ruolo === 'admin')
}

async function elimina(id) {
    if (!confirm('Sei sicuro?')) return
    try {
        await api.eliminaPost(id)
        await carica()
        await aggiornaStats()
    } catch (err) {
        mostraErrore(err.message)
    }
}

function vediCommenti(p) {
    navigateTo({ path: '/commenti', query: { postId: p.id, titoloPost: p.titolo } })
}

function formatData(raw) {
    const d = new Date(raw || Date.now())
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })
}

function mostraErrore(msg) {
    errore.value = msg
    setTimeout(() => errore.value = '', 4000)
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

onMounted(carica)
</script>
