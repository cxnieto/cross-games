export const NICK_A = [
  "Shadow", "Neon", "Pixel", "Frost", "Blaze", "Void", "Crimson", "Ghost", "Lunar", "Toxic", "Rapid", "Silent",
  "Cyber", "Storm", "Iron", "Nova", "Dark", "Hyper", "Venom", "Sakura", "Atomic", "Turbo", "Omega", "Rogue",
  "Mystic", "Savage", "Glitch", "Solar", "Arcane", "Phantom", "Rusty", "Lazy", "Chill", "Spicy", "Salty", "Cosmic",
  "Taco", "Panda", "Kaiju", "Ninja", "Viking", "Dragon", "Tigre", "Lobo", "Cuervo", "Zorro", "Halcon", "Fuego",
];
export const NICK_B = [
  "Viper", "Wolf", "Hunter", "Sniper", "Knight", "Fox", "Reaper", "Rider", "Slayer", "Ace", "Mage", "Tank",
  "Healer", "Main", "Gamer", "Player", "Lord", "Queen", "King", "Bot", "Rat", "Cat", "Owl", "Bear", "Shark",
  "Byte", "Core", "Spark", "Pulse", "Beast", "Monk", "Ronin", "Jinx", "Duke", "Kid", "Gg", "Pro", "Noob",
];

export const COUNTRIES: Array<[string, number, string[]]> = [
  ["MX", 18, ["es"]], ["PA", 10, ["es"]], ["CO", 10, ["es"]], ["AR", 9, ["es"]], ["CL", 6, ["es"]], ["PE", 6, ["es"]],
  ["ES", 9, ["es"]], ["US", 10, ["en", "es"]], ["BR", 9, ["pt"]], ["CR", 3, ["es"]], ["VE", 4, ["es"]], ["EC", 3, ["es"]],
  ["DO", 3, ["es"]], ["GT", 2, ["es"]], ["UY", 2, ["es"]], ["CA", 2, ["en"]], ["GB", 2, ["en"]], ["PT", 1, ["pt"]],
];

export const GAMES = [
  "Valorant", "League of Legends", "CS2", "Fortnite", "Marvel Rivals", "THE FINALS", "Minecraft", "Apex Legends",
  "Rocket League", "Overwatch 2", "Dota 2", "Call of Duty: Warzone", "Elden Ring", "Palworld", "Clash Royale",
  "EA SPORTS FC", "Genshin Impact", "Rainbow Six Siege", "Helldivers 2", "Street Fighter 6", "Hollow Knight: Silksong",
  "Brawlhalla", "GTA Online", "Monster Hunter Wilds",
];

export const RANKS: Record<string, string[]> = {
  Valorant: ["Hierro", "Bronce", "Plata", "Oro", "Platino", "Diamante", "Ascendente", "Inmortal", "Radiante"],
  "League of Legends": ["Hierro", "Bronce", "Plata", "Oro", "Platino", "Esmeralda", "Diamante", "Master"],
  CS2: ["5k", "8k", "11k", "14k", "17k", "20k", "23k"],
  "Marvel Rivals": ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Gran Maestro", "Celestial"],
  "Overwatch 2": ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Master"],
  "Rocket League": ["Plata", "Oro", "Platino", "Diamante", "Champion", "Grand Champ"],
  "Apex Legends": ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Master", "Predator"],
  "Rainbow Six Siege": ["Cobre", "Bronce", "Plata", "Oro", "Platino", "Esmeralda", "Diamante", "Campeón"],
  "Dota 2": ["Heraldo", "Guardián", "Cruzado", "Arconte", "Leyenda", "Ancestral", "Divino", "Inmortal"],
  "THE FINALS": ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Ruby"],
};

export interface ForumSeed {
  name: string;
  description: string;
  game: string | null;
  language: string;
  continent: string;
  country: string | null;
}

export const FORUMS: ForumSeed[] = [
  { name: "Gamers de Panamá", description: "La comunidad gamer de Panamá: torneos locales, LAN parties y gente para jugar en server Miami.", game: null, language: "es", continent: "NA", country: "PA" },
  { name: "Valorant Latam", description: "Agentes, line-ups, clips y búsqueda de dúo para Latam.", game: "Valorant", language: "es", continent: "SA", country: null },
  { name: "Valorant México", description: "Comunidad mexicana de Valorant. Scrims, premier y memes.", game: "Valorant", language: "es", continent: "NA", country: "MX" },
  { name: "League of Legends LAN", description: "Builds, parches y discusión de la región LAN.", game: "League of Legends", language: "es", continent: "NA", country: null },
  { name: "LoL LAS", description: "Todo sobre la región LAS: rankeds, clash y equipos.", game: "League of Legends", language: "es", continent: "SA", country: null },
  { name: "CS2 Latam", description: "Premier, FACEIT, configs y utilidades de Counter-Strike 2.", game: "CS2", language: "es", continent: "SA", country: null },
  { name: "Counter-Strike Brasil", description: "A maior comunidade de CS2 do Brasil.", game: "CS2", language: "pt", continent: "SA", country: "BR" },
  { name: "Marvel Rivals Hispano", description: "Composiciones, tier lists de héroes y equipos para competitivo.", game: "Marvel Rivals", language: "es", continent: "NA", country: null },
  { name: "THE FINALS Arena", description: "Builds Light/Medium/Heavy, cashouts y torneos de la comunidad.", game: "THE FINALS", language: "es", continent: "NA", country: null },
  { name: "Fortnite Competitivo", description: "Cash cups, rotaciones, ediciones y configuraciones.", game: "Fortnite", language: "es", continent: "NA", country: null },
  { name: "Minecraft Builders", description: "Construcciones, servidores, modpacks y redstone.", game: "Minecraft", language: "es", continent: "SA", country: null },
  { name: "Minecraft Mods & Modpacks", description: "Cobblemon, Create, Prominence y todo lo moddeado.", game: "Minecraft", language: "es", continent: "EU", country: null },
  { name: "Apex Legends Latam", description: "Leyendas, meta y grupos para rankeds.", game: "Apex Legends", language: "es", continent: "SA", country: null },
  { name: "Rocket League ES", description: "Mecánicas, replays y equipos 2v2/3v3.", game: "Rocket League", language: "es", continent: "EU", country: "ES" },
  { name: "Overwatch Hispano", description: "Roles, héroes y búsqueda de equipo.", game: "Overwatch 2", language: "es", continent: "EU", country: null },
  { name: "Dota 2 Sudamérica", description: "Parches, héroes y torneos de SA.", game: "Dota 2", language: "es", continent: "SA", country: "PE" },
  { name: "Warzone Squad Finder", description: "Encuentra squad, loadouts del meta y clips.", game: "Call of Duty: Warzone", language: "es", continent: "NA", country: null },
  { name: "Souls & Elden Ring", description: "Builds, jefes, lore y ayuda cooperativa.", game: "Elden Ring", language: "es", continent: "EU", country: null },
  { name: "Palworld Hispano", description: "Bases, breeding y servidores dedicados.", game: "Palworld", language: "es", continent: "NA", country: null },
  { name: "Clash Royale Arena", description: "Mazos, eventos y clanes.", game: "Clash Royale", language: "es", continent: "SA", country: "CO" },
  { name: "EA FC Ultimate Team", description: "Plantillas, SBCs y Division Rivals.", game: "EA SPORTS FC", language: "es", continent: "EU", country: "ES" },
  { name: "Genshin Impact ES", description: "Personajes, equipos y gachas.", game: "Genshin Impact", language: "es", continent: "SA", country: "AR" },
  { name: "Rainbow Six Latam", description: "Estrategias, operadores y equipos.", game: "Rainbow Six Siege", language: "es", continent: "SA", country: "CL" },
  { name: "Helldivers 2: Por la Súper Tierra", description: "Estratagemas, builds y operaciones en grupo.", game: "Helldivers 2", language: "es", continent: "NA", country: null },
  { name: "Street Fighter Latam", description: "Combos, frame data y torneos locales.", game: "Street Fighter 6", language: "es", continent: "NA", country: "MX" },
  { name: "Indie Gems", description: "Recomendaciones de juegos indie y joyas ocultas.", game: null, language: "es", continent: "EU", country: null },
  { name: "Setups & Hardware", description: "PCs, periféricos, monitores y ofertas.", game: null, language: "es", continent: "NA", country: null },
  { name: "Game Dev Latam", description: "Unity, Unreal, Godot y devlogs de la comunidad.", game: null, language: "es", continent: "SA", country: null },
  { name: "Memes Gamer", description: "Solo memes. Sin spoilers sin avisar.", game: null, language: "es", continent: "SA", country: null },
  { name: "Retro Gaming", description: "Consolas clásicas, emulación y colecciones.", game: null, language: "es", continent: "EU", country: "ES" },
  { name: "Brawlhalla Hispano", description: "Leyendas, combos y torneos 2v2.", game: "Brawlhalla", language: "es", continent: "SA", country: null },
  { name: "Gamers Colombia", description: "Comunidad colombiana: eventos, torneos y parches.", game: null, language: "es", continent: "SA", country: "CO" },
  { name: "Gamers Argentina", description: "Comunidad gamer argentina.", game: null, language: "es", continent: "SA", country: "AR" },
  { name: "NA Ranked Grinders", description: "Duo queue and team finding for NA servers.", game: null, language: "en", continent: "NA", country: "US" },
  { name: "Valorant NA", description: "Lineups, VODs and team recruitment for NA.", game: "Valorant", language: "en", continent: "NA", country: "US" },
  { name: "Gamers Brasil", description: "Comunidade gamer brasileira.", game: null, language: "pt", continent: "SA", country: "BR" },
  { name: "Monster Hunter Wilds", description: "Armas, sets y cacerías en grupo.", game: "Monster Hunter Wilds", language: "es", continent: "NA", country: null },
  { name: "GTA Online Crews", description: "Crews, golpes y negocios.", game: "GTA Online", language: "es", continent: "NA", country: null },
  { name: "Silksong Hype", description: "Teorías, speedruns y secretos de Hollow Knight: Silksong.", game: "Hollow Knight: Silksong", language: "es", continent: "EU", country: null },
  { name: "Torneos y Esports", description: "Calendario, resultados y discusión de esports.", game: null, language: "es", continent: "NA", country: null },
];

export const THREAD_TITLES_GENERIC = [
  "¿Qué juegan este fin de semana?",
  "Busco gente para jugar en las noches (UTC-5)",
  "Mi setup después de 2 años ahorrando",
  "¿Vale la pena comprarlo en oferta?",
  "Hilo de presentación: ¿de dónde son?",
  "Recomienden un juego cooperativo para 4",
  "¿Mando o teclado y ratón?",
  "Torneo comunitario este sábado, ¿quién se apunta?",
  "El mejor juego que jugaron este año",
  "¿Cuál es su juego de la infancia?",
  "Ping alto desde Centroamérica, ¿soluciones?",
  "¿Monitor 144 Hz o 240 Hz?",
  "Juegos infravalorados que nadie menciona",
  "Clip: la jugada más rara que me ha pasado",
  "¿Alguien más con problemas de servidores hoy?",
];

export const THREAD_TITLES_GAME = [
  "Tier list de {game} para esta temporada",
  "Guía rápida para subir a {rank} en {game}",
  "¿Qué opinan del último parche de {game}?",
  "Busco dúo en {game}, soy {rank}",
  "Mi configuración de sensibilidad para {game}",
  "{game}: errores comunes que te mantienen en {rank}",
  "¿Cuál es el personaje más roto de {game} ahora?",
  "Armando equipo para torneo de {game}",
  "Clip: clutch 1v4 en {game}",
  "¿Vale la pena volver a {game} en 2026?",
  "Llegué a {rank} en {game} después de meses",
  "Consejos para nuevos jugadores de {game}",
  "El meta de {game} está aburrido, cambien mi opinión",
  "Recomienden streamers de {game} en español",
  "¿Cuántas horas llevan en {game}?",
];

export const THREAD_BODIES = [
  "Llevo varias semanas dándole y quería saber qué piensa la comunidad. Los leo.",
  "Dejo mi experiencia por si a alguien le sirve. Cualquier duda pregunten en los comentarios.",
  "Juego casi todas las noches después del trabajo. Busco gente tranquila, sin tóxicos.",
  "No sé si soy yo, pero siento que cambió bastante desde la última actualización.",
  "Hice una lista con lo que me funcionó. No es la verdad absoluta, pero a mí me sirvió para subir.",
  "Pongan su opinión sin miedo, aquí se respeta todo mientras sea con argumentos.",
  "Tengo micrófono y Discord. Prefiero jugar con gente de Latam por el ping.",
  "",
  "Primera vez que publico aquí, espero que esté en el foro correcto.",
  "Después de probar varias configuraciones esta es la que mejor me queda.",
];

export const COMMENTS = [
  "Totalmente de acuerdo.", "Me pasó exactamente lo mismo jaja", "Buenísimo el aporte, gracias.",
  "No estoy de acuerdo, para mí es al revés.", "Agrégame y jugamos hoy.", "¿Qué región juegas?",
  "Esto debería estar fijado.", "Yo me apunto 🙋", "Depende mucho del rol que juegues.",
  "Jajaja el clip está brutal", "Lo probé y sí funciona.", "Mándame DM.", "Eso era antes del parche.",
  "Muy bien explicado.", "Yo subí haciendo justo eso.", "¿Qué sensibilidad usas?", "Puro Latam 🔥",
  "El meta cambia cada semana, paciencia.", "Gracias por compartir, me sirvió mucho.", "Se ve increíble tu setup",
  "100% recomendado.", "Yo prefiero mando para este juego.", "Ojalá lo arreglen pronto.", "GG",
  "Mañana en la noche puedo.", "¿Hay torneo para Centroamérica?", "Tremendo, sigue así.",
  "Yo juego desde Panamá y el ping a Miami es de 40ms.", "No le veo el problema sinceramente.",
  "Esto es lo que todos necesitábamos leer.",
];

export const POSTS = [
  "Por fin subí a {rank} en {game} 🔥 después de una semana de puro grind.",
  "¿Alguien para unas partidas de {game} esta noche?",
  "Hoy no se jugó, se sufrió. {game} me odia.",
  "Recomiéndenme un juego para jugar con mi novia, algo cooperativo.",
  "Nuevo récord personal en {game}. Ni yo me lo creo.",
  "Cambié mi sensibilidad y ahora juego peor 😭",
  "Domingo de {game} con los panas. Nada mejor.",
  "¿Soy el único que sigue jugando {game} en 2026?",
  "Armé mi primera PC. Se siente otra cosa.",
  "El último parche de {game} está buenísimo, no sé por qué se quejan.",
  "Clip de la noche: un ace en {game} y nadie lo grabó en el stream 🤡",
  "Busco squad fijo para {game}. Latam, con micrófono.",
  "Terminé {game} y estoy vacío por dentro. Qué juegazo.",
  "Mi gato pisó el teclado en plena ranked. Perdimos. Culpa de él.",
  "Tres horas en {game} y todavía no salgo de {rank}.",
  "¿Mejor audífono gamer calidad-precio? Acepto recomendaciones.",
  "Hoy toca stream de {game}, pasen a saludar.",
  "Lo más difícil de {game} no es el juego, es encontrar equipo que no sea tóxico.",
  "Nuevo setup terminado. Le falta RGB pero bueno.",
  "Volví a {game} después de un año y me siento perdido.",
  "Torneo comunitario de {game} el sábado. ¿Quién se anima?",
  "Ya salió la nueva temporada de {game}. ¿Qué tal les parece?",
  "Gané mi primer torneo local de {game} 🏆",
  "Si ven a alguien gritando en {game}, probablemente soy yo.",
  "Recomendación: jueguen {game} con amigos, es otra experiencia.",
  "Necesito un descanso de {game}. ¿Qué juego relajado me recomiendan?",
  "Llevo 500 horas en {game} y sigo aprendiendo cosas.",
  "La comunidad de {game} en Latam es lo mejor.",
];

export const DM_LINES = [
  "Hey, ¿juegas hoy?", "Dale, en 10 min me conecto", "¿Qué rango eres?", "Agrégame en Steam",
  "Jaja esa partida estuvo intensa", "Mañana a las 8 te parece?", "Perfecto", "GG bro",
  "¿Viste el nuevo parche?", "Sí, cambiaron todo", "Pásame tu config", "Te la mando ahorita",
];

export const LOCALE: Record<string, { titles: string[]; gameTitles: string[]; bodies: string[]; comments: string[] }> = {
  en: {
    titles: ["What are you playing this weekend?", "Looking for a chill squad (EST evenings)", "Best budget headset in 2026?", "Controller or mouse and keyboard?", "Underrated games nobody talks about", "Server issues tonight?"],
    gameTitles: ["{game} tier list for this season", "LF duo in {game}, I'm {rank}", "Thoughts on the latest {game} patch?", "Tips to climb out of {rank} in {game}", "Hit {rank} in {game} after months of grinding", "Is {game} worth coming back to in 2026?"],
    bodies: ["Curious what the community thinks.", "Mic and Discord ready. No toxicity please.", "Sharing what worked for me, happy to answer questions.", ""],
    comments: ["Totally agree.", "Add me, let's queue tonight.", "This should be pinned.", "Great tips, thanks!", "Depends on your role tbh.", "GG", "Same thing happened to me lol", "What region are you on?"],
  },
  pt: {
    titles: ["O que vocês estão jogando no fim de semana?", "Procurando squad para jogar à noite", "Melhor headset custo-benefício?", "Controle ou teclado e mouse?", "Jogos subestimados que ninguém comenta"],
    gameTitles: ["Tier list de {game} nesta temporada", "Procuro duo no {game}, sou {rank}", "O que acharam do último patch de {game}?", "Dicas para sair do {rank} no {game}", "Cheguei no {rank} no {game}!"],
    bodies: ["Quero saber a opinião de vocês.", "Tenho microfone e Discord. Sem toxicidade.", "Compartilhando o que funcionou pra mim.", ""],
    comments: ["Concordo totalmente.", "Me adiciona e jogamos hoje.", "Isso devia estar fixado.", "Valeu pelas dicas!", "GG", "Aconteceu o mesmo comigo kkkk", "Qual servidor você joga?"],
  },
};
