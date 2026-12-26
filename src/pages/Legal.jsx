import { useState } from "react";
import { supabase } from "../lib/supabase";
import brand from "../../brand.json";
import Logo from "../components/Logo";

const L = brand.legal;
// Éditeur : une société (SIRET) ou, en attendant sa création, une personne physique (nom, adresse, e-mail)
export const legalReady = !!(L.company && L.address && L.privacy_email);
const isPerson = !L.siret;

function Shell({ title, children }) {
  return (
    <div className="min-h-full bg-paper px-4 py-8 md:py-14">
      <div className="max-w-2xl mx-auto">
        <a href="#/" className="inline-block mb-8"><Logo /></a>
        <h1 className="font-serif text-4xl mb-6">{title}</h1>
        <div className="space-y-4 text-[15px] leading-relaxed text-ink [&_h2]:font-semibold [&_h2]:text-lg [&_h2]:mt-8">{children}</div>
        {legalReady && <LegalLinks className="mt-12" />}
      </div>
    </div>
  );
}

export function LegalLinks({ className = "" }) {
  if (!legalReady) return <p className={`text-xs text-ink-faint ${className}`}><a href="#/opposition" className="hover:text-ink">Ne plus être contacté</a></p>;
  return (
    <p className={`text-xs text-ink-faint flex flex-wrap gap-x-4 gap-y-1 ${className}`}>
      <a href="#/mentions-legales" className="hover:text-ink">Mentions légales</a>
      <a href="#/confidentialite" className="hover:text-ink">Confidentialité</a>
      <a href="#/conditions" className="hover:text-ink">Conditions d'utilisation</a>
      <a href="#/opposition" className="hover:text-ink">Ne plus être contacté</a>
    </p>
  );
}

/** Page publique : un destinataire demande à ne plus jamais être contacté (toute la plateforme). */
export function Opposition() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle");
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setErr(""); setState("busy");
    const { error } = await supabase.rpc("opt_out", { p_email: email });
    if (error) { setErr(error.message.includes("invalide") ? "Cette adresse e-mail n'est pas valide." : "Une erreur est survenue, réessaie dans un instant."); setState("idle"); }
    else setState("done");
  };
  return (
    <Shell title="Ne plus être contacté">
      <p>Vous avez reçu un message de prospection envoyé avec {brand.name} et vous ne souhaitez plus être sollicité ? Indiquez votre adresse e-mail : elle sera bloquée pour <b>toutes</b> les entreprises qui utilisent {brand.name}, définitivement.</p>
      {state === "done" ? (
        <p className="rounded-xl bg-white border border-line p-5"><b>C'est fait.</b> L'adresse {email.trim().toLowerCase()} ne recevra plus aucun message de prospection envoyé avec {brand.name}. Les messages déjà programmés ont été annulés.</p>
      ) : (
        <form onSubmit={submit} className="rounded-xl bg-white border border-line p-5 space-y-3">
          <label className="block text-sm font-medium" htmlFor="optout">Votre adresse e-mail</label>
          <input id="optout" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom.nom@entreprise.fr" className="w-full rounded-lg border border-line px-3 py-2.5 bg-white" />
          {err && <p className="text-sm text-bad">{err}</p>}
          <button disabled={state === "busy"} className="rounded-full bg-ink text-white px-5 py-2.5 text-sm font-medium disabled:opacity-50">{state === "busy" ? "Enregistrement…" : "Ne plus être contacté"}</button>
        </form>
      )}
      <p className="text-sm text-ink-soft">Vous pouvez aussi simplement répondre « STOP » à n'importe quel message reçu.{L.privacy_email ? ` Pour toute autre demande sur vos données (accès, rectification, effacement) : ${L.privacy_email}.` : ""}</p>
    </Shell>
  );
}

const editor = () => isPerson ? `${L.company}, personne physique, ${L.address}` : `${L.company}${L.form ? `, ${L.form}` : ""}${L.capital ? ` au capital de ${L.capital}` : ""}, dont le siège est situé ${L.address}${L.rcs ? `, immatriculée au RCS de ${L.rcs}` : ""}, SIRET ${L.siret}${L.vat ? `, TVA intracommunautaire ${L.vat}` : ""}`;
const UPDATED = "24 décembre 2026";
const contact = () => L.contact_email || L.privacy_email;

export function MentionsLegales() {
  return (
    <Shell title="Mentions légales">
      <p className="text-sm text-ink-soft">Dernière mise à jour : {UPDATED}</p>
      <h2>Éditeur</h2>
      <p>Le site et l'application {brand.name} sont édités par {editor()}.</p>
      <p>Contact : {contact()}</p>
      {L.director && <p>Directeur de la publication : {L.director}.</p>}
      <h2>Hébergement</h2>
      <p>Site : {L.host}.</p>
      <p>Données et traitements : {L.data_host}.</p>
      <h2>Propriété intellectuelle</h2>
      <p>La marque {brand.name}, le logo, les textes, les illustrations, les personnages et le logiciel sont la propriété de {L.company}. Toute reproduction ou réutilisation sans autorisation écrite est interdite. Les marques et noms d'entreprises tiers cités dans l'application ou sur le site appartiennent à leurs titulaires et ne sont mentionnés qu'à titre d'information.</p>
      <h2>Données publiques</h2>
      <p>{brand.name} s'appuie sur des données publiques et réutilisables : données essentielles de la commande publique, BOAMP, BODACC, registre national des entreprises (Sirene), TED, ainsi que les informations publiées par les entreprises elles-mêmes. Chaque information affichée indique sa source.</p>
      <p>La base Explorer est constituée par la lecture des pages publiques des logiciels recensés (accueil, tarifs, carrières, nouveautés), dans le respect de leur fichier robots.txt, et par des articles de presse et documents publics pour les chiffres d'entreprise. Un éditeur peut demander la correction ou le retrait de sa fiche : <a className="underline" href="#/retrait">BingooBot et retrait</a>.</p>
      <h2>Données personnelles</h2>
      <p>Le traitement des données est décrit dans la <a className="underline" href="#/confidentialite">politique de confidentialité</a>. Pour ne plus être contacté par une entreprise utilisant {brand.name} : <a className="underline" href="#/opposition">Ne plus être contacté</a>.</p>
    </Shell>
  );
}

export function Confidentialite() {
  return (
    <Shell title="Politique de confidentialité">
      <p className="text-sm text-ink-soft">Dernière mise à jour : {UPDATED}</p>
      <p>Cette politique explique comment {L.company} traite les données personnelles dans le cadre de {brand.name}, conformément au Règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés.</p>

      <h2>1. Qui est responsable ?</h2>
      <p>Pour les données de ses utilisateurs (comptes, facturation, site internet), {L.company} est <b>responsable de traitement</b>.</p>
      <p>Pour les données des personnes que nos clients prospectent, chaque entreprise cliente est <b>responsable de traitement</b> de sa prospection ; {L.company} agit pour son compte en tant que <b>sous-traitant</b> (article 28 du RGPD), dans les conditions prévues aux <a className="underline" href="#/conditions">conditions d'utilisation</a>.</p>
      <p>Contact pour toute question sur vos données : {L.privacy_email}.</p>

      <h2>Business Lens pour Chrome</h2>
      <p>Pour relier le panneau à votre compte, l’extension lit votre session sur bingoo.fr et www.bingoo.fr. Elle conserve localement votre adresse électronique, les jetons de connexion et leur date d’expiration. Elle utilise Supabase pour renouveler la session et transmettre vos demandes à Bingoo!.</p>
      <p>Quand vous lancez une analyse, le panneau envoie à Bingoo! l’adresse de la page sans paramètres ni fragment, son titre, sa description, des extraits de texte visible, les liens, les prix, les outils détectés et, si elle existe, la page de tarifs du même site. Selon votre offre, Anthropic peut traiter ces extraits pour produire l’analyse. Utilisez uniquement des pages publiques sans informations confidentielles. Bingoo! journalise le domaine analysé dans votre espace.</p>
      <p>Les 20 dernières analyses restent dans votre profil Chrome. Si vous choisissez de poursuivre sur Bingoo!, le résumé ou la demande passe dans l’adresse ouverte par le navigateur. Les règles de conservation de votre espace s’appliquent aux éléments que vous y enregistrez.</p>
      <p>Dans la version complète 1.1 uniquement, la pastille de revenus transmet automatiquement à Bingoo! le domaine des onglets consultés lorsque vous êtes connecté, même sans demande d’analyse. Le résultat est réutilisé pendant 24 heures et le cache local conserve environ 500 domaines. Une analyse par clic droit transmet la sélection ou le contenu de la page.</p>
      <p>Ces traitements servent à fournir le service demandé. Les données de navigation ne sont ni vendues ni utilisées pour le ciblage publicitaire. Désinstaller l’extension supprime son stockage local. Pour exercer vos droits sur les données du serveur, écrivez à {L.privacy_email}.</p>

      <h2>2. Les utilisateurs de {brand.name}</h2>
      <p><b>Données :</b> nom, adresse e-mail, entreprise, réglages, contenu saisi dans l'application, historique d'utilisation, données de facturation (le paiement par carte est traité par Stripe : {brand.name} ne voit jamais votre numéro de carte).</p>
      <p><b>Finalités et bases légales :</b> fournir le service et le support (exécution du contrat) ; facturer et tenir la comptabilité (obligation légale) ; sécuriser le service et prévenir les abus (intérêt légitime) ; vous informer des évolutions du service (intérêt légitime, désinscription possible à tout moment).</p>
      <p><b>Durée :</b> pendant l'abonnement, puis 3 ans après la fin de la relation pour la gestion commerciale ; 10 ans pour les pièces comptables.</p>

      <h2>3. Les personnes prospectées</h2>
      <p>{brand.name} aide des entreprises à contacter d'autres entreprises (prospection entre professionnels). Les données utilisées sont <b>professionnelles</b> : nom de l'entreprise, adresse, dirigeants publiés au registre officiel, fonction, e-mail et téléphone professionnels publiés par l'entreprise ou retrouvés par un service spécialisé, profil LinkedIn public.</p>
      <p><b>Sources :</b> registre national des entreprises, annonces légales (BODACC), avis de marchés publics (BOAMP, TED, données de la commande publique), sites internet des entreprises, offres d'emploi publiques, services de recherche d'adresses professionnelles.</p>
      <p><b>Base légale :</b> l'intérêt légitime de l'entreprise qui prospecte, pour un message en rapport avec la fonction professionnelle de la personne contactée, conformément à l'article L34-5 du Code des postes et des communications électroniques et aux recommandations de la CNIL. Aucun particulier n'est prospecté par e-mail sans son consentement.</p>
      <p><b>Information et opposition :</b> chaque message indique qui écrit et permet de s'opposer en répondant « STOP ». La page <a className="underline" href="#/opposition">Ne plus être contacté</a> bloque l'adresse pour <b>toutes</b> les entreprises utilisant {brand.name}, définitivement.</p>
      <p><b>Durée :</b> les données d'un prospect sans échange sont supprimées au plus tard 3 ans après le dernier contact. Les adresses opposées sont conservées dans une liste d'exclusion, uniquement pour garantir qu'elles ne soient plus jamais contactées.</p>

      <h2>4. Visiteurs des sites de nos clients</h2>
      <p>Si un client installe le script de suivi {brand.name} sur son site, le script mesure les pages vues sans cookie, avec un identifiant de session aléatoire qui disparaît à la fermeture de l'onglet. Pour reconnaître l'entreprise qui visite, {brand.name} consulte le titulaire public de l'adresse IP (registres RIPE, ARIN) : seul le <b>nom de l'entreprise</b> est conservé, jamais l'adresse IP, et uniquement quand il s'agit d'une entreprise et non d'un particulier ou d'un opérateur. Le client qui installe le script en informe ses visiteurs.</p>

      <h2>4 bis. Clients des logiciels construits avec {brand.name}</h2>
      <p>Quand vous utilisez un logiciel construit avec {brand.name} par l'un de nos clients (compte, données saisies, page publique de réservation ou de formulaire), c'est ce client, éditeur du logiciel, qui est responsable de vos données ; {brand.name} les héberge pour lui en tant que sous-traitant, dans l'Union européenne. Les mots de passe sont chiffrés, les données de chaque entreprise sont séparées. Les textes envoyés à l'assistant d'intelligence artificielle intégré sont transmis à notre fournisseur d'IA (Anthropic) pour produire la réponse, sans servir à entraîner ses modèles. Pour exercer vos droits, adressez-vous d'abord à l'éditeur du logiciel ; à défaut, à {L.privacy_email}.</p>

      <h2>5. L'extension Chrome {brand.name}</h2>
      <p><b>Fiche entreprise :</b> quand vous cliquez sur l'icône de l'extension, l'adresse du site ouvert est envoyée à {brand.name} pour afficher la fiche de l'entreprise. Rien n'est envoyé tant que vous ne cliquez pas, et l'extension ne lit ni votre historique ni le contenu des autres sites.</p>
      <p><b>Pilote LinkedIn (si vous l'activez) :</b> l'extension ouvre les profils LinkedIn de vos prospects, envoie les invitations et le premier message que vous avez validés dans {brand.name}, puis transmet uniquement le résultat de chaque action (invitation envoyée, acceptée, message envoyé). Elle agit avec votre propre session LinkedIn : {brand.name} ne voit jamais vos identifiants, vos messages privés ni vos contacts.</p>
      <p><b>Réponses LinkedIn (option, activée par défaut avec le pilote, désactivable dans l'extension) :</b> toutes les 2 heures en semaine, l'extension lit la liste de vos conversations LinkedIn (nom et début du dernier message). Bingoo! ne garde que les conversations avec vos prospects, pour vous signaler leur réponse ; les autres sont ignorées et jamais enregistrées.</p>
      <p><b>Badge (option, désactivée par défaut) :</b> si vous l'activez, l'adresse de chaque site que vous visitez est envoyée à {brand.name} pour afficher le nombre de signaux connus sur l'entreprise. Rien n'est conservé.</p>
      <p><b>Gmail (option, désactivée par défaut) :</b> si vous l'activez, l'adresse de l'expéditeur de l'e-mail ouvert est comparée à vos prospects pour afficher leur fiche. Le contenu de vos e-mails n'est jamais lu ni envoyé.</p>
      <p>Les données passées par l'extension servent uniquement à faire fonctionner ces deux fonctions. Elles ne sont jamais vendues, ni utilisées pour de la publicité ou pour évaluer une solvabilité, ni lues par une personne sauf à votre demande pour le support.</p>

      <h2>5 bis. Données de votre compte Google</h2>
      <p>Si vous connectez votre boîte Gmail avec le bouton « Se connecter avec Google », {brand.name} demande seulement les autorisations nécessaires : envoyer les e-mails de prospection que vous avez validés (ou programmés en pilote automatique) depuis votre adresse, et, si vous l'acceptez, lire les e-mails reçus pour repérer les réponses de vos prospects et les e-mails revenus en erreur.</p>
      <p>Ces données servent uniquement à faire fonctionner ces deux fonctions pour vous. Elles ne sont jamais vendues, jamais utilisées pour de la publicité, jamais utilisées pour entraîner un modèle d'intelligence artificielle, et ne sont lues par une personne qu'avec votre accord explicite (support) ou si la loi l'impose. Les jetons d'accès sont chiffrés. Vous pouvez retirer l'accès à tout moment dans {brand.name} (Connexions) ou dans votre compte Google.</p>
      <p>L'utilisation et le transfert à toute autre application des informations reçues des API Google respectent les <a className="underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">règles des services API Google relatives aux données des utilisateurs</a> (Google API Services User Data Policy), y compris les exigences d'utilisation limitée (Limited Use).</p>

      <h2>5 ter. Explorer (base de logiciels SaaS)</h2>
      <p>Explorer recense des <b>entreprises</b> qui éditent des logiciels : nom, site, prix, formules, offres d'emploi publiées, nouveautés, et, quand ils sont publiés par la presse ou par l'entreprise, ses chiffres (chiffre d'affaires, levées de fonds, salariés). Les seules données personnelles qu'Explorer peut afficher sont les <b>noms des fondateurs ou dirigeants</b> tels qu'ils sont cités publiquement, dans le récit de l'entreprise.</p>
      <p><b>Base légale :</b> intérêt légitime (information sur le marché du logiciel). <b>Sources :</b> pages publiques du logiciel, articles de presse, documents officiels (registres, autorités de marché), toujours cités. <b>Durée :</b> tant que l'entreprise figure dans la base. <b>Opposition :</b> toute personne citée peut demander le retrait de son nom à {L.privacy_email}, traité sous 72 heures ; un éditeur peut demander la correction ou le retrait de sa fiche depuis la page <a className="underline" href="#/retrait">BingooBot et retrait</a>.</p>
      <p>Les SaaS que vous suivez et les fiches que vous ouvrez sont enregistrés pour votre espace uniquement (alertes du lundi, limite de fiches de votre formule). Ils ne sont ni partagés, ni visibles des autres utilisateurs ou des éditeurs concernés.</p>

      <h2>6. Destinataires et sous-traitants</h2>
      <p>Les données ne sont jamais vendues. Elles sont traitées par les prestataires techniques suivants, liés par contrat :</p>
      <ul className="list-disc pl-5 space-y-1">
        <li>Supabase : base de données et serveurs, hébergés dans l'Union européenne (Paris).</li>
        <li>Vercel : hébergement du site (États-Unis).</li>
        <li>Resend : envoi et réception des e-mails (région Union européenne).</li>
        <li>Anthropic : intelligence artificielle pour l'analyse et la rédaction (États-Unis). Les données envoyées ne servent pas à entraîner ses modèles.</li>
        <li>Stripe : paiement et facturation.</li>
        <li>Cloudflare : sécurité et acheminement du trafic.</li>
        <li>Si vous les connectez : Google (boîte Gmail, agenda), votre messagerie (OVH, IONOS, Zoho…), votre CRM (HubSpot, Pipedrive), et les services de recherche d'adresses professionnelles (Dropcontact, BetterContact, FullEnrich).</li>
      </ul>
      <p>Les transferts hors de l'Union européenne sont encadrés par le cadre de protection des données UE–États-Unis (Data Privacy Framework) ou par les clauses contractuelles types de la Commission européenne.</p>

      <h2>7. Sécurité</h2>
      <p>Connexions chiffrées, données de chaque entreprise cloisonnées, mots de passe et jetons de messagerie chiffrés, clés d'accès stockées sous forme d'empreinte, accès aux données limité au strict nécessaire.</p>

      <h2>8. Cookies</h2>
      <p>{brand.name} n'utilise <b>aucun cookie publicitaire ni de mesure d'audience tierce</b>. L'application utilise uniquement le stockage local du navigateur, strictement nécessaire pour garder votre session ouverte et retenir vos préférences. Aucun consentement n'est donc requis.</p>

      <h2>9. Vos droits</h2>
      <p>Vous pouvez demander l'accès à vos données, leur rectification, leur effacement, la limitation de leur traitement ou leur portabilité, et vous opposer à leur traitement, en écrivant à {L.privacy_email}. Nous répondons sous un mois. Si vous avez été prospecté par un client de {brand.name}, nous transmettons votre demande à l'entreprise concernée et appliquons immédiatement toute opposition.</p>
      <p>Vous pouvez introduire une réclamation auprès de la CNIL : www.cnil.fr, 3 place de Fontenoy, 75007 Paris.</p>
    </Shell>
  );
}

export function Conditions() {
  return (
    <Shell title="Conditions générales d'utilisation et de vente">
      <p className="text-sm text-ink-soft">Dernière mise à jour : {UPDATED}</p>
      <p>Les présentes conditions régissent l'utilisation de {brand.name}, service édité par {editor()} (« nous »), par les personnes qui y souscrivent (« vous »), professionnels ou particuliers. Si vous utilisez {brand.name} à titre personnel, en dehors de toute activité professionnelle (« consommateur »), vous bénéficiez en plus des protections du Code de la consommation rappelées à l'article 3 bis.</p>

      <h2>1. Le service</h2>
      <p>{brand.name} est un service en ligne, sur abonnement, qui aide à lancer un logiciel en ligne (SaaS) en partant d'un logiciel qui génère déjà des revenus : découverte de logiciels aux revenus vérifiés (Explorer), analyse de leurs pages publiques, conception d'une version originale, construction (par l'intelligence artificielle du membre ou par {brand.name}), validation par le membre puis hébergement, plan d'acquisition à valider, vidéos UGC avec avatar et suivi des chiffres (visiteurs, inscriptions, paiements).</p>
      <p>Certaines fonctions de {brand.name} (aperçus, constructions, modifications, textes, images et vidéos) sont réalisées à l'aide de systèmes d'intelligence artificielle.</p>

      <h2>1 bis. Explorer et « Lancer ta version »</h2>
      <p>{brand.name} permet aussi d'observer le marché des logiciels en ligne (Explorer : fiches, niches, classement, tendances) et de lancer votre propre logiciel inspiré d'un logiciel qui marche (« Lancer ta version ») : préparation d'un projet (fonctionnalités équivalentes, prix, plan), page de précommande, puis construction et hébergement d'une application web (site, comptes de vos clients, écrans, pages publiques, assistant d'intelligence artificielle intégré, encaissement par votre propre compte Stripe).</p>

      <h2>2. Compte et découverte avant paiement</h2>
      <p>La création d'un compte nécessite des informations exactes. Vous êtes responsable de la confidentialité de vos identifiants et des actions réalisées depuis votre compte et par les membres de votre équipe. Sans abonnement, l'offre gratuite permet d'explorer en accès limité et de construire un logiciel visible par vous seul ; sa mise en ligne nécessite une offre payante.</p>

      <h2>3. Formules, prix et paiement</h2>
      <p>Deux offres sont proposées : <b>Bingoo Gratuit</b> (questionnaire personnalisé, recommandation d'une opportunité, exemples d’entreprises et de leurs revenus, aperçu flouté du futur logiciel, exploration limitée) et <b>Bingoo Premium</b> à 29,99 € TTC par mois (construction automatique du logiciel par Bingoo ou avec votre propre intelligence artificielle, hébergement et publication, Explorer complet et bibliothèque de publicités, plan d'acquisition sur 30 jours, vidéos UGC, Bingoo Intelligence, Analytics et Growth Engine). Les abonnements Bingoo Pro et Bingoo Build souscrits avant le 21 décembre 2026 restent en vigueur à leurs conditions et à leur prix tant qu'ils ne sont pas résiliés ou modifiés par l'abonné. L'objectif de revenu indiqué pendant le parcours sert à orienter le projet : il ne constitue ni une promesse ni une garantie de résultat.</p>
      <p>L'abonnement est payable d'avance, chaque mois, par carte bancaire via Stripe. Pour les professionnels uniquement, tout retard de paiement entraîne de plein droit des pénalités au taux d'intérêt légal multiplié par trois et une indemnité forfaitaire de 40 € pour frais de recouvrement.</p>
      <p>Nous pouvons faire évoluer nos prix ; le nouveau prix s'applique à la période suivante, après information au moins 30 jours à l'avance. <b>Prix fondateur :</b> le prix fondateur obtenu à l'inscription reste garanti tant que l'abonnement n'est pas interrompu (il n'est pas concerné par ces évolutions).</p>
      <p><b>Logiciels hébergés.</b> Bingoo Premium comprend 3 logiciels hébergés (Bingoo Pro : 1, Bingoo Build : 3). Un logiciel construit reste privé (visible par vous seul) jusqu'à ce que vous le publiiez depuis votre bureau.</p>
      <p><b>Paiement refusé.</b> Si un renouvellement n'est pas payé, vous en êtes informé par e-mail et dans l'application, et de nouvelles tentatives de prélèvement ont lieu pendant environ deux semaines. Dès le refus, les fonctions d'intelligence artificielle sont suspendues. <b>Cinq jours après le premier refus</b>, l'accès à {brand.name} et votre logiciel construit avec {brand.name} sont mis en pause (vos clients voient une page « service momentanément indisponible »). Tout est rétabli dès le paiement. Si aucune tentative n'aboutit, l'abonnement est résilié.</p>
      <p><b>Parrainage.</b> Quand une entreprise s'inscrit avec votre lien de parrainage puis règle son premier abonnement, vous recevez chacun un mois offert, déduit de la facture suivante. Le parrainage d'une entreprise que vous contrôlez ou de votre propre compte n'ouvre aucun droit.</p>

      <p><b>Livraison de votre logiciel.</b> Si Bingoo Premium ne vous a pas livré un logiciel fonctionnel dans les 72 heures suivant votre premier paiement, vous pouvez demander le remboursement intégral de ce paiement en écrivant à {contact()}. Ce remboursement s'ajoute à vos autres droits, notamment ceux de l'article 3 bis, et ne les limite pas.</p>

      <h2>3 bis. Si vous êtes un consommateur</h2>
      <p><b>Droit de rétractation.</b> Vous disposez de 14 jours à compter de votre souscription pour vous rétracter, sans avoir à vous justifier (articles L221-18 et suivants du Code de la consommation). Il suffit de nous l'écrire à {contact()} (un simple message suffit) ; le remboursement intervient dans les 14 jours, par le moyen de paiement utilisé.</p>
      <p><b>Accès immédiat.</b> En payant, vous demandez à utiliser {brand.name} tout de suite, pendant le délai de rétractation. Si vous vous rétractez ensuite, nous retenons seulement la part correspondant au temps déjà écoulé (article L221-25), et les crédits déjà utilisés. Les packs de crédits sont du contenu numérique fourni dès l'achat : en les achetant, vous demandez leur fourniture immédiate et renoncez à votre droit de rétractation pour ces crédits une fois qu'ils sont utilisés (article L221-28, 13°).</p>
      <p><b>Garantie légale de conformité.</b> Le service doit être conforme à ce qui est décrit au moment de la souscription (articles L224-25-1 et suivants du Code de la consommation). En cas de défaut, écrivez-nous : nous le corrigeons, ou, à défaut, vous pouvez obtenir une réduction du prix ou mettre fin au contrat.</p>
      <p>Les limitations de responsabilité de l'article 10 ne s'appliquent pas aux droits que la loi vous garantit en tant que consommateur.</p>

      <h2>4. Durée et résiliation</h2>
      <p>L'abonnement est sans engagement de durée au-delà de la période payée : il se renouvelle automatiquement et peut être résilié à tout moment depuis l'espace Abonnement, avec effet à la fin de la période en cours. Les sommes versées ne sont pas remboursées, sauf manquement de notre part. Nous pouvons suspendre ou résilier un compte en cas de manquement grave aux présentes conditions, notamment en cas d'usage abusif ou illicite du service. À la fin d'un abonnement résilié, votre logiciel reste en ligne cinq jours, puis il est mis en pause. Si certains de vos clients vous ont déjà payé une période, leurs prochains prélèvements sont suspendus, nous les en prévenons par e-mail et le logiciel leur reste ouvert jusqu'à la fin de la dernière période payée ; les remboursements éventuels restent à votre charge. Vos données sont conservées 90 jours après la mise en pause pour vous permettre de revenir, puis supprimées (article 8).</p>

      <h2>5. Vos engagements</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>Utiliser {brand.name} et votre logiciel dans le respect de la loi, notamment du RGPD, du droit de la consommation et du droit de la propriété intellectuelle.</li>
        <li>Ne pas utiliser {brand.name} pour créer ou diffuser des contenus illicites, trompeurs, diffamatoires ou portant atteinte aux droits de tiers.</li>
        <li>Ne pas contourner les limites techniques du service, ni tenter d'accéder aux données d'autres utilisateurs.</li>
        <li>Rester responsable des publicités, vidéos et messages que vous publiez à partir des suggestions de {brand.name}.</li>
      </ul>

      <h2>5 bis. S'inspirer d'un logiciel : ce que vous vous engagez à ne pas reprendre</h2>
      <p>« Lancer sa version » désigne ici le fait de proposer les mêmes fonctionnalités, pour les mêmes clients, ce que permet la libre concurrence. Vous vous engagez à ne pas reprendre la marque, le nom, le logo, les textes, les images, le design, le code ni les données du logiciel dont vous vous inspirez, et à ne pas laisser croire à un lien avec lui. {brand.name} retire automatiquement son nom et son adresse de ce qu'il génère et écarte les noms trop ressemblants, mais vous restez seul responsable de ce que vous publiez, de vos noms commerciaux (vérifiez leur disponibilité, notamment auprès de l'INPI) et du respect des droits des tiers.</p>

      <h2>5 ter. Votre logiciel construit avec {brand.name}</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li><b>Vous en êtes l'éditeur.</b> Vous vendez à vos propres clients, sous votre nom, à vos conditions ; vous leur devez les informations légales (mentions, conditions de vente, confidentialité) et le service promis. {brand.name} n'est pas partie à vos ventes.</li>
        <li><b>Encaissement.</b> Les paiements de vos clients passent par votre propre compte Stripe, dont vous gardez la clé ; {brand.name} ne perçoit rien sur vos ventes.</li>
        <li><b>Précommandes.</b> Une précommande engage à livrer : si le logiciel n'ouvre pas, ou si vos clients sont des consommateurs qui exercent leur droit de rétractation, vous devez les rembourser.</li>
        <li><b>Hébergement.</b> L'application est hébergée par {brand.name} pendant votre abonnement. Vous pouvez en télécharger le code à tout moment (onglet Code) pour l'héberger ailleurs. Il est mis en pause dans les cas prévus aux articles 3 (paiement refusé) et 4 (fin d'abonnement) ; en dehors de ces cas, nous vous prévenons avant toute mise hors ligne.</li>
        <li><b>Données de vos clients.</b> Pour les données saisies par vos clients dans votre application, vous êtes responsable de traitement et {brand.name} agit comme sous-traitant (article 9 ci-dessous).</li>
        <li><b>Assistant d'intelligence artificielle intégré.</b> Votre abonnement comprend jusqu'à 300 requêtes par mois, tous vos logiciels réunis, dans la limite d'un coût d'utilisation de 2 € par mois, et l'usage est plafonné chaque jour par compte et par application. Au-delà, l'assistant s'arrête jusqu'au mois suivant, sauf si vous branchez votre propre clé Anthropic : sa consommation vous est alors facturée directement par Anthropic ; ses réponses peuvent contenir des erreurs et doivent être relues par vos clients.</li>
        <li><b>Contrôle avant livraison.</b> {brand.name} ouvre chaque écran avec des données d'exemple et répare ceux qui ne fonctionnent pas, sans garantir l'absence de toute erreur : testez votre application avant de la proposer.</li>
      </ul>

      <h2>6. Limites d'usage</h2>
      <p>Chaque offre comprend, par mois, des limites affichées dans l'application et fixées d'après le coût réel des traitements. Bingoo Premium : 3 constructions complètes de logiciel, 3 logiciels hébergés, 3 vidéos UGC de 15 à 20 secondes environ (créées au lancement le premier mois), 200 fiches détaillées, 50 rapports et 150 publicités dans Explorer. Les corrections d'un logiciel déjà construit ne comptent pas dans les constructions, dans la limite du volume de traitement compris chaque mois dans l'offre. Les abonnements Bingoo Premium souscrits avant le 24 décembre 2026 conservent 4 vidéos UGC par mois. Bingoo Pro et Bingoo Build (abonnements existants) conservent leurs limites : Pro 50 fiches, 10 rapports, 30 publicités, 2 projets ; Build 200 fiches, 50 rapports, 150 publicités, 4 projets, 3 logiciels hébergés, 4 vidéos UGC et 3 constructions complètes.</p>

      <h2>6 bis. Explorer : nature des informations et réutilisation</h2>
      <p>Le catalogue d'Explorer réunit des logiciels vérifiés par nos soins et des « inspirations », repérées automatiquement sur leurs pages publiques : pour ces dernières, les revenus sont inconnus et la fiche peut être incomplète ou datée. Leur présence ne vaut ni partenariat, ni recommandation ; les noms et images appartiennent à leurs propriétaires, qui peuvent demander le retrait de leur fiche. Le statut de faisabilité est une estimation, contrôlée avant tout paiement. Chaque montant porte sa source et sa date : soit le chiffre d'affaires de l'entreprise éditrice, tiré de ses comptes déposés et publiés par l'annuaire des entreprises de l'État, soit un revenu rendu public par le fondateur, que nous n'avons pas audité. Le chiffre d'affaires d'une entreprise peut couvrir d'autres activités que le logiciel présenté ; ces montants peuvent être anciens et ne sont pas des bénéfices. Le score de croissance et les idées de marché sont des indicateurs calculés à partir de ces relevés (recrutement, nouveautés, prix, pays), pas des prévisions. Rien dans Explorer ne constitue un conseil en investissement, juridique ou stratégique.</p>
      <p>Explorer est une base de données protégée (articles L341-1 et suivants du Code de la propriété intellectuelle). Vous pouvez consulter, comparer et citer ses informations pour vos propres besoins, mais pas extraire ou réutiliser de façon systématique tout ou partie substantielle de la base (copie massive, aspiration automatisée, revente, constitution d'un service concurrent), ni contourner les limites de consultation de votre formule.</p>

      <h2>7. Disponibilité</h2>
      <p>Nous faisons nos meilleurs efforts pour assurer la disponibilité du service, sans garantie de fonctionnement ininterrompu. Des interruptions peuvent survenir pour maintenance, mise à jour ou en raison de prestataires tiers (hébergement, messagerie, sources de données publiques).</p>

      <h2>8. Vos données</h2>
      <p>Vos données restent les vôtres. Dans les réglages du projet, le propriétaire peut télécharger une archive ZIP contenant les écrans du SaaS, les dossiers et décisions liés ainsi que les données de son espace personnel associé à la même adresse vérifiée. Les espaces privés des clients, pièces jointes et identifiants de connexion sont exclus. Au-delà de 8 Mio avant compression, contactez le support. À la fin de l'abonnement, ou de l'aperçu gratuit s'il n'est pas suivi d'un abonnement, elles sont conservées 90 jours, puis supprimées automatiquement, sauf obligation légale de conservation.</p>

      <h2>9. Protection des données (article 28 du RGPD)</h2>
      <p>Pour les données des personnes qui utilisent votre logiciel (vos clients et leurs utilisateurs), vous êtes responsable de traitement et nous agissons comme sous-traitant. À ce titre, nous nous engageons à : traiter ces données uniquement pour fournir le service et selon vos instructions ; en garantir la confidentialité et la sécurité ; n'avoir recours qu'aux sous-traitants listés dans la <a className="underline" href="#/confidentialite">politique de confidentialité</a>, liés par des obligations équivalentes ; vous aider à répondre aux demandes d'exercice de droits ; vous notifier toute violation de données dans les meilleurs délais ; supprimer ou restituer les données à la fin du contrat ; mettre à votre disposition les informations nécessaires pour démontrer le respect de ces obligations.</p>

      <h2>10. Responsabilité</h2>
      <p>{brand.name} est un outil d'aide au lancement : nous ne garantissons aucun nombre de clients, de ventes ou de revenus, ni que les résultats d'un autre logiciel se reproduiront pour le vôtre, ni l'exactitude ou l'exhaustivité des informations issues de sources publiques ou de l'intelligence artificielle. Notre responsabilité est limitée aux dommages directs et prouvés, dans la limite des sommes versées au titre des douze derniers mois. Nous ne sommes pas responsables des contenus que vous envoyez ni de l'usage que vous faites des informations fournies.</p>

      <h2>11. Propriété intellectuelle</h2>
      <p>Le logiciel, la marque et les contenus de {brand.name} restent notre propriété. Vous bénéficiez d'un droit d'utilisation personnel et non transférable pendant la durée de l'abonnement. Les messages et documents générés pour vous vous appartiennent, ainsi que le code, les textes et les données de l'application construite pour vous : vous pouvez la modifier, l'héberger ailleurs ou la vendre.</p>

      <h2>12. Confidentialité</h2>
      <p>Chaque partie garde confidentielles les informations non publiques de l'autre partie dont elle a connaissance, pendant le contrat et deux ans après.</p>

      <h2>13. Modification des conditions</h2>
      <p>Nous pouvons modifier ces conditions ; toute modification importante vous est notifiée au moins 30 jours à l'avance. Si vous la refusez, vous pouvez résilier avant son entrée en vigueur.</p>

      <h2>14. Droit applicable et litiges</h2>
      <p>Les présentes conditions sont soumises au droit français. En cas de litige, les parties recherchent d'abord une solution amiable en nous écrivant à {contact()}. Entre professionnels, à défaut d'accord, compétence exclusive est attribuée aux tribunaux du ressort du domicile de l'éditeur. Si vous êtes un consommateur, vous pouvez saisir la juridiction de votre choix prévue par la loi{L.mediateur ? <>, et recourir gratuitement au médiateur de la consommation : {L.mediateur}</> : null}.</p>

      <h2>15. Contact</h2>
      <p>{contact()}</p>
    </Shell>
  );
}
