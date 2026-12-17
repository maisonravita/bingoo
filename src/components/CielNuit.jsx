import "./CielNuit.css";

// Décor partagé entre l’accueil et le parcours, sans action ni chargement réseau supplémentaire.
export default function CielNuit() {
  return <div className="bingoo-night-sky" aria-hidden="true">
    <div className="bingoo-night-clouds"/>
    <div className="bingoo-night-stars"/>
    <i className="bingoo-meteor bingoo-meteor-one"/>
    <i className="bingoo-meteor bingoo-meteor-two"/>
    <i className="bingoo-meteor bingoo-meteor-three"/>
  </div>;
}
