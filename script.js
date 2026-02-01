// script.js - completo (guardado local y opcional Firestore, impresión con voluntarios verticales y ordenados)
const volunteers = [
  "312 BERNARDO NARVAEZ WERNER","313 ENRIQUE AROS PAILLACAR","317 MARIO MASIAS VALENZUELA",
  "320 RENE WERNER WERNER","321 JAIME OJEDA MORIS","322 BENIGNO SOTOMAYOR AGÜERO",
  "323 JUAN ARCOS VERA","324 MANUEL CANALES CORDOVA","326 LUIS MARTINEZ CARDENAS",
  "327 RAMON VARGAS GARCIA","328 CARLOS WELLMANN NAHUELQUIN","329 ALESSANDRO VARGAS ASTETE",
  "333 ALEX MALDONADO VERA","335 RICARDO CATALÁN LEIVA","336 RAFAEL OYARZO MELLADO",
  "340 MARCELA QUELENANTE CARDENAS","341 MAURICIO VILLEGAS LEIVA","343 RODRIGO NUÑEZ HERNANDEZ",
  "346 HUGO ESCOBAR VARGAS","348 ANDRES GOMEZ MUÑOZ","353 BORIS MEDINA URIBE",
  "356 LUIS HERNANDEZ AGÜERO","357 IGNACIO HERNANDEZ MALDONADO","360 MATIAS PADILLA VARGAS",
  "361 CESAR DUAMANTE TORRES","365 ALONSO ALVAREZ JARA","367 MATIAS SOTO SOTO",
  "373 FABIAN BUSTOS LOAIZA","374 VICTOR MARCOS NAHUELHUIQUE","377 ROCIO GUTIERREZ NAVARRETE",
  "378 MARCELO VELAZQUEZ MIRANDA","379 NICOLAS ROJEL VARGAS","380 PAOLA HERNANDEZ NANCUANTE",
  "381 BENJAMIN HERNANDEZ MALDONADO","382 GONZALO GUZMAN ASENCIO","383 CRISTIAN GONZALEZ CARRILLO",
  "384 FRANSCISCA MANSILLA PEREZ"
];

const $ = id => document.getElementById(id);

// Elementos DOM
const form = $('parteForm');
const historyList = $('historyList');
const kmSalida = $('kmSalida'), kmLlegada = $('kmLlegada'), kmTotal = $('kmTotal');
const btnNew = $('btnNew'), btnStats = $('btnStats'), statsSection = $('statsSection'), btnBack = $('btnBack');
const formSection = $('formSection'), historySection = $('historySection');
const filterText = $('filterText'), btnClearFilter = $('btnClearFilter');

const volList = $('volList');
const volSearch = $('volSearch');
const volSelectedContainer = $('volSelected');
const btnAddSelected = $('btnAddSelected');
const btnClearSelected = $('btnClearSelected');

let partes = []; // en memoria
let selectedVolunteers = [];
let dbAvailable = !!window.db;
const PARTES_COLLECTION = 'partes_tercera_compania';

// ---------- Voluntarios UI ----------
function renderVolList(filter=''){
  volList.innerHTML = '';
  const q = (filter||'').trim().toLowerCase();
  volunteers.forEach(v=>{
    if(q && !v.toLowerCase().includes(q)) return;
    const div = document.createElement('div');
    div.className = 'volItem';
    div.textContent = v;
    if(selectedVolunteers.includes(v)) div.classList.add('selected');
    div.onclick = ()=> toggleVolunteer(v);
    volList.appendChild(div);
  });
}
renderVolList();
volSearch.addEventListener('input', ()=> renderVolList(volSearch.value));

function toggleVolunteer(value){
  if(selectedVolunteers.includes(value)) removeVolunteer(value);
  else addVolunteer(value);
  Array.from(volList.children).forEach(c=> c.classList.toggle('selected', selectedVolunteers.includes(c.textContent)));
}
function addVolunteer(v){ if(!v) return; if(selectedVolunteers.includes(v)) return; selectedVolunteers.push(v); renderSelectedVols(); }
function removeVolunteer(v){ selectedVolunteers = selectedVolunteers.filter(x=> x !== v); renderSelectedVols(); }
function renderSelectedVols(){
  volSelectedContainer.innerHTML = '';
  if(selectedVolunteers.length===0){
    volSelectedContainer.innerHTML = '<span class="historyMeta">No hay voluntarios seleccionados.</span>';
    return;
  }
  selectedVolunteers.forEach(v=>{
    const chip = document.createElement('span'); chip.className='vol-chip';
    chip.innerHTML = `${v} <button title="Quitar" aria-label="Quitar ${v}">&times;</button>`;
    chip.querySelector('button').onclick = ()=> removeVolunteer(v);
    volSelectedContainer.appendChild(chip);
  });
  Array.from(volList.children).forEach(c=> c.classList.toggle('selected', selectedVolunteers.includes(c.textContent)));
}
btnAddSelected.addEventListener('click', ()=>{
  const first = Array.from(volList.children).find(n=> n && n.textContent);
  if(volSearch.value && first) addVolunteer(first.textContent);
  else if(first) addVolunteer(first.textContent);
});
btnClearSelected.addEventListener('click', ()=> {
  if(!selectedVolunteers.length) return;
  if(!confirm('Quitar todos los voluntarios seleccionados?')) return;
  selectedVolunteers = [];
  renderSelectedVols();
  renderVolList(volSearch.value);
});

// ---------- KM automático ----------
function calcKm(){
  const s = Number(kmSalida.value) || 0;
  const l = Number(kmLlegada.value) || 0;
  kmTotal.value = Math.max(0, l - s);
}
kmSalida.addEventListener('input', calcKm);
kmLlegada.addEventListener('input', calcKm);

// ---------- Geolocalización ----------
$('btnGeo').addEventListener('click', ()=>{
  if(!navigator.geolocation){ alert('Geolocalización no soportada'); return; }
  navigator.geolocation.getCurrentPosition(pos=>{
    const lat = pos.coords.latitude.toFixed(5), lon = pos.coords.longitude.toFixed(5);
    $('ubicacion').value = `Lat:${lat}, Lon:${lon}`;
  }, err=>{
    alert('No se pudo obtener ubicación: ' + err.message);
  }, {timeout:8000});
});

// ---------- Render historial ----------
function renderHistory(filter=''){
  historyList.innerHTML = '';
  const q = (filter||'').trim().toLowerCase();
  const list = partes.slice().reverse().filter(p=>{
    if(!q) return true;
    const text = `${p.tipoServicio} ${p.ubicacion} ${p.voluntarios ? p.voluntarios.join(' ') : ''} ${p.afectadoNombre || ''} ${p.otrosNombre || ''}`.toLowerCase();
    return text.includes(q);
  });

  if(list.length===0){
    historyList.innerHTML = '<p class="historyMeta">No hay partes guardados.</p>';
    return;
  }

  list.forEach(p=>{
    const item = document.createElement('div'); item.className='historyItem';
    const top = document.createElement('div'); top.className='historyTop';
    const title = document.createElement('div'); title.className='historyTitle';
    title.textContent = p.tipoServicio;
    const meta = document.createElement('div'); meta.className='historyMeta';
    meta.textContent = `${new Date(p.timestamp).toLocaleString()} · ${p.ubicacion || 'Sin ubicación'}`;
    top.appendChild(title); top.appendChild(meta);

    const row = document.createElement('div'); row.className='historyRow';
    const info = document.createElement('div');
    info.innerHTML = `<strong>Móvil</strong> ${p.movil || '-'} · <strong>KM</strong> ${p.kmSalida}→${p.kmLlegada} (T ${p.kmTotal})`;
    row.appendChild(info);

    const chips = document.createElement('div'); chips.className='historyChips';
    (p.voluntarios||[]).slice(0,6).forEach(v=>{
      const c = document.createElement('span'); c.className='chip'; c.textContent = v;
      chips.appendChild(c);
    });
    if((p.voluntarios||[]).length > 6){
      const more = document.createElement('span'); more.className='chip'; more.textContent = `+${p.voluntarios.length - 6} más`;
      chips.appendChild(more);
    }

    const afectado = document.createElement('div'); afectado.className='historyMeta';
    afectado.textContent = `Afectado: ${p.afectadoNombre || '-'} (${p.afectadoRut || '-'}) · Grupo: ${p.afectadoGrupo || '-'}`;
    const otros = document.createElement('div'); otros.className='historyMeta';
    otros.textContent = `Otros: ${p.otrosNombre || '-'} (${p.otrosRut || '-'}) · Patente: ${p.otrosPatente || '-'}`;
    const apoyos = document.createElement('div'); apoyos.className='historyMeta';
    apoyos.textContent = `Carabineros: ${p.carabinerosCargo || '-'} · Patente: ${p.carabinerosPatente || '-'} · Ambulancia: ${p.ambulanciaPatente || '-'}`;
    const bomberos = document.createElement('div'); bomberos.className='historyMeta';
    bomberos.textContent = `Otros Bomberos: ${p.bomberosCiudad || '-'} · Patente: ${p.bomberosPatente || '-'} · OBAC: ${p.bomberosObac || '-'}`;

    const obs = document.createElement('div'); obs.className='historyMeta'; obs.textContent = p.observaciones || '';

    const actions = document.createElement('div'); actions.className='historyActions';
    const btnEdit = document.createElement('button'); btnEdit.className='smallBtn'; btnEdit.textContent='Editar';
    btnEdit.onclick = ()=> loadForEdit(p.id);
    const btnDelete = document.createElement('button'); btnDelete.className='smallBtn'; btnDelete.textContent='Eliminar';
    btnDelete.onclick = ()=> { if(confirm('Eliminar parte?')) deleteParte(p.id); };
    const btnPrint = document.createElement('button'); btnPrint.className='smallBtn'; btnPrint.textContent='Imprimir';
    btnPrint.onclick = ()=> printParte(p.id);
    actions.appendChild(btnEdit); actions.appendChild(btnDelete); actions.appendChild(btnPrint);

    item.appendChild(top);
    item.appendChild(row);
    item.appendChild(chips);
    item.appendChild(afectado);
    item.appendChild(otros);
    item.appendChild(apoyos);
    item.appendChild(bomberos);
    if(p.observaciones) item.appendChild(obs);
    item.appendChild(actions);
    historyList.appendChild(item);
  });
}

// ---------- Firestore helpers (opcional) ----------
function startRealtimeListener(){
  if(!dbAvailable) return;
  try {
    window.db.collection(PARTES_COLLECTION)
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const docs = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          data.id = doc.id;
          data.timestamp = data.timestamp && data.timestamp.toMillis ? data.timestamp.toMillis() : (data.timestamp || Date.now());
          docs.push(data);
        });
        partes = docs;
        localStorage.setItem('partes_v3', JSON.stringify(partes));
        renderHistory(filterText.value);
      }, err => {
        console.error('Firestore snapshot error', err);
        loadFromLocal();
      });
  } catch(e){
    console.error('startRealtimeListener error', e);
    loadFromLocal();
  }
}

function saveParteToBackend(data){
  if(dbAvailable){
    const id = data.id && !data.id.startsWith('local_') ? data.id : null;
    const payload = Object.assign({}, data);
    payload.timestamp = window.firebaseServerTimestamp ? window.firebaseServerTimestamp() : new Date().getTime();
    if(id){
      return window.db.collection(PARTES_COLLECTION).doc(id).set(payload, {merge:true});
    } else {
      return window.db.collection(PARTES_COLLECTION).add(payload);
    }
  } else {
    const stored = JSON.parse(localStorage.getItem('partes_v3') || '[]');
    if (!data.id) data.id = 'local_' + Date.now();
    data.timestamp = Date.now();
    const idx = stored.findIndex(p => p.id === data.id);
    if (idx >= 0) stored[idx] = data;
    else stored.push(data);
    localStorage.setItem('partes_v3', JSON.stringify(stored));
    partes = stored;
    renderHistory();
    return Promise.resolve();
  }
}

function deleteParteFromBackend(id){
  if(dbAvailable){
    return window.db.collection(PARTES_COLLECTION).doc(id).delete();
  } else {
    partes = partes.filter(p=>p.id!==id);
    localStorage.setItem('partes_v3', JSON.stringify(partes));
    renderHistory();
    return Promise.resolve();
  }
}

function loadFromLocal(){
  const local = JSON.parse(localStorage.getItem('partes_v3') || '[]');
  partes = local;
  renderHistory(filterText.value);
}

// ---------- Form submit (guardar) ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const idEditing = $('editingId').value;
  const parte = {
    id: idEditing || undefined,
    tipoServicio: $('tipoServicio').value.trim(),
    ubicacion: $('ubicacion').value.trim(),
    obac: $('obac').value.trim(),
    vAsistente: $('vAsistente').value.trim(),
    maquinista: $('maquinista').value.trim(),
    movil: $('movilSelect').value,
    hrBomba: $('hrBomba').value.trim(),
    kmSalida: Number(kmSalida.value) || 0,
    kmLlegada: Number(kmLlegada.value) || 0,
    kmTotal: Number(kmTotal.value) || 0,
    lugar: $('lugar').value,
    tipoConstruccion: $('tipoConstruccion').value,
    equipos: Array.from(document.querySelectorAll('.equip:checked')).map(i=>i.value),
    observaciones: $('observaciones').value.trim(),
    voluntarios: selectedVolunteers.slice(),
    afectadoNombre: $('afectadoNombre').value.trim(),
    afectadoRut: $('afectadoRut').value.trim(),
    afectadoGrupo: $('afectadoGrupo').value.trim(),
    otrosNombre: $('otrosNombre').value.trim(),
    otrosRut: $('otrosRut').value.trim(),
    otrosPatente: $('otrosPatente').value.trim(),
    carabinerosCargo: $('carabinerosCargo').value.trim(),
    carabinerosPatente: $('carabinerosPatente').value.trim(),
    ambulanciaPatente: $('ambulanciaPatente').value.trim(),
    bomberosCiudad: $('bomberosCiudad').value.trim(),
    bomberosPatente: $('bomberosPatente').value.trim(),
    bomberosObac: $('bomberosObac').value.trim()
  };

  if (!parte.tipoServicio) {
    alert('Seleccione tipo de servicio antes de guardar.');
    return;
  }

  try {
    await saveParteToBackend(parte);
    form.reset();
    selectedVolunteers = [];
    renderSelectedVols();
    renderVolList();
    calcKm();
    $('editingId').value = '';
    alert('Parte guardado correctamente.');
  } catch (err) {
    console.error('Error guardando parte:', err);
    alert('Ocurrió un error al guardar el parte. Revisa la consola.');
  }
});

// ---------- Cargar para editar ----------
function loadForEdit(id){
  const p = partes.find(x=>x.id===id);
  if(!p) return alert('Parte no encontrado');
  $('tipoServicio').value = p.tipoServicio;
  $('ubicacion').value = p.ubicacion;
  $('obac').value = p.obac;
  $('vAsistente').value = p.vAsistente;
  $('maquinista').value = p.maquinista;
  $('movilSelect').value = p.movil;
  $('hrBomba').value = p.hrBomba;
  kmSalida.value = p.kmSalida; kmLlegada.value = p.kmLlegada; kmTotal.value = p.kmTotal;
  $('lugar').value = p.lugar;
  $('tipoConstruccion').value = p.tipoConstruccion;
  document.querySelectorAll('.equip').forEach(cb=> cb.checked = (p.equipos||[]).includes(cb.value));
  $('observaciones').value = p.observaciones;
  selectedVolunteers = p.voluntarios ? p.voluntarios.slice() : [];
  $('afectadoNombre').value = p.afectadoNombre || '';
  $('afectadoRut').value = p.afectadoRut || '';
  $('afectadoGrupo').value = p.afectadoGrupo || '';
  $('otrosNombre').value = p.otrosNombre || '';
  $('otrosRut').value = p.otrosRut || '';
  $('otrosPatente').value = p.otrosPatente || '';
  $('carabinerosCargo').value = p.carabinerosCargo || '';
  $('carabinerosPatente').value = p.carabinerosPatente || '';
  $('ambulanciaPatente').value = p.ambulanciaPatente || '';
  $('bomberosCiudad').value = p.bomberosCiudad || '';
  $('bomberosPatente').value = p.bomberosPatente || '';
  $('bomberosObac').value = p.bomberosObac || '';

  renderSelectedVols();
  renderVolList();
  $('editingId').value = p.id;
  window.scrollTo({top:0,behavior:'smooth'});
}

// ---------- Eliminar ----------
function deleteParte(id){
  if(!confirm('¿Eliminar parte?')) return;
  deleteParteFromBackend(id)
    .then(()=> {
      if(!dbAvailable) renderHistory(filterText.value);
    })
    .catch(err => {
      console.error('Error eliminando', err);
      alert('Error eliminando parte.');
    });
}

// ---------- Imprimir (voluntarios verticales y ordenados) ----------
function printParte(id){
  const p = partes.find(x=>x.id===id);
  if(!p) return alert('Parte no encontrado');

  // Ordenar voluntarios por número (primer token)
  let voluntariosOrdenados = (p.voluntarios && p.voluntarios.length) ? p.voluntarios.slice() : [];
  voluntariosOrdenados.sort((a,b)=>{
    const numA = parseInt((a||'').split(" ")[0],10) || 0;
    const numB = parseInt((b||'').split(" ")[0],10) || 0;
    return numA - numB;
  });
  const voluntariosHtml = voluntariosOrdenados.length
    ? `<ul style="margin:6px 0;padding-left:18px">${voluntariosOrdenados.map(v=>`<li>${v}</li>`).join('')}</ul>`
    : '-';

  const logoUrl = 'logo.png';
  const headerHtml = `
    <div class="print-header">
      <img src="${logoUrl}" alt="Logo">
      <div>
        <div class="print-title">Partes Tercera compañia</div>
        <div style="font-size:12px;color:#444;margin-top:4px;">Hoja de Parte · ${new Date(p.timestamp || Date.now()).toLocaleString()}</div>
      </div>
    </div>
  `;

  const equiposText = (p.equipos && p.equipos.length) ? p.equipos.join(', ') : '-';

  const bodyHtml = `
    <div>
      <h3 style="margin:8px 0 4px 0;color:#072a4a">${p.tipoServicio}</h3>
      <div style="margin-bottom:8px;color:#333"><strong>Ubicación:</strong> ${p.ubicacion || '-'}</div>

      <table style="width:100%;border-collapse:collapse;color:#000">
        <tr><td style="padding:6px;border-bottom:1px solid #eee;width:35%"><strong>Móvil</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.movil || '-'}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>OBAC</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.obac || '-'}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>V. Asistente</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.vAsistente || '-'}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>Maquinista</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.maquinista || '-'}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>KM</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.kmSalida} → ${p.kmLlegada} (Total ${p.kmTotal})</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>HR Bomba</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.hrBomba || '-'}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>Lugar / Construcción</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${p.lugar || '-'} / ${p.tipoConstruccion || '-'}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee"><strong>Equipos</strong></td><td style="padding:6px;border-bottom:1px solid #eee">${equiposText}</td></tr>
        <tr><td style="padding:6px;border-bottom:1px solid #eee;vertical-align:top"><strong>Voluntarios</strong></td><td style="padding:6px;border-bottom:1px solid #eee;vertical-align:top">${voluntariosHtml}</td></tr>
      </table>

      <h4 style="margin-top:12px;color:#072a4a">Datos del afectado</h4>
      <div><strong>Nombre:</strong> ${p.afectadoNombre || '-'} · <strong>RUT:</strong> ${p.afectadoRut || '-'} · <strong>Grupo:</strong> ${p.afectadoGrupo || '-'}</div>

      <h4 style="margin-top:10px;color:#072a4a">Otros involucrados</h4>
      <div><strong>Nombre:</strong> ${p.otrosNombre || '-'} · <strong>RUT:</strong> ${p.otrosRut || '-'} · <strong>Patente:</strong> ${p.otrosPatente || '-'}</div>

      <h4 style="margin-top:10px;color:#072a4a">Apoyos</h4>
      <div><strong>Carabineros:</strong> ${p.carabinerosCargo || '-'} · <strong>Patente:</strong> ${p.carabinerosPatente || '-'}</div>
      <div><strong>Ambulancia:</strong> ${p.ambulanciaPatente || '-'}</div>
      <div><strong>Otros Bomberos:</strong> ${p.bomberosCiudad || '-'} · <strong>Patente:</strong> ${p.bomberosPatente || '-'} · <strong>OBAC:</strong> ${p.bomberosObac || '-'}</div>

      <div style="margin-top:12px"><strong>Observaciones:</strong>
        <div style="margin-top:6px;color:#222">${(p.observaciones||'-').replace(/\n/g,'<br>')}</div>
      </div>

      <div style="margin-top:18px">
        <div style="display:inline-block;border:2px solid #0b63b8;padding:8px;">
          <strong>Tercera Compañía</strong><br><small>Firmado y timbrado</small>
        </div>
      </div>
    </div>
  `;

  const printHtml = `
    <html>
      <head>
        <title>Partes Tercera compañia - ${p.tipoServicio}</title>
        <style>
          body{font-family:Arial,Helvetica,sans-serif;margin:18px;color:#072a4a}
          .print-header{display:flex;align-items:center;gap:12px;border-bottom:2px solid #0b63b8;padding-bottom:8px;margin-bottom:12px}
          .print-header img{height:72px;width:72px;object-fit:contain}
          .print-title{font-size:20px;font-weight:800;color:#0b63b8}
          table{width:100%;border-collapse:collapse;margin-top:8px}
          td{padding:6px;border-bottom:1px solid #eee;vertical-align:top}
          ul{margin:0;padding-left:18px}
          li{margin-bottom:4px}
          @media print {
            @page { margin: 12mm; }
            body { -webkit-print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        ${headerHtml}
        ${bodyHtml}
        <script>setTimeout(()=>{window.print();},200);</script>
      </body>
    </html>
  `;

  const w = window.open('', '_blank');
  w.document.write(printHtml);
  w.document.close();
}

// ---------- Estadísticas ----------
function showStats(){
  const counts = {};
  volunteers.forEach(v=> counts[v]=0);
  partes.forEach(p=>{
    (p.voluntarios||[]).forEach(v=>{
      if(counts[v]!==undefined) counts[v]++;
      else counts[v]=1;
    });
  });
  const rows = Object.keys(counts).map(k=> ({vol:k,count:counts[k]})).sort((a,b)=>b.count-a.count);
  const container = $('statsContent');
  container.innerHTML = '';
  const table = document.createElement('table'); table.className='statsTable';
  const thead = document.createElement('thead'); thead.innerHTML = '<tr><th>Voluntario</th><th>Partes asistidos</th></tr>';
  const tbody = document.createElement('tbody');
  rows.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.vol}</td><td>${r.count}</td>`;
    tbody.appendChild(tr);
  });
  table.appendChild(thead); table.appendChild(tbody);
  container.appendChild(table);
  formSection.classList.add('hidden');
  historySection.classList.add('hidden');
  statsSection.classList.remove('hidden');
}

// ---------- Filtros y eventos UI ----------
filterText.addEventListener('input', ()=> renderHistory(filterText.value));
btnClearFilter.addEventListener('click', ()=> { filterText.value=''; renderHistory(); });

btnNew.addEventListener('click', ()=>{ form.reset(); $('editingId').value=''; selectedVolunteers=[]; renderSelectedVols(); renderVolList(); window.scrollTo({top:0,behavior:'smooth'}); });
btnStats.addEventListener('click', showStats);
btnBack.addEventListener('click', ()=>{ statsSection.classList.add('hidden'); formSection.classList.remove('hidden'); historySection.classList.remove(''); renderHistory(filterText.value); });

// ---------- Inicialización ----------
if(dbAvailable){
  startRealtimeListener();
} else {
  loadFromLocal();
}
calcKm();
renderSelectedVols();
