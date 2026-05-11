export function useStats() {
    const statsText = useState('statsText', () => '')
    const api = useApi()

    async function aggiorna() {
        try {
            const [utenti, post, commenti] = await Promise.all([
                api.ottieniUtenti(),
                api.ottieniPost(),
                api.ottieniCommenti()
            ])
            const numPost = post.meta ? post.meta.totale : post.length || 0
            statsText.value = `Utenti: ${utenti.length} | Post: ${numPost} | Commenti: ${commenti.length}`
        } catch (_) {}
    }

    return { statsText, aggiorna }
}
