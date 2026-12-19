// Vérifie des noms « dép:commune » dans data/raw avant de les écrire dans appellations.txt ; propose des noms proches s'il en manque.
// Lancer : node scripts/communes.js "89:Chablis;83:Castellet"
const fs=require("fs");const n=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z]/g,"");
const files={};for(const f of fs.readdirSync("data/raw")){const m=f.match(/^communes-(\w+?)-/);if(m)files[m[1]]=f;}
const want=process.argv[2].split(";");const idx={};let miss=0;
for(const w of want){const [d,nom]=w.split(":");if(!idx[d])idx[d]=JSON.parse(fs.readFileSync("data/raw/"+files[d])).features.map(f=>f.properties.nom);
 if(!idx[d].find(x=>n(x)===n(nom))){miss++;console.log("MANQUE",w,"→",idx[d].filter(x=>n(x).includes(n(nom).slice(0,5))).slice(0,4).join(" / "));}}
console.log("vérifié",want.length,"manquants",miss);
