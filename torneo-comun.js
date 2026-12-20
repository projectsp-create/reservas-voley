// Vóley Playa Tesalia · funciones compartidas del campeonato (v5.0)
// Las usan el panel (admin.html), la página pública (torneo.html) y la app de árbitros (arbitro.html).
(function(){
const TZ='America/Bogota';
const FASES={grupos:'Fase de grupos',cuartos:'Cuartos de final',llaves:'Primera ronda',general:'Tabla general',semis:'Semifinales',tercero:'3er puesto',final:'Final'};
const FASE_CORTA={grupos:'Grupos',cuartos:'Cuartos',llaves:'1ª ronda',general:'Tabla general',semis:'Semis',tercero:'3er puesto',final:'Final'};
function nombreCodigo(c){
  if(!c)return'';
  if(/^TG-/.test(c))return'Tabla general';
  if(/^[A-H]-\d+$/.test(c))return'Grupo '+c[0];
  if(/^L\d$/.test(c))return'Llave '+c.slice(1);
  if(/^Q\d$/.test(c))return'Cuartos '+c.slice(1);
  if(/^S\d$/.test(c))return'Semifinal '+c.slice(1);
  if(c==='T')return'3er puesto';if(c==='F')return'Final';return c;
}
function nombreFuente(f){
  if(!f)return'Por definir';
  let m=f.match(/^G:([A-Z]+):(\d+)$/);
  if(m)return m[2]+'° '+(m[1]==='TG'?'tabla general':'grupo '+m[1]);
  m=f.match(/^([WL]):(.+)$/);
  if(m)return(m[1]==='W'?'Ganador ':'Perdedor ')+nombreCodigo(m[2]).toLowerCase();
  return f;
}
function setsGanados(s){let a=0,b=0;(s||[]).forEach(x=>{if(x[0]>x[1])a++;else if(x[1]>x[0])b++;});return[a,b];}
function ganador(p){if(p.estado!=='final')return null;const g=setsGanados(p.sets);return g[0]>g[1]?p.equipo_a:p.equipo_b;}
// Tabla: ganados → diferencia de sets → diferencia de puntos → puntos a favor (igual que en la base de datos)
function tabla(partidos,grupo,equipos){
  const ms=partidos.filter(p=>p.grupo===grupo),E={},nom={},ord={};
  (equipos||[]).forEach(e=>{nom[e.id]=e.nombre;ord[e.id]=e.orden==null?999:e.orden;});
  ms.forEach(p=>[p.equipo_a,p.equipo_b].forEach(id=>{if(id&&!E[id])E[id]={id,nombre:nom[id]||'—',pj:0,pg:0,pp:0,sf:0,sc:0,pf:0,pc:0,vivo:false};}));
  ms.forEach(p=>{
    if(p.estado==='en_vivo'){if(E[p.equipo_a])E[p.equipo_a].vivo=true;if(E[p.equipo_b])E[p.equipo_b].vivo=true;}
    if(p.estado!=='final'||!p.equipo_a||!p.equipo_b)return;
    const g=setsGanados(p.sets),A=E[p.equipo_a],B=E[p.equipo_b];let pa=0,pb=0;(p.sets||[]).forEach(x=>{pa+=x[0];pb+=x[1];});
    A.pj++;B.pj++;if(g[0]>g[1]){A.pg++;B.pp++;}else{B.pg++;A.pp++;}
    A.sf+=g[0];A.sc+=g[1];B.sf+=g[1];B.sc+=g[0];A.pf+=pa;A.pc+=pb;B.pf+=pb;B.pc+=pa;});
  return Object.values(E).sort((a,b)=>b.pg-a.pg||(b.sf-b.sc)-(a.sf-a.sc)||(b.pf-b.pc)-(a.pf-a.pc)||b.pf-a.pf||(ord[a.id]-ord[b.id])||a.nombre.localeCompare(b.nombre))
    .map((x,i)=>Object.assign(x,{pos:i+1}));
}
function grupoTerminado(partidos,g){const ms=partidos.filter(p=>p.grupo===g);return ms.length>0&&ms.every(p=>p.estado==='final');}
const fHora=iso=>iso?new Date(iso).toLocaleTimeString('es-CO',{timeZone:TZ,hour:'numeric',minute:'2-digit'}):'';
const fDia=iso=>iso?new Date(iso).toLocaleDateString('es-CO',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'}):'';
const fDiaCorto=iso=>iso?new Date(iso).toLocaleDateString('es-CO',{timeZone:TZ,weekday:'short',day:'numeric'}):'';
const diaKey=iso=>iso?new Date(iso).toLocaleDateString('en-CA',{timeZone:TZ}):'';
// Meta del set en juego según las reglas de la fase
function metaSet(p,reglas){const r=(reglas&&reglas[p.fase])||R_STD;return(r.sets===3&&(p.sets||[]).length===2)?r.ult:r.pts;}
function setListo(a,b,meta,alargue){return Math.max(a,b)>=meta&&(!alargue||Math.abs(a-b)>=2);}
// "8:00" + "pm" pequeño, y día corto ("sáb")
function horaCorta(iso){if(!iso)return'';const t=fHora(iso),m=t.match(/^(\d{1,2}:\d{2})\s*([ap])/i);return m?{h:m[1],ap:m[2].toLowerCase()==='a'?'am':'pm'}:{h:t,ap:''};}
const diaSem=iso=>iso?new Date(iso).toLocaleDateString('es-CO',{timeZone:TZ,weekday:'short'}).replace('.',''):'';
// Turno de cada partido dentro de su día y su cancha (1, 2, 3…), para mostrar sin horas
function turnos(partidos){const g={},o={};partidos.slice().sort((a,b)=>(a.programado||'').localeCompare(b.programado||'')||a.orden-b.orden)
  .forEach(p=>{const k=diaKey(p.programado)+'|'+p.cancha;g[k]=(g[k]||0)+1;o[p.id]=g[k];});return o;}
// Partidos que faltan antes de este en su cancha (los que no han terminado)
function faltanAntes(partidos,p){return partidos.filter(x=>x.cancha===p.cancha&&x.id!==p.id&&x.estado!=='final'&&diaKey(x.programado)===diaKey(p.programado)&&
  ((x.programado||'')<(p.programado||'')||(x.programado===p.programado&&x.orden<p.orden))).length;}
// Reglas de sets: si la base no trae una fase (p. ej. "cuartos"), usa la de semis o la estándar
const R_STD={sets:3,pts:21,ult:11,alargue:false};
function normReglas(r){r=Object.assign({},r||{});['grupos','cuartos','llaves','general','semis','tercero','final'].forEach(k=>{if(!r[k])r[k]=r.semis||r.grupos||R_STD;});return r;}
// Premios: 99 = MVP
const premioTit=p=>p.puesto===99?'⭐ Premio MVP':p.puesto+'° puesto';
function reglaTexto(r){if(!r)return'';return r.sets===1?('1 set a '+r.pts+(r.alargue?' (gana por 2)':' sin alargue')):('2 de 3 sets: a '+r.pts+' y el 3° a '+r.ult+(r.alargue?' (ganando por 2)':', sin alargue'));}
window.TC={FASES,FASE_CORTA,nombreCodigo,nombreFuente,setsGanados,ganador,tabla,grupoTerminado,fHora,fDia,fDiaCorto,diaKey,metaSet,setListo,reglaTexto,horaCorta,diaSem,turnos,faltanAntes,normReglas,premioTit,TZ};
})();
