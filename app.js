"use strict";
const FIELDS=[
 // id,label,default,group
 ["litterSupCm","Espessura folhada superficial L (cm)",2,"fuel"],["litterInfCm","Espessura folhada inferior F (cm)",3,"fuel"],
 ["woodFineCover","Coberto lenhoso <6 mm (%)",5,"fuel"],["woodCoarseCover","Coberto lenhoso >6 mm (%)",5,"fuel"],
 ["shrubCover","Coberto arbustivo (%)",40,"fuel"],["shrubHeight","Altura arbustos (m)",0.8,"fuel"],
 ["herbCover","Coberto herbáceo/fetos (%)",20,"fuel"],["herbHeight","Altura ervas/fetos (m)",0.4,"fuel"],
 ["yearsSinceFire","Anos desde último fogo controlado",5,"fuel"],
 ["treeHeight","Altura média árvores (m)",15,"fuel"],["crownBase","Base da copa viva (m)",7,"fuel"],
 ["dap","DAP médio (cm)",18,"fuel"],["density","Densidade (nº/ha)",800,"fuel"],
 ["maxLowerReduction","Redução máx. folhada inferior (%)",50,"presc"],["drying","Rapidez secagem manta (0 lenta, 1 rápida)",0,"presc"],
 ["maxScorchPct","Dessecação copa máx. admissível (%)",33,"presc"],
 ["scenT1","Cenário T1 (°C)",10,"presc"],["scenW1","Cenário vento1 (km/h)",4,"presc"],
 ["scenT2","Cenário T2 (°C)",15,"presc"],["scenW2","Cenário vento2 (km/h)",6,"presc"],
 ["season","Época humidade (1 Mai-Jul,2 Fev-Abr/Ago-Out,3 Nov-Jan)",3,"fire"],
 ["temp","Temperatura do ar (°C)",12,"fire"],["rh","Humidade relativa (%)",55,"fire"],
 ["daysNoRain","Dias sem chuva (>1,5 mm, máx. 7 na fórmula)",5,"fire"],
 ["insolationCorr","Correção insolação (pontos %, tabela folha 4)",0,"fire"],["dmc","DMC",12,"fire"],["ffmc","FFMC (opcional, folha 2b)",82,"fire"],
 ["windSurface","Vento à superfície no pinhal (km/h)",4,"fire"],["wind10","Vento a 10 m (km/h, folha 10)",12,"fire"],
 ["slope","Declive (%)",10,"fire"],["fuelType","Tipo combustível dominante (0 folhada,1 sub-bosque)",1,"fire"],
 ["ignitionLine","Comprimento linha ignição (m)",100,"plan"],["parcelLength","Comprimento parcela (m)",200,"plan"],
 ["burnHours","Tempo disponível queimar (h)",4,"plan"],["subunitLength","Comprimento sub-unidade (m)",50,"plan"],
 ["treeSeason","Época árvores (0 Out-Mar,1 Abr-Jun)",0,"plan"]
];
const pow=(a,b)=>a<=0?0:Math.pow(a,b), exp=Math.exp;
function calc(v){
 const g=id=>+v[id]||0;
 const loadSup=2.163*pow(g('litterSupCm'),0.926), loadInf=4.791*pow(g('litterInfCm'),0.922);
 const loadWoodFine=0.278*g('woodFineCover'), loadWoodCoarse=0.937*g('woodCoarseCover');
 const loadShrub=0.555*pow(g('shrubCover')*g('shrubHeight'),0.743), loadHerb=0.14*g('herbCover')*g('herbHeight');
 const underHeight=(g('shrubCover')+g('herbCover'))? (g('shrubHeight')*g('shrubCover')+g('herbCover')*g('herbHeight'))/(g('shrubCover')+g('herbCover')):0;
 const litterCoverNoOverlap=100-(g('shrubCover')+g('herbCover')), underCover=g('shrubCover')+g('herbCover');
 const fuelComplexHeight=g('litterSupCm')/100*litterCoverNoOverlap/100+underHeight*underCover/100;
 const loadLitter=loadSup+loadInf, loadLitterWood=loadLitter+loadWoodFine+loadWoodCoarse;
 const loadUnder=loadShrub+loadHerb, loadSurface=loadUnder+loadLitterWood-loadInf, loadTotal=loadSurface+loadInf;
 const basalFactor=(Math.PI*Math.pow(g('dap')/100,2)/4*g('density'));
 const tempSup=1.108*pow(basalFactor,0.473)*(1-exp(-0.871*g('yearsSinceFire')));
 const tempInf=2.025*pow(basalFactor,0.677)*(1-exp(-0.276*g('yearsSinceFire')))-tempSup;
 const tempShrub=14.242*(1-exp(-0.211*g('yearsSinceFire')));
 // Prescrição folha 3
 const lowerMoistureForMax=(55437.398-g('maxLowerReduction')*574.771)/(g('maxLowerReduction')+209.613);
 const dmcLimit=lowerMoistureForMax>10? (-Math.log((lowerMoistureForMax-10)/275))/(g('drying')?0.16371:0.04106):NaN;
 const scorchHeightAllowed=g('maxScorchPct')/100*(g('treeHeight')-g('crownBase'))+g('crownBase');
 const flameMaxApprox=scorchHeightAllowed/4.314;
 const flameMaxScen=[1,2].map(i=>(scorchHeightAllowed-0.171*g('scenT'+i)+0.231*g('scenW'+i))/3.77);
 // Humidade folha 4
 const days=Math.min(g('daysNoRain'),7);
 const moistureBasic=(1.53+1.235*g('season'))*pow(g('rh'),0.503)*exp(-0.009*g('temp'))*exp(-0.08*days);
 const moistureFine=moistureBasic+g('insolationCorr');
 const moistureLower=(g('drying')?275*exp(-0.16371*g('dmc')):275*exp(-0.04106*g('dmc')));
 // Fogo folha 5 (fórmulas tal como no Excel)
 const prob=(contra,a,b)=>100/(1+exp(-12.249+0.27*moistureFine+(contra?2.862:0)+4.206*a+2.869*b-0.245*g('temp')));
 const probs={contra:[prob(1,1,0),prob(1,0,1),prob(1,0,0)],favor:[prob(0,1,0),prob(0,0,1),prob(0,0,0)]};
 const breaksContra=100-(100/(1+exp(-13.046+0.495*moistureFine+1.989-0.136*g('daysNoRain'))));
 const breaksFavor=100-(100/(1+exp(-13.046+0.495*moistureFine-0.136*g('daysNoRain'))));
 const slopeDeg=Math.atan(g('slope')/100)*180/Math.PI;
 const rosContra=60*0.213*exp(-0.04*moistureFine)*pow(underCover+1,0.264);
 const rosFavor=g('fuelType')===0
   ?60*0.773*pow(g('windSurface'),0.707)*exp(-0.039*moistureFine+0.062*slopeDeg)*pow(g('litterSupCm'),0.188)
   :60*0.773*pow(g('windSurface'),0.707)*exp(-0.039*moistureFine+0.062*slopeDeg)*pow(g('litterSupCm')+underHeight*100,0.188);
 const flameContra=1.223*pow(rosContra/60,0.87)*pow(loadSurface,0.361)*exp(-0.018*moistureFine);
 const flameFavor=0.451*pow(rosFavor/60,0.305)*pow(loadSurface,0.79)*exp(-0.04*moistureFine);
 const intContra=117.7*pow(flameContra,1.381), intFavor=185.2*pow(flameFavor,1.842);
 // Vento folha 10 (Albini)
 const domHeight=(g('treeHeight')+0.368)/0.8992, basalArea=Math.PI*Math.pow(g('dap')/200,2)*g('density');
 const spacing=g('treeHeight')>0&&g('density')>0?10000/(domHeight*Math.sqrt(g('density'))):NaN;
 const crownCover=spacing>0&&basalArea>0?120.1*pow(basalArea,0.1057)*pow(spacing,-0.2979):NaN;
 const fFrac=isFinite(crownCover)?(domHeight-g('crownBase'))/domHeight*(crownCover/100/3):NaN;
 const windTop=g('wind10')*Math.log(domHeight/0.4)/Math.log(10/0.4);
 const windRatio=fFrac>0?0.555/Math.sqrt(fFrac*3.28*domHeight):NaN;
 const windSurfaceEst=windRatio*windTop;
 // Árvores folha 7
 const scorchRaw=fl=> (fl<=0||60-g('temp')<=0)?0:230.5*fl*Math.sin(Math.atan2(g('windSurface')/3.6,2.24*Math.sqrt(fl)))/(60-g('temp'));
 const treeImpact=fl=>{const raw=scorchRaw(fl);const h=raw<g('crownBase')?0:Math.min(raw,g('treeHeight'));
   const rel=g('treeHeight')>0?h/g('treeHeight'):0;
   const ratio=(rel===0||g('treeHeight')<=g('crownBase'))?0:(h-g('crownBase'))/(g('treeHeight')-g('crownBase'));
   const mort=rel>=1?100:100/(1+exp(7.9768-13.478*rel+0.3274*g('dap')-2.5494*g('treeSeason')));
   return {raw,height:h,relative:rel,ratio,mortality:mort};};
 const treesContra=treeImpact(flameContra), treesFavor=treeImpact(flameFavor);
 // Dinâmica folha 8
 const redSup=100*exp(-2.619e-6*Math.pow(moistureFine,2.957));
 const redInf=Math.max(0,Math.min(100,86.798-0.342*moistureLower));
 const redHumus=moistureLower>0?(1337.07/moistureLower-17.57<=0?0:1337.07/moistureLower):0;
 const redShrub=100-0.02*Math.pow(moistureFine,2.053), redHerb=90;
 const litterDeposition=(g('treeHeight')<=0||treesContra.raw<=0)?0:
   0.000217*Math.pow(g('dap'),1.243)*exp(2.349*((treesContra.raw/g('treeHeight'))-1)/(treesContra.raw/g('treeHeight')))*g('density');
 // Ignição folha 6
 const productivity=g('ignitionLine')*rosContra/10000;
 const subunits=rosContra*g('burnHours')>0?g('parcelLength')/(rosContra*g('burnHours')):NaN;
 const subunitHours=rosContra>0?g('subunitLength')/rosContra:NaN;
 // FWI folha 10 / prescrição 2b + genérica folha 2
 const fwiClass=classifyFWI(g('temp'),g('ffmc'),g('dmc'));
 const generic=genericPrescription({temp:g('temp'),rh:g('rh'),wind:g('windSurface'),moistureFine,moistureLower,days:g('daysNoRain')});
 return {loadSup,loadInf,loadWoodFine,loadWoodCoarse,loadShrub,loadHerb,underHeight,litterCoverNoOverlap,underCover,
  fuelComplexHeight,loadLitter,loadLitterWood,loadUnder,loadSurface,loadTotal,tempSup,tempInf,tempShrub,
  lowerMoistureForMax,dmcLimit,scorchHeightAllowed,flameMaxApprox,flameMaxScen,moistureBasic,moistureFine,moistureLower,
  probs,breaksContra,breaksFavor,slopeDeg,rosContra,rosFavor,flameContra,flameFavor,intContra,intFavor,
  domHeight,basalArea,spacing,crownCover,windTop,windSurfaceEst,treesContra,treesFavor,
  redSup,redInf,redHumus,redShrub,redHerb,litterDeposition,productivity,subunits,subunitHours,fwiClass,generic};
}
function classifyFWI(t,ffmc,dmc){
 if(![t,ffmc,dmc].every(isFinite)) return "sem dados";
 const high=(t>20||ffmc>89||dmc>29), low=(ffmc<67||dmc<2);
 if(high&&low) return "Indicadores em sentidos opostos";
 if(high) return "Fora de prescrição (+)";
 if(low) return "Fora de prescrição (–)";
 if(t<20&&ffmc>=75&&ffmc<87&&dmc>=10&&dmc<20) return "Ótimo";
 if((ffmc>=87||dmc>=20||t>=20)&&(ffmc<75||dmc<10)) return "Indicadores em sentidos opostos";
 if(ffmc>=87||dmc>=20||t>=20) return "Sub-ótimo (+)";
 return "Sub-ótimo (–)";
}
function genericPrescription(m){
 // Folha 2: ótimo T<13, vento 3-6, humidade fino 15-21, folhada inf >150, dias 4-12
 const checks=[
  ["temperatura <20 °C (ótimo <13)",m.temp<20,m.temp<13],
  ["vento superficial 1–12 km/h (ótimo 3–6)",m.wind>=1&&m.wind<=12,m.wind>=3&&m.wind<=6],
  ["humidade combustível fino ≥12% (ótimo 15–21)",m.moistureFine>=12,m.moistureFine>=15&&m.moistureFine<=21],
  ["humidade folhada inferior ≥100% (ótimo >150)",m.moistureLower>=100,m.moistureLower>150],
  ["dias sem chuva ≥2 (ótimo 4–12)",m.days>=2,m.days>=4&&m.days<=12]];
 const fora=checks.filter(c=>!c[1]).map(c=>c[0]), otimo=checks.every(c=>c[2]);
 return {classe:fora.length?"Fora de prescrição":(otimo?"Ótimo":"Sub-ótimo"),fora,checks};
}
if(typeof module!=="undefined") module.exports={calc,classifyFWI,genericPrescription,FIELDS};

if(typeof document!=="undefined"){
 const $=id=>document.getElementById(id), fmt=(x,d=1)=>isFinite(x)?(+x).toFixed(d).replace('.',','):"—";
 for(const [id,label,def,grp] of FIELDS){
   const el=document.createElement('label');el.innerHTML=`${label}<input id="${id}" type="number" step="any" value="${def}">`;
   $(grp+"Fields").appendChild(el);
 }
 const values=()=>Object.fromEntries(FIELDS.map(([id])=>[id,parseFloat($(id).value)]));
 let point={lat:40.2,lon:-8.4}, meteoNote="Sem dados externos carregados.";
 function report(v,r){
  const dentro=r.generic.classe!=="Fora de prescrição"&&!r.fwiClass.startsWith("Fora");
  return `# PiroPinus Online — relatório de prescrição\n\nPonto: ${point.lat.toFixed(4)}, ${point.lon.toFixed(4)}\nMeteorologia: ${meteoNote}\n\n## Veredicto\n${dentro?"Dentro da prescrição genérica":"Fora da prescrição genérica"} (${r.generic.classe}); classe FWI (folha 2b): ${r.fwiClass}.\n${r.generic.fora.length?"Critérios fora: "+r.generic.fora.join("; ")+".":"Todos os critérios genéricos mínimos cumpridos."}\n\n## Valores principais\n- Carga superficial ${fmt(r.loadSurface)} t/ha; total ${fmt(r.loadTotal)} t/ha (folhada ${fmt(r.loadLitter)}, arbustos ${fmt(r.loadShrub)}, ervas/fetos ${fmt(r.loadHerb)})\n- Humidade combustível fino ${fmt(r.moistureFine)}%; folhada inferior ${fmt(r.moistureLower,0)}% (mínimo janela ${fmt(r.lowerMoistureForMax,0)}%, DMC ≤ ${fmt(r.dmcLimit)})\n- Prob. propagação contra/a favor (folhada) ${fmt(r.probs.contra[0])}% / ${fmt(r.probs.favor[0])}%\n- Velocidade contra ${fmt(r.rosContra)} m/h; a favor ${fmt(r.rosFavor)} m/h\n- Chama contra ${fmt(r.flameContra,2)} m (${fmt(r.intContra,0)} kW/m); a favor ${fmt(r.flameFavor,2)} m (${fmt(r.intFavor,0)} kW/m); chama máx. admissível aprox. ${fmt(r.flameMaxApprox,2)} m\n- Dessecação copa contra ${fmt(r.treesContra.height)} m (razão ${fmt(r.treesContra.ratio,2)}), mortalidade ${fmt(r.treesContra.mortality)}%; a favor ${fmt(r.treesFavor.height)} m, mortalidade ${fmt(r.treesFavor.mortality)}%\n- Redução folhada superficial ${fmt(r.redSup)}%, inferior ${fmt(r.redInf)}%, arbustos ${fmt(r.redShrub)}%\n- Ignição: rendimento ${fmt(r.productivity,2)} ha/h; sub-unidades ${fmt(r.subunits)}; tempo sub-unidade ${fmt(r.subunitHours,2)} h\n\n## Recomendações\n${v.windSurface<2&&v.slope<5?"- Vento <2 km/h e declive <5%: considerar apenas fogo contra.\n":""}${r.moistureFine<12?"- Humidade do fino <12%: risco de propagação/consumo excessivos — adiar ou reforçar contenção.\n":""}${r.moistureLower<r.lowerMoistureForMax?"- Folhada inferior abaixo do mínimo da janela: consumo acima do admitido.\n":""}${r.flameFavor>r.flameMaxApprox?"- Chama a favor acima do máximo admissível: usar linhas contra/flancos e espaçamento menor.\n":""}- Confirmar no terreno, autorização e prescrição oficial antes de queimar.\n\nBase: PiroPinus 2.5.1, Fernandes, Loureiro & Botelho. Implementação não oficial.`;
 }
 function render(){
  const v=values(),r=calc(v);
  const rows=[["Carga superficial / total (t/ha)",fmt(r.loadSurface)+" / "+fmt(r.loadTotal)],
   ["Humidade fino / folhada inferior (%)",fmt(r.moistureFine)+" / "+fmt(r.moistureLower,0)],
   ["Prescrição genérica / FWI",r.generic.classe+" / "+r.fwiClass],
   ["Prob. propagação contra–a favor, folhada (%)",fmt(r.probs.contra[0])+" – "+fmt(r.probs.favor[0])],
   ["Velocidade contra / a favor (m/h)",fmt(r.rosContra)+" / "+fmt(r.rosFavor)],
   ["Chama contra / a favor (m)",fmt(r.flameContra,2)+" / "+fmt(r.flameFavor,2)],
   ["Intensidade contra / a favor (kW/m)",fmt(r.intContra,0)+" / "+fmt(r.intFavor,0)],
   ["Dessecação copa contra / a favor (m)",fmt(r.treesContra.height)+" / "+fmt(r.treesFavor.height)],
   ["Mortalidade contra / a favor (%)",fmt(r.treesContra.mortality)+" / "+fmt(r.treesFavor.mortality)],
   ["Redução folhada sup./inf./arbustos (%)",[r.redSup,r.redInf,r.redShrub].map(x=>fmt(x)).join(" / ")],
   ["Vento superfície estimado folha 10 (km/h)",fmt(r.windSurfaceEst)]];
  $("results").innerHTML="<table>"+rows.map(x=>`<tr><th>${x[0]}</th><td>${x[1]}</td></tr>`).join("")+"</table>";
  $("report").value=report(v,r); window._last={v,r};
  document.dispatchEvent(new CustomEvent("piro:render",{detail:{v,r,point}}));
 }
 document.addEventListener("input",render); render();
 const download=(name,text,type="text/plain")=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();};
 $("copy").onclick=()=>navigator.clipboard.writeText($("report").value);
 $("dlMd").onclick=()=>download("piropinus-relatorio.md",$("report").value);
 $("dlJson").onclick=()=>download("piropinus.json",JSON.stringify({point,inputs:window._last.v,results:window._last.r},null,2),"application/json");
 $("dlCsv").onclick=()=>download("piropinus.csv","campo,valor\n"+Object.entries({...window._last.v}).map(x=>x.join(",")).join("\n"),"text/csv");
 // Mapa
 const map=L.map("map").setView([39.6,-8.0],7);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap"}).addTo(map);
 let marker=L.marker([point.lat,point.lon]).addTo(map);
 window.PiroMap=map; window.PiroValues=values; window.PiroCalc=calc;
 window.PiroSetPoint=(lat,lon,zoom)=>{point={lat,lon};$("lat").value=lat.toFixed(4);$("lon").value=lon.toFixed(4);marker.setLatLng([lat,lon]);if(zoom)map.setView([lat,lon],zoom);render();};
 window.PiroPoint=()=>point;
 map.on("click",e=>{point=e.latlng;$("lat").value=point.lat.toFixed(4);$("lon").value=point.lng.toFixed(4);marker.setLatLng(point);render();});
 const dist=(a,b,c,d)=>{const R=6371,x=(c-a)*Math.PI/180,y=(d-b)*Math.PI/180;const h=Math.sin(x/2)**2+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(h));};
 let stations=[],obs={};
 async function loadIpma(){
  const [s,o]=await Promise.all([
   fetch("https://api.ipma.pt/open-data/observation/meteorology/stations/stations.json").then(r=>r.json()),
   fetch("https://api.ipma.pt/open-data/observation/meteorology/stations/observations.json").then(r=>r.json())]);
  stations=s; const times=Object.keys(o).sort(); obs=o[times[times.length-1]]||{};
  for(const st of stations){
   const d=obs[st.properties.idEstacao]; if(!d) continue;
   const m=genericPrescription({temp:d.temperatura,rh:d.humidade,wind:(d.intensidadeVentoKM||0)*0.4,moistureFine:18,moistureLower:180,days:5});
   const color=m.classe==="Ótimo"?"green":m.classe==="Sub-ótimo"?"orange":"red";
   L.circleMarker([st.geometry.coordinates[1],st.geometry.coordinates[0]],{radius:5,color})
    .bindPopup(`${st.properties.localEstacao}<br>${fmt(d.temperatura)} °C, HR ${fmt(d.humidade,0)}%, vento ${fmt(d.intensidadeVentoKM)} km/h, precip. ${fmt(d.precAcumulada)} mm<br>${m.classe} (indicativo, sem combustível local)`)
    .addTo(map);
  }
  return times[times.length-1];
 }
 loadIpma().then(t=>$("meteoStatus").textContent="Estações IPMA carregadas (observação "+t+").").catch(e=>$("meteoStatus").textContent="IPMA indisponível: "+e.message);
 $("btnIpma").onclick=async()=>{
  try{ if(!stations.length) await loadIpma();
   point={lat:+$("lat").value,lon:+$("lon").value};
   let best=null,bd=1e9;
   for(const st of stations){const [lo,la]=st.geometry.coordinates;const d=dist(point.lat,point.lon,la,lo);if(d<bd&&obs[st.properties.idEstacao]){bd=d;best=st;}}
   const d=obs[best.properties.idEstacao];
   if(d.temperatura>-50)$("temp").value=d.temperatura;
   if(d.humidade>-50)$("rh").value=d.humidade;
   if(d.intensidadeVentoKM>-50){$("wind10").value=d.intensidadeVentoKM;}
   meteoNote=`IPMA ${best.properties.localEstacao} a ${bd.toFixed(1)} km: ${fmt(d.temperatura)} °C, HR ${fmt(d.humidade,0)}%, vento 10 m ${fmt(d.intensidadeVentoKM)} km/h, precip. acumulada ${fmt(d.precAcumulada)} mm. Dias sem chuva: confirmar (observação horária não chega).`;
   // vento superfície estimado pela folha 10
   const r=calc(values()); if(isFinite(r.windSurfaceEst)) $("windSurface").value=r.windSurfaceEst.toFixed(1);
   $("meteoStatus").textContent=meteoNote; render();
  }catch(e){$("meteoStatus").textContent="Erro IPMA: "+e.message;}
 };
 $("btnEcmwf").onclick=async()=>{
  try{point={lat:+$("lat").value,lon:+$("lon").value};
   const u=`https://api.open-meteo.com/v1/forecast?latitude=${point.lat}&longitude=${point.lon}&models=ecmwf_ifs025&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&forecast_days=7&timezone=Europe%2FLisbon`;
   const j=await fetch(u).then(r=>r.json()); const h=j.hourly; window._hourly=h; window._daily=j.daily;
   document.dispatchEvent(new CustomEvent("piro:ecmwf",{detail:{hourly:h,daily:j.daily}}));
   const now=new Date(); let i=h.time.findIndex(t=>new Date(t)>=now); if(i<0)i=0;
   $("temp").value=h.temperature_2m[i];$("rh").value=h.relative_humidity_2m[i];$("wind10").value=h.wind_speed_10m[i];
   // dias sem chuva estimados da previsão passada não disponível: usar precip. diária futura como aviso
   meteoNote=`ECMWF IFS 0.25° via Open-Meteo ${h.time[i]}: ${fmt(h.temperature_2m[i])} °C, HR ${fmt(h.relative_humidity_2m[i],0)}%, vento 10 m ${fmt(h.wind_speed_10m[i])} km/h, precip. ${fmt(h.precipitation[i])} mm/h.`;
   const r=calc(values()); if(isFinite(r.windSurfaceEst)) $("windSurface").value=r.windSurfaceEst.toFixed(1);
   $("forecast").innerHTML="<table><tr><th>Dia</th><th>Tmin–Tmax</th><th>Precip.</th><th>Vento máx.</th></tr>"+
    j.daily.time.map((t,k)=>`<tr><td>${t}</td><td>${fmt(j.daily.temperature_2m_min[k])}–${fmt(j.daily.temperature_2m_max[k])} °C</td><td>${fmt(j.daily.precipitation_sum[k])} mm</td><td>${fmt(j.daily.wind_speed_10m_max[k])} km/h</td></tr>`).join("")+"</table>";
   $("meteoStatus").textContent=meteoNote; render();
  }catch(e){$("meteoStatus").textContent="Erro ECMWF/Open-Meteo: "+e.message;}
 };
}
