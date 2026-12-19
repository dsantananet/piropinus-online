"use strict";
/* PiroPinus — camada visual: veredicto, escalas verde→vermelho, gráficos,
   mapa nacional automático (grelha ECMWF), lugar específico, estimativas.
   Clicar/selecionar um lugar calcula e mostra logo o resultado desse lugar. */
const $v=id=>document.getElementById(id);
const fmtV=(x,d=1)=>isFinite(x)?(+x).toFixed(d).replace('.',','):"—";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* cor verde(120)→amarelo(60)→vermelho(0); score 100=ótimo, 0=fora */
const scoreColor=s=>`hsl(${clamp(s,0,100)*1.2},75%,42%)`;
function prescriptionScore(v,r){
  // Componentes 0..1 (1=ótimo) segundo prescrição genérica folha 2 / FWI 2b
  const band=(x,lo,hi,hardLo,hardHi)=> x>=lo&&x<=hi?1 : x<hardLo||x>hardHi?0 :
    x<lo? (x-hardLo)/(lo-hardLo) : (hardHi-x)/(hardHi-hi);
  const parts=[
    band(v.temp,-5,13,-10,20),                       // T ótimo <13, máx 20
    band(v.windSurface,3,6,0.5,12),                  // vento ótimo 3-6, 1-12
    band(r.moistureFine,15,21,10,30),                // fino ótimo 15-21, mín 12
    clamp((r.moistureLower-60)/(180-60),0,1),        // folhada inf ótimo >150
    band(v.daysNoRain,4,12,1,28),
    clamp(1-(r.flameFavor/Math.max(r.flameMaxApprox,0.01)-0.5),0,1),
    clamp(1-r.treesFavor.mortality/60,0,1),
    clamp(r.probs.contra[0]/100,0,1)];
  let s=parts.reduce((a,b)=>a+b,0)/parts.length*100;
  if(r.generic.classe==="Fora de prescrição") s=Math.min(s,35);
  if(r.fwiClass.startsWith("Fora")) s=Math.min(s,30);
  return Math.round(s);
}
const verdictOf=s=> s>=75?["ÓTIMO PARA QUEIMAR","#1b7a2e"]:s>=55?["SUB-ÓTIMO — cautela","#b58900"]:
  s>=35?["MARGINAL — risco elevado","#d35400"]:["FORA DE PRESCRIÇÃO","#b00020"];
function gauge(label,val,unit,min,max,optLo,optHi,dec=1){
  const p=clamp((val-min)/(max-min)*100,0,100);
  const o1=clamp((optLo-min)/(max-min)*100,0,100),o2=clamp((optHi-min)/(max-min)*100,0,100);
  return `<div class="gauge"><div class="glabel"><span>${label}</span><b>${fmtV(val,dec)} ${unit}</b></div>
   <div class="gtrack"><div class="gopt" style="left:${o1}%;width:${o2-o1}%"></div>
   <div class="gmark" style="left:${p}%"></div></div>
   <div class="gscale"><span>${fmtV(min,0)}</span><span>ótimo ${fmtV(optLo,0)}–${fmtV(optHi,0)}</span><span>${fmtV(max,0)}</span></div></div>`;
}
function barChart(title,items){ // items [label,value,color]
  const mx=Math.max(...items.map(i=>i[1]),1);
  return `<h3>${title}</h3>`+items.map(([l,val,c])=>
   `<div class="brow"><span>${l}</span><div class="btrack"><div class="bfill" style="width:${val/mx*100}%;background:${c}"></div></div><b>${fmtV(val)}</b></div>`).join("");
}
function lineChart(h){
  if(!h||!h.time) return "<p>Sem série ECMWF — clique num lugar do mapa para carregar.</p>";
  const n=Math.min(48,h.time.length), W=640,H=180,P=28;
  const series=[["temperature_2m","#d35400","T °C"],["relative_humidity_2m","#2471a3","HR %"],["wind_speed_10m","#1b7a2e","Vento km/h"]];
  let paths="",legend="";
  for(const [k,c,label] of series){
    const vals=h[k].slice(0,n), mn=Math.min(...vals), mx=Math.max(...vals), rg=(mx-mn)||1;
    const pts=vals.map((val,i)=>`${P+i*(W-2*P)/(n-1)},${H-P-(val-mn)/rg*(H-2*P)}`).join(" ");
    paths+=`<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2"/>`;
    legend+=`<span style="color:${c}">■ ${label} (${fmtV(mn,0)}–${fmtV(mx,0)})</span> `;
  }
  // janela de prescrição: horas com T<20 e vento10<30 aprox.
  let win="";for(let i=0;i<n;i++){const ok=h.temperature_2m[i]<20&&h.wind_speed_10m[i]<30;
    if(ok)win+=`<rect x="${P+i*(W-2*P)/(n-1)}" y="${P/2}" width="${(W-2*P)/(n-1)}" height="${H-P}" fill="#1b7a2e" opacity="0.08"/>`;}
  return `<h3>ECMWF próximas 48 h (fundo verde = janela indicativa T&lt;20 °C)</h3>
   <svg viewBox="0 0 ${W} ${H}" class="chart">${win}${paths}</svg><p>${legend}</p>
   <p class="small">${h.time[0]} → ${h.time[n-1]}</p>`;
}
let lastHourly=null;
function renderVisual(v,r){
  const s=prescriptionScore(v,r),[txt,col]=verdictOf(s);
  const b=$v("verdict"); if(!b)return;
  b.style.background=col;
  b.innerHTML=`<div class="vbig">${txt}</div><div class="vscore">Índice de prescrição ${s}/100 · ${r.generic.classe} · FWI: ${r.fwiClass}</div>
   <div class="vbar"><div style="width:${s}%"></div></div>`;
  $v("gauges").innerHTML=
    gauge("Humidade combustível fino",r.moistureFine,"%",5,35,15,21)+
    gauge("Humidade folhada inferior",r.moistureLower,"%",0,300,150,300,0)+
    gauge("Prob. propagação contra (folhada)",r.probs.contra[0],"%",0,100,60,100,0)+
    gauge("Velocidade a favor",r.rosFavor,"m/h",0,400,20,150,0)+
    gauge("Comprimento chama a favor",r.flameFavor,"m",0,3,0.2,Math.max(r.flameMaxApprox,0.3),2)+
    gauge("Intensidade a favor",r.intFavor,"kW/m",0,1500,10,350,0)+
    gauge("Mortalidade árvore média a favor",r.treesFavor.mortality,"%",0,100,0,10,0)+
    gauge("Temperatura do ar",v.temp,"°C",-5,35,-5,13)+
    gauge("Vento à superfície",v.windSurface,"km/h",0,20,3,6);
  $v("charts").innerHTML=
    barChart("Velocidade de propagação (m/h)",[["Contra",r.rosContra,"#1b7a2e"],["A favor",r.rosFavor,scoreColor(s)]])+
    barChart("Probabilidade de propagação (%)",[["Contra folhada",r.probs.contra[0],"#1b7a2e"],["A favor folhada",r.probs.favor[0],scoreColor(s)],
      ["Quebras contra",r.breaksContra,"#b58900"],["Quebras a favor",r.breaksFavor,"#d35400"]])+
    lineChart(lastHourly);
  renderEstimates(v,r);
}
function renderEstimates(v,r){
  const el=$v("estimates"); if(!el)return;
  // Estimativas em-browser (fallback, NÃO é GEE ao vivo)
  const T=v.temp,RH=clamp(v.rh,1,100);
  const es=0.6108*Math.exp(17.27*T/(T+237.3)), ea=es*RH/100, vpd=es-ea;
  const dew=T-(100-RH)/5;
  el.innerHTML=`<table>
   <tr><th>Estimativa (ECMWF/Open-Meteo, em-browser)</th><th>Valor</th></tr>
   <tr><td>Défice de pressão de vapor (VPD)</td><td>${fmtV(vpd,2)} kPa</td></tr>
   <tr><td>Ponto de orvalho aprox.</td><td>${fmtV(dew)} °C</td></tr>
   <tr><td>Humidade fino estimada (folha 4)</td><td>${fmtV(r.moistureFine)} %</td></tr>
   <tr><td>Humidade folhada inferior estimada (DMC)</td><td>${fmtV(r.moistureLower,0)} %</td></tr></table>
   <p class="small">Valores estimados, não medidos. Para estimativas GEE (ERA5-Land, Sentinel-2 NDVI, declive SRTM)
   use o script <a href="gee/piropinus_gee.js">gee/piropinus_gee.js</a> no
   <a href="https://code.earthengine.google.com" target="_blank" rel="noopener">Earth Engine Code Editor</a>
   com a sua conta Google Earth Engine — o GEE exige autenticação própria, por isso não há dados GEE ao vivo nesta página.</p>`;
}
document.addEventListener("piro:render",e=>renderVisual(e.detail.v,e.detail.r));
document.addEventListener("piro:ecmwf",e=>{lastHourly=e.detail.hourly;
  if(window._last)renderVisual(window._last.v,window._last.r);});

/* ---------- Lugar específico: clique/pesquisa/geolocalização = resultado imediato ---------- */
async function fetchEcmwfPoint(lat,lon){
  const st=$v("meteoStatus"); st.textContent="A calcular para este lugar (ECMWF)…";
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&models=ecmwf_ifs025&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&forecast_days=7&timezone=Europe%2FLisbon`;
    const j=await fetch(u).then(r=>r.json()); if(j.error)throw new Error(j.reason||"Open-Meteo");
    const h=j.hourly; lastHourly=h;
    let i=h.time.findIndex(t=>new Date(t)>=new Date()); if(i<0)i=0;
    $v("temp").value=h.temperature_2m[i];$v("rh").value=h.relative_humidity_2m[i];$v("wind10").value=h.wind_speed_10m[i];
    const r0=window.PiroCalc(window.PiroValues());
    if(isFinite(r0.windSurfaceEst))$v("windSurface").value=r0.windSurfaceEst.toFixed(1);
    $v("forecast").innerHTML="<table><tr><th>Dia</th><th>Tmin–Tmax</th><th>Precip.</th><th>Vento máx.</th></tr>"+
      j.daily.time.map((t,k)=>`<tr><td>${t}</td><td>${fmtV(j.daily.temperature_2m_min[k])}–${fmtV(j.daily.temperature_2m_max[k])} °C</td><td>${fmtV(j.daily.precipitation_sum[k])} mm</td><td>${fmtV(j.daily.wind_speed_10m_max[k])} km/h</td></tr>`).join("")+"</table>";
    st.textContent=`ECMWF ${h.time[i]} neste lugar: ${fmtV(h.temperature_2m[i])} °C, HR ${fmtV(h.relative_humidity_2m[i],0)}%, vento 10 m ${fmtV(h.wind_speed_10m[i])} km/h. Resultado atualizado abaixo.`;
    document.dispatchEvent(new Event("input")); // recalcula tudo já
  }catch(e){st.textContent="ECMWF indisponível para este lugar ("+e.message+"). Resultado com valores atuais do formulário.";
    document.dispatchEvent(new Event("input"));}
}
function selectPlace(lat,lon,zoom,label){
  window.PiroSetPoint(lat,lon,zoom);           // marcador + cálculo imediato
  if(label)$v("placeLabel").textContent=label;
  fetchEcmwfPoint(lat,lon);                    // meteo do lugar + recálculo automático
  document.querySelector("#verdict").scrollIntoView({behavior:"smooth",block:"nearest"});
}
window.addEventListener("load",()=>{initBasemaps();
  if(window.PiroMap)window.PiroMap.on("click",e=>selectPlace(e.latlng.lat,e.latlng.lng,null,
    `Lugar: ${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`));
  $v("btnSearch").onclick=async()=>{
    const q=$v("placeSearch").value.trim(); if(!q)return;
    $v("meteoStatus").textContent="A pesquisar lugar…";
    try{const j=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=pt&q="+encodeURIComponent(q)).then(r=>r.json());
      if(!j.length)throw new Error("lugar não encontrado");
      selectPlace(+j[0].lat,+j[0].lon,12,j[0].display_name);
    }catch(e){$v("meteoStatus").textContent="Pesquisa: "+e.message;}
  };
  $v("btnGeo").onclick=()=>navigator.geolocation&&navigator.geolocation.getCurrentPosition(
    p=>selectPlace(p.coords.latitude,p.coords.longitude,12,"A minha localização"),
    e=>{$v("meteoStatus").textContent="Geolocalização: "+e.message;});
  $v("btnCoords").onclick=()=>selectPlace(+$v("lat").value,+$v("lon").value,12,"Coordenadas indicadas");
  initNational();
});

/* ---------- Mapa nacional automático: grelha ECMWF verde→vermelho ---------- */
const PT_POLY=[[42.15,-8.85],[41.85,-8.2],[41.9,-7.0],[41.55,-6.85],[40.9,-6.9],[40.2,-7.0],[39.7,-7.2],
 [39.0,-7.0],[38.2,-7.1],[37.95,-7.45],[37.2,-7.4],[37.0,-7.9],[37.0,-8.9],[37.6,-8.85],[38.45,-9.1],
 [38.9,-9.42],[39.4,-9.35],[40.15,-8.9],[41.15,-8.85],[41.85,-8.9]];
function inPT(lat,lon){let c=false;for(let i=0,j=PT_POLY.length-1;i<PT_POLY.length;j=i++){
  const[yi,xi]=PT_POLY[i],[yj,xj]=PT_POLY[j];
  if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))c=!c;}return c;}
let gridLayer=null,gridData=null,gridDay=0;
async function initNational(){
  const st=$v("gridStatus"); if(!window.PiroMap)return;
  const pts=[];for(let lat=37.05;lat<=42.1;lat+=0.25)for(let lon=-9.5;lon<=-6.15;lon+=0.25)
    if(inPT(lat,lon))pts.push([+lat.toFixed(2),+lon.toFixed(2)]);
  st.textContent=`A carregar mapa nacional ECMWF (${pts.length} pontos)…`;
  try{
    const u="https://api.open-meteo.com/v1/forecast?latitude="+pts.map(p=>p[0]).join(",")+
      "&longitude="+pts.map(p=>p[1]).join(",")+
      "&models=ecmwf_ifs025&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&forecast_days=7&timezone=Europe%2FLisbon";
    const j=await fetch(u).then(r=>r.json());
    const arr=Array.isArray(j)?j:[j]; if(arr[0].error)throw new Error(arr[0].reason||"Open-Meteo");
    gridData=pts.map((p,i)=>({lat:p[0],lon:p[1],hourly:arr[i].hourly}));
    drawGrid(); st.textContent=`Mapa nacional automático: ${pts.length} pontos ECMWF. Clique num ponto para o resultado desse lugar.`;
  }catch(e){st.textContent="Mapa nacional ECMWF indisponível agora ("+e.message+"). Clique no mapa para calcular um lugar.";}
  $v("daySlider").oninput=e=>{gridDay=+e.target.value;
    $v("dayLabel").textContent=gridDay===0?"Hoje":"+"+gridDay+" dias";drawGrid();};
  $v("btnNacional").onclick=()=>{if(gridLayer)gridLayer.addTo(window.PiroMap);
    window.PiroMap.setView([39.6,-8.0],7);};
  $v("btnLocal").onclick=()=>{if(gridLayer)window.PiroMap.removeLayer(gridLayer);
    const p=window.PiroPoint();window.PiroMap.setView([p.lat,p.lon],12);};
}
function drawGrid(){
  if(!gridData)return;
  if(gridLayer)window.PiroMap.removeLayer(gridLayer);
  gridLayer=L.layerGroup();
  const base=window.PiroValues();
  for(const g of gridData){
    const h=g.hourly; let i=h.time.findIndex(t=>new Date(t)>=new Date()); if(i<0)i=0;
    i=Math.min(i+gridDay*24,h.time.length-1);
    const v={...base,temp:h.temperature_2m[i],rh:h.relative_humidity_2m[i],wind10:h.wind_speed_10m[i]};
    let r=window.PiroCalc(v);
    if(isFinite(r.windSurfaceEst))v.windSurface=+r.windSurfaceEst.toFixed(1);
    r=window.PiroCalc(v);
    const s=prescriptionScore(v,r);
    L.circleMarker([g.lat,g.lon],{radius:10,color:"#333",weight:.5,fillColor:scoreColor(s),fillOpacity:.75})
     .bindTooltip(`${g.lat}, ${g.lon} · índice ${s}/100 · ${fmtV(v.temp)} °C · HR ${fmtV(v.rh,0)}%`)
     .on("click",()=>selectPlace(g.lat,g.lon,11,`Lugar: ${g.lat}, ${g.lon} (índice nacional ${s}/100)`))
     .addTo(gridLayer);
  }
  gridLayer.addTo(window.PiroMap);
}
if(typeof module!=="undefined")module.exports={prescriptionScore,scoreColor,verdictOf,inPT};

function initBasemaps(){
  const map=window.PiroMap; if(!map)return;
  map.eachLayer(l=>{if(l instanceof L.TileLayer)map.removeLayer(l);});
  const osm=()=>L.tileLayer("https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap contributors",maxZoom:19});
  const military=L.tileLayer("https://ignispyro.pt/mission-control/ogc/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ignispyro_public%3Acarta_militar&STYLE=&TILEMATRIXSET=EPSG%3A900913&TILEMATRIX=EPSG%3A900913%3A{z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png",{attribution:"Carta Militar · arquivo NAS · cache 22/05/2019",maxNativeZoom:16,maxZoom:20,bounds:[[36.22,-13.91],[42.86,-1.72]],noWrap:true});
  const topo=()=>L.tileLayer("https://a.tile.opentopomap.org/{z}/{x}/{y}.png",{attribution:"© OpenTopoMap (CC-BY-SA), dados OSM/SRTM",maxZoom:17});
  const ortho=()=>L.tileLayer.wms("https://geo.dgterritorio.gov.pt/wms/ortos2025",{layers:"Ortos2025-RGB",format:"image/jpeg",version:"1.1.1",attribution:"DGT · Ortofoto 2025 · CC BY 4.0",bounds:[[36.85,-9.60],[42.2,-6.05]],maxZoom:19});
  const labels=()=>L.tileLayer("https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png",{attribution:"© OpenStreetMap © CARTO",pane:"overlayPane"});
  const claro=L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",{attribution:"© OpenStreetMap © CARTO"});
  const escuro=L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",{attribution:"© OpenStreetMap © CARTO"});
  const bases={"Carta Militar (cache 2019)":L.layerGroup([osm(),military]),"Topográfico (OSM/SRTM)":topo(),"OpenStreetMap":osm(),"Híbrido (DGT 2025 + nomes)":L.layerGroup([osm(),ortho(),labels()]),"Ortofoto DGT 2025 (Continente)":L.layerGroup([osm(),ortho()]),"Relevo topográfico":topo(),"Claro":claro,"Escuro":escuro};
  Object.values(bases)[0].addTo(map);
  L.control.layers(bases,null,{collapsed:true,position:"topright"}).addTo(map);
  const sel=$v("basemapSel");
  if(sel){sel.innerHTML=Object.keys(bases).map(k=>`<option>${k}</option>`).join("");
    sel.onchange=()=>{Object.values(bases).forEach(l=>map.removeLayer(l));bases[sel.value].addTo(map);};}
}
