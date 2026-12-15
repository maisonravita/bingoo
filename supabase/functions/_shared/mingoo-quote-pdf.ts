// A4, standard PDF fonts with explicit WinAnsi encoding. Refuse lossy output.
export type Sheet={number:string;date:string;seller:string[];buyer:string[];label:string;unit:string;qty:number;price:number;rate:number;monthly:boolean;until?:string};
function hex(text:string){
  const special="€_‚ƒ„…†‡ˆ‰Š‹Œ_Ž__‘’“”•–—˜™š›œ_žŸ";
  return Array.from(text.replace(/[\u202f\u00a0]/g," ")).map(c=>{
    const n=c.charCodeAt(0);
    if(n>=32&&n<=126||n>=160&&n<=255) return n.toString(16);
    const i=special.indexOf(c);
    if(i<0) throw Error("encoding");
    return (128+i).toString(16);
  }).join("");
}
export function quotePDF(d:Sheet){
  const ink="0.08 0.13 0.21",gray="0.29 0.35 0.43",accent="0.02 0.38 0.36";
  let stream="";
  function rect(x:number,y:number,w:number,h:number,color:string){stream+=color+" rg "+x+" "+y+" "+w+" "+h+" re f\n";}
  function line(x:number,y:number,str:string,size=10,bold=false,color=ink){
    stream+="BT /"+(bold?"B":"R")+" "+size+" Tf "+color+" rg "+x+" "+y+" Td <"+hex(str)+"> Tj ET\n";
  }
  function block(x:number,y:number,rows:string[],max:number,count:number){
    let n=0;
    for(const row of rows.filter(Boolean)){
      let rem=row.replace(/\s+/gu," ").trim();
      while(rem){
        if(++n>count) throw Error("overflow");
        const split=rem.lastIndexOf(" ",max);
        const length=rem.length>max&&split>max/2?split:max;
        line(x,y,rem.slice(0,length),10,n===1);
        rem=rem.slice(length).trim();y-=15;
      }
    }
  }
  const eur=(c:number)=>(c/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
  const price=Math.round(d.price*100),ht=price*d.qty;
  const tax=Number((BigInt(ht)*BigInt(Math.round(d.rate*100))+BigInt(5000))/BigInt(10000));
  rect(0,833,595,9,accent);
  line(42,765,"Devis",34,true);
  line(357,777,d.number,12,true,accent);line(357,755,"Établi le "+d.date,10,false,gray);
  rect(42,728,511,1,gray);
  line(42,695,"ÉMETTEUR",10,true,accent);line(308,695,"DESTINATAIRE",10,true,accent);
  block(42,669,d.seller,30,9);block(308,669,d.buyer,30,9);
  rect(42,484,511,32,ink);
  line(54,496,"PRESTATION",9,true,"1 1 1");line(280,496,"QTÉ",9,true,"1 1 1");
  line(325,496,"PRIX UNIT. HT",9,true,"1 1 1");line(445,496,"TOTAL HT",9,true,"1 1 1");
  block(54,460,[d.label,d.unit],28,7);
  line(280,460,String(d.qty));line(325,460,eur(price),9);line(445,460,eur(ht),9,true);
  rect(42,347,511,1,gray);
  line(285,314,"Total HT");line(415,314,eur(ht),11,true);
  line(285,288,"TVA ("+d.rate+" %)");line(415,288,eur(tax),11,true);
  rect(270,228,283,42,accent);
  line(285,244,d.monthly?"TTC par mois":"Total TTC",11,true,"1 1 1");line(415,244,eur(ht+tax),11,true,"1 1 1");
  line(42,174,"Conditions",12,true);
  line(42,151,d.until?"Validité jusqu’au "+d.until:"Durée de validité à convenir.");
  line(42,132,"Délais et modalités de paiement à convenir avant acceptation.");
  line(42,60,"Proposition commerciale",10,true,accent);line(510,60,"1 / 1",9,false,gray);
  const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 4 0 R /B 5 0 R >> >> /Contents 6 0 R >>",
    ...["Helvetica","Helvetica-Bold"].map(f=>"<< /Type /Font /Subtype /Type1 /BaseFont /"+f+" /Encoding /WinAnsiEncoding >>"),
    "<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream"];
  let pdf="%PDF-1.4\n",index="xref\n0 7\n0000000000 65535 f \n";
  objects.forEach((v,i)=>{index+=String(pdf.length).padStart(10,"0")+" 00000 n \n";pdf+=(i+1)+" 0 obj\n"+v+"\nendobj\n";});
  return new TextEncoder().encode(pdf+index+"trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n"+pdf.length+"\n%%EOF\n");
}
