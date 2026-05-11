<template>
    <section>
        <!-- Breadcrumb drill-down da Post -->
        <div v-if="route.query.postId" class="breadcrumb">
            <a @click="navigateTo('/post')">Post</a> &rarr; Commenti al post: {{ route.query.titoloPost }}
        </div>

        <h2>{{ route.query.postId ? `Commenti al post: ${route.query.titoloPost}` : 'Commenti' }}</h2>

        <!-- Form nuovo commento -->
        <form @submit.prevent="handleSubmit">
            <h3>Nuovo Commento</h3>
            <label>Post ID</label>
            <input v-model.number="form.postId" type="number" placeholder="Es. 1" required>
            <label>Nome</label>
            <input v-model="form.nome" type="text" placeholder="Es. Mario Rossi" required>
            <label>Email</label>
            <input v-model="form.email" type="email" placeholder="Es. mario@email.com" required>
            <label>Corpo</label>
            <textarea v-model="form.corpo" placeholder="Scrivi il commento..." required></textarea>
            <button type="submit">Crea Commento</button>
        </form>

        <!-- Errore -->
        <div v-if="errore" class="errore">{{ errore }}</div>

        <!-- Lista commenti -->
        <p v-if="caricamento" class="vuoto">Caricamento...</p>
        <template v-else>
            <p v-if="commenti.length === 0" class="vuoto">Nessun commento trovato.</p>
            <div v-for="c in commenti" :key="c.id" class="card-commento">
                <div class="avatar-sm" :style="{ background: sfumatura(c.id) }">{{ iniziali(c.nome) }}</div>
                <div class="commento-corpo">
                    <div class="commento-nome">{{ c.nome }}</div>
                    <div class="commento-email">{{ c.email }}</div>
                    <p class="commento-testo">{{ c.corpo }}</p>
                    <div class="commento-azioni">
                        <button class="btn-pericolo" @click="elimina(c.id)">Elimina</button>
                    </div>
                </div>
            </div>
        </template>
    </section>
</template>

<script setup>
const api = useApi()
const { aggiorna: aggiornaStats } = useStats()
const route = useRoute()

const commenti = ref([])
const caricamento = ref(false)
const errore = ref('')

const form = reactive({
    postId: route.query.postId ? Number(route.query.postId) : '',
    nome: '',
    email: '',
    corpo: ''
})

watch(() => route.query.postId, (nuovoId) => {
    form.postId = nuovoId ? Number(nuovoId) : ''
    carica()
})

async function carica() {
    caricamento.value = true
    try {
        commenti.value = await api.ottieniCommenti(route.query.postId || null)
    } catch (err) {
        mostraErrore(err.message)
    } finally {
        caricamento.value = false
    }
}

async function handleSubmit() {
    try {
        await api.creaCommento({ ...form })
        form.nome = ''
        form.email = ''
        form.corpo = ''
        await carica()
        await aggiornaStats()
    } catch (err) {
        mostraErrore(err.message)
    }
}

async function elimina(id) {
    if (!confirm('Sei sicuro?')) return
    try {
        await api.eliminaCommento(id)
        await carica()
        await aggiornaStats()
    } catch (err) {
        mostraErrore(err.message)
    }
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
function iniziali(nome) { return (nome || '?')[0].toUpperCase() }

onMounted(carica)
</script>
