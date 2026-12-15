import mascotte from "../assets/mascotte-blanche.png";
import brand from "../../brand.json";

/** Logo de la marque : la mascotte. inverse = sur fond foncé (mascotte blanche seule), sinon dans sa tuile bleue. */
export default function Logo({ className = "", inverse = false, height = 32 }) {
  if (inverse) return <img src={mascotte} alt={brand.name} style={{ height, width: "auto", maxWidth: "none" }} className={`self-start shrink-0 select-none ${className}`} draggable={false} />;
  return (
    <span role="img" aria-label={brand.name} style={{ height, width: height, borderRadius: height * 0.28 }} className={`inline-grid shrink-0 place-items-center bg-[#1765E8] ${className}`}>
      <img src={mascotte} alt="" style={{ height: height * 0.66, width: "auto" }} className="select-none" draggable={false} />
    </span>
  );
}
