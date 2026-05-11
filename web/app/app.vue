<template>
    <div>
        <header>
            <div class="contenitore">
                <h1>Mini JSONPlaceholder</h1>
                <p>Frontend per le nostre API REST</p>
            </div>
        </header>

        <div class="contenitore">
            <nav>
                <button :class="{ attivo: route.path === '/utenti' }" @click="navigateTo('/utenti')">Utenti</button>
                <button :class="{ attivo: route.path === '/post' }" @click="navigateTo('/post')">Post</button>
                <button :class="{ attivo: route.path === '/commenti' }" @click="navigateTo('/commenti')">Commenti</button>
                <button @click="handleLogout">Logout</button>
            </nav>

            <div id="statistiche">{{ statsText || 'Caricamento...' }}</div>

            <NuxtPage />
        </div>
    </div>
</template>

<script setup>
const route = useRoute()
const { clearAuth } = useAuth()
const { logout } = useApi()
const { statsText, aggiorna } = useStats()

async function handleLogout() {
    const refreshToken = localStorage.getItem('refreshToken')
    try {
        if (refreshToken) await logout(refreshToken)
    } catch (_) {}
    clearAuth()
    navigateTo('/utenti')
}

watch(() => route.fullPath, aggiorna)
onMounted(aggiorna)
</script>
