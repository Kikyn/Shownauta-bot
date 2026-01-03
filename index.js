const { Telegraf } = require('telegraf');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const axios = require('axios');

// --- CONFIGURACIÓN ---
const TELEGRAM_TOKEN = '8426632147:AAGtevys7b02OKPeGtcmfeEaR3R-6Q3vmoE'; 
const GEMINI_KEY = 'AIzaSyAnnMLMsh8b6lGXEM9Rksljjn1iuqj6v4Y';

const bot = new Telegraf(TELEGRAM_TOKEN);
const genAI = new GoogleGenerativeAI(GEMINI_KEY);

// Función 1: Obtener el TOP 10 de noticias actuales
async function obtenerTopNoticias() {
    try {
        const rssUrl = `https://news.google.com/rss?hl=es-419&gl=MX&ceid=MX:es-419`;
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(rssUrl)}&ts=${Date.now()}`;
        const res = await axios.get(proxyUrl);
        const xml = res.data.contents;
        const titulos = xml.match(/<title>([^<]+)/g) || [];
        return titulos.slice(1, 11).map((t, i) => `${i + 1}. ${t.replace('<title>', '')}`);
    } catch (e) {
        return ["❌ No se pudo obtener el top hoy."];
    }
}

// Función 2: Investigar un tema o link en la web abierta
async function investigarEnWeb(entrada) {
    try {
        let busqueda = entrada;
        if (entrada.includes('http')) {
            busqueda = entrada.split('/').pop().replace(/-/g, ' ').substring(0, 50);
        }
        const query = encodeURIComponent(`${busqueda} hoy viral polemica redes sociales`);
        const url = `https://api.allorigins.win/get?url=${encodeURIComponent('https://duckduckgo.com/html/?q=' + query)}`;
        const res = await axios.get(url);
        const titulos = res.data.contents.match(/class="result__a">([^<]+)/g);
        return titulos ? titulos[0].replace('class="result__a">', '').trim() : entrada;
    } catch (e) { return entrada; }
}

// Función 3: Redactar con estilo Shownauta
async function redactarShownauta(contexto) {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `Actúa como Director de Shownauta. Noticia: "${contexto}".
        Redacta un post viral de Facebook:
        - Titular explosivo con emojis.
        - 2 párrafos de chisme informal y joven.
        - Pregunta "carnada" para generar comentarios.
        - SUGERENCIA DE IMAGEN: Describe detalladamente qué foto buscar o crear.
        - 5 Hashtags.
        IMPORTANTE: Sin negritas, usa lenguaje natural.`;
        
        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (e) { return "❌ Error al redactar."; }
}

// --- COMANDOS DEL BOT ---
bot.start((ctx) => ctx.reply('🚀 SHOWNAUTA RADAR v5.0\n\n- Escribe /top para ver las 10 de hoy.\n- Pega un LINK o un TEMA para crear un post.'));

bot.command('top', async (ctx) => {
    ctx.reply('📡 Rastreando tendencias de última hora...');
    const lista = await obtenerTopNoticias();
    ctx.reply("🔥 LAS 10 NOTICIAS DE HOY:\n\n" + lista.join('\n\n') + "\n\nCopia y pega la que quieras publicar.");
});

bot.on('text', async (ctx) => {
    if (ctx.message.text.startsWith('/')) return;
    ctx.reply('✍️ Investigando y redactando estilo Shownauta...');
    const info = await investigarEnWeb(ctx.message.text);
    const post = await redactarShownauta(info);
    ctx.reply(post);
});

bot.launch();
