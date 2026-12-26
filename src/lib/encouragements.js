// Le mot de Bingoo à chaque étape : il répond à la dernière réponse du membre. Encourageant, jamais un revenu ni une réussite promis.
const REPONSES = {
  debutant: "Une première fois, tout le monde en a eu une. Tu viens de commencer la tienne.",
  essai: "Tu as déjà essayé : tu sais des choses que les débutants ignorent. Cette fois, tu n’es plus seul.",
  entrepreneur: "Tu connais déjà le chemin. On va juste le faire plus vite.",
  complement: "Un petit revenu en plus, c’est souvent comme ça que les grandes histoires commencent.",
  independance: "L’indépendance se construit une décision à la fois. Tu viens d’en prendre une.",
  reconversion: "Pas besoin de tout quitter demain. Avance à ton rythme, un pas après l’autre.",
  entreprise: "Voir grand dès le départ, c’est une force. Garde ce cap.",
  liberte: "La liberté, ça se prépare. Et tu es justement en train de le faire.",
  explorer: "La curiosité, c’est le meilleur point de départ. Regardons ce qui t’attend.",
  "30min": "Un peu chaque jour vaut mieux que beaucoup une fois par mois. C’est assez pour démarrer.",
  "30a60": "Une heure bien utilisée, tous les jours, ça change un projet.",
  "1a3h": "Avec ce temps-là, tu peux avancer vite. Tiens le rythme.",
  temps_plein: "Quand on s’y met à fond, tout s’accélère. Bingoo suit la cadence.",
  aucune: "Ne pas savoir coder n’est plus un obstacle. La technique, c’est notre partie.",
  outils: "Si tu sais te servir d’un téléphone et d’un tableau, tu sauras piloter ton SaaS.",
  ia: "Tu parles déjà à l’IA ? Tu as une longueur d’avance.",
  dev: "Tu sais construire. Garde ton énergie pour trouver tes clients.",
};
const but = (n) => n <= 1500 ? "Un premier palier concret. Avec de la volonté, tu peux aller le chercher." : n <= 4000 ? "Un vrai objectif de vie. Personne n’y arrive en un jour, mais chaque client t’en rapproche."
  : n <= 9000 ? "C’est ambitieux, et c’est très bien. Vise haut, avance petit à petit." : "Rien n’est impossible. D’autres sont partis de zéro, pourquoi pas toi ?";
const PAGES = {
  experience: "Tous les business ont commencé par une simple envie. La tienne t’a mené ici.",
  opportunites: "D’autres vendent déjà ce genre de logiciel. Pourquoi pas toi ?",
  projet: "Tout à l’heure, c’était une envie. Maintenant, c’est un projet.",
  presentateur: "Pas envie de te montrer à la caméra ? Aucun souci, quelqu’un le fait pour toi.",
  compte: "Tu es allé plus loin que tous ceux qui se disent « un jour, peut-être ».",
  offres: "Tu as l’idée, l’objectif et l’envie. Il ne manque plus que le premier pas.",
  idee: "Ton idée n’a pas besoin d’être parfaite. Elle a besoin d’être écrite.",
  idee_resultats: "Regarde : ton idée commence déjà à ressembler à quelque chose.",
};
const AVANT = { motivation: "experience", disponibilite: "motivation", technique: "disponibilite", ambition: "technique" };
/** change : le membre a bougé la jauge ou choisi un domaine sur cet écran ; avant, on répond encore à l'étape d'avant. */
export function encouragement(page, { profilEntrepreneur: p = {}, goal, category } = {}, change = false) {
  if (page === "ambition" && change) return but(goal);
  if (page === "marche") return change && category ? `${category} : très bon choix. Quand un sujet te parle, tu tiens plus longtemps.` : but(goal);
  return REPONSES[p[AVANT[page]]] ?? PAGES[page] ?? null;
}
