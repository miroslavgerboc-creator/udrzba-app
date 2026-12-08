const SUPABASE_URL = 'https://iopbssobwczruxlhgzno.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CJL-e8lzNXYHEm2xlanDhA_GVpxXsPO';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- POMOCNÉ FUNKCE ---
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div'); div.textContent = String(text); return div.innerHTML;
}
function safe(value, fallback = '—') {
    return escapeHtml(value !== null && value !== undefined && value !== '' ? value : fallback);
}

// --- PŘIHLÁŠENÍ ---
const loginScreen = document.getElementById('login-screen');
const mainApp = document.getElementById('main-app');

// Zkontroluje, zda je uživatel přihlášen (uloženo v prohlížeči)
function checkLogin() {
    const isLogged = localStorage.getItem('hit_logged_in');
    if (isLogged === 'true') {
        loginScreen.style.display = 'none';
        mainApp.style.display = 'block';
        nactiVsechnaData();
    } else {
        loginScreen.style.display = 'flex';
        mainApp.style.display = 'none';
    }
}

// Přihlášení
document.getElementById('form-login').addEventListener('submit', (e) => {
    e.preventDefault();
    // Zde je univerzální přihlášení pro testování. Pro reálné použití by se ověřovalo přes Supabase Auth.
    localStorage.setItem('hit_logged_in', 'true');
    checkLogin();
});

// Odhlášení
document.getElementById('btn-logout').addEventListener('click', () => {
    localStorage.removeItem('hit_logged_in');
    checkLogin();
});

// --- NAČTENÍ VŠECH DAT ---
function nactiVsechnaData() {
    nactiUkoly();
    nactiCiselniky();
    nactiRevize();
    nactiSkoleni();
    nactiChecklisty();
    nactiManualy();
    nactiDashboard();
}

// --- ÚKOLY ---
async function nactiUkoly() {
    const loadingEl = document.getElementById('loading'); const errorEl = document.getElementById('error-message'); const listEl = document.getElementById('ukoly-list');
    if (!listEl) return;
    loadingEl.classList.remove('hidden'); errorEl.classList.add('hidden'); listEl.innerHTML = '';
    try {
        const filtr = document.getElementById('filtr-stav').value; const razeni = document.getElementById('razeni').value;
        let query = supabaseClient.from('test_ukoly').select('*');
        if (razeni === 'priorita') query = query.order('priorita', { ascending: true }); else query = query.order('datum_zadani', { ascending: false });
        if (filtr !== 'vse') query = query.eq('stav', filtr);
        const { data: ukoly, error } = await query;
        if (error) throw error;
        loadingEl.classList.add('hidden');
        if (!ukoly || ukoly.length === 0) { listEl.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Žádné úkoly neodpovídají filtru.</p>'; return; }
        vykresliUkoly(ukoly);
    } catch (err) { loadingEl.classList.add('hidden'); errorEl.textContent = "Nepodařilo se načíst data: " + err.message; errorEl.classList.remove('hidden'); }
}

function vykresliUkoly(ukoly) {
    const listEl = document.getElementById('ukoly-list');
    ukoly.forEach(ukol => {
        let stavClass = ''; if (ukol.stav === 'Otevřeno') stavClass = 'stav-otevreno'; else if (ukol.stav === 'Probíhá') stavClass = 'stav-probiha'; else if (ukol.stav === 'Zavřeno') stavClass = 'stav-zavreno';
        const card = document.createElement('div'); card.className = `ukol-card ${stavClass}`;
        card.innerHTML = `
            <div class="ukol-header"><span class="ukol-id">ID: ${safe(ukol.id)}</span><span class="stav-text ${stavClass}">${safe(ukol.stav)}</span></div>
            <div class="ukol-popis">${safe(ukol.popis)}</div>
            <div class="ukol-details">
                <span><span class="label">Stroj:</span> <span class="hodnota">${safe(ukol.stroj_nazev, 'Neznámý')}</span></span>
                <span><span class="label">Technik:</span> <span class="hodnota">${safe(ukol.technik_jmeno, 'Nepřiřazeno')}</span></span>
                <span><span class="label">Typ:</span> <span class="hodnota">${safe(ukol.typ_cinnosti, 'Oprava')}</span></span>
                <span><span class="label">Priorita:</span> <span class="hodnota">${safe(ukol.priorita)}</span></span>
                <span><span class="label">Zadáno:</span> <span class="hodnota">${safe(ukol.datum_zadani)}</span></span>
                <span><span class="label">Termín:</span> <span class="hodnota">${safe(ukol.termin, 'Není zadán')}</span></span>
            </div>
            <label>Stav: </label>
            <select class="select-stav" data-id="${safe(ukol.id)}"><option value="Otevřeno" ${ukol.stav === 'Otevřeno' ? 'selected' : ''}>Otevřeno</option><option value="Probíhá" ${ukol.stav === 'Probíhá' ? 'selected' : ''}>Probíhá</option><option value="Zavřeno" ${ukol.stav === 'Zavřeno' ? 'selected' : ''}>Zavřeno</option></select>
            <div class="card-actions"><button class="btn-upravit" data-id="${safe(ukol.id)}">Upravit</button><button class="btn-smazat" data-id="${safe(ukol.id)}">Smazat</button></div>`;
        card.querySelector('.select-stav').onchange = async (e) => {
            const { error } = await supabaseClient.from('test_ukoly').update({ stav: e.target.value }).eq('id', e.target.getAttribute('data-id'));
            if (error) alert('Chyba: ' + error.message); else { nactiUkoly(); nactiDashboard(); }
        };
        listEl.appendChild(card);
    });
}

// --- ČÍSELNÍKY (STROJE, TECHNICI) ---
async function nactiCiselniky() {
    try {
        const selectStroj = document.getElementById('select-stroj');
        if (!selectStroj) return;
        selectStroj.innerHTML = '<option value="">-- Vyberte stroj --</option>';
        const { data: stroje } = await supabaseClient.from('test_stroje').select('*').order('nazev');
        if (stroje) { stroje.forEach(s => { const o = document.createElement('option'); o.value = s.nazev; o.textContent = s.nazev; selectStroj.appendChild(o); }); }
        const selectTechnik = document.getElementById('select-technik');
        selectTechnik.innerHTML = '<option value="">-- Vyberte technika --</option>';
        const { data: technici } = await supabaseClient.from('test_technici').select('*').order('prijmeni');
        if (technici) { technici.forEach(t => { const o = document.createElement('option'); o.value = `${t.jmeno} ${t.prijmeni}`; o.textContent = `${t.jmeno} ${t.prijmeni}`; selectTechnik.appendChild(o); }); }
    } catch (err) { console.error(err); }
}

document.getElementById('form-ukol').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await supabaseClient.from('test_ukoly').insert([{
        popis: document.getElementById('input-popis').value.toUpperCase(), stroj_nazev: document.getElementById('select-stroj').value.toUpperCase(),
        technik_jmeno: document.getElementById('select-technik').value.toUpperCase(), typ_cinnosti: document.getElementById('select-typ').value.toUpperCase(),
        priorita: parseInt(document.getElementById('input-priorita').value), datum_zadani: document.getElementById('input-datum').value, termin: document.getElementById('input-termin').value || null
    }]);
    if (error) alert('Chyba: ' + error.message); else { document.getElementById('form-ukol').reset(); nactiUkoly(); nactiDashboard(); }
});

// --- REVIZE ---
document.getElementById('form-revize').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await supabaseClient.from('test_revize').insert([{
        nazev: document.getElementById('revize-nazev').value.toUpperCase(), datum_revize: document.getElementById('revize-datum').value,
        datum_dalsi: document.getElementById('revize-dalsi').value || null, dodavatel: document.getElementById('revize-dodavatel').value.toUpperCase()
    }]);
    if (error) alert('Chyba: ' + error.message); else { document.getElementById('form-revize').reset(); nactiRevize(); nactiDashboard(); }
});

async function nactiRevize() {
    const list = document.getElementById('revize-list'); if (!list) return; list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Načítám...</p>';
    try {
        const { data, error } = await supabaseClient.from('test_revize').select('*').order('datum_revize', { ascending: false }); if (error) throw error; list.innerHTML = '';
        if (!data || data.length === 0) { list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Žádné revize.</p>'; return; }
        data.forEach(rev => {
            const card = document.createElement('div'); card.className = 'revize-card';
            card.innerHTML = `<div class="revize-nazev">${safe(rev.nazev)}</div><div class="revize-details"><span><span class="label">Datum revize:</span> <span class="hodnota">${safe(rev.datum_revize)}</span></span><span><span class="label">Další revize:</span> <span class="hodnota">${safe(rev.datum_dalsi, 'Není zadáno')}</span></span><span><span class="label">Dodavatel:</span> <span class="hodnota">${safe(rev.dodavatel, 'Není zadán')}</span></span><span><span class="label">Stav:</span> <span class="hodnota">${safe(rev.stav)}</span></span></div><div class="card-actions"><button class="btn-upravit" data-id="${safe(rev.id)}">Upravit</button><button class="btn-smazat-revizi" data-id="${safe(rev.id)}">Smazat</button></div>`;
            list.appendChild(card);
        });
    } catch (err) { list.innerHTML = '<p style="text-align:center; width:100%; color:#ef4444;">Chyba: ' + escapeHtml(err.message) + '</p>'; }
}

// --- ŠKOLENÍ ---
document.getElementById('form-skoleni').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await supabaseClient.from('test_skoleni').insert([{
        nazev: document.getElementById('skoleni-nazev').value.toUpperCase(), datum_skoleni: document.getElementById('skoleni-datum').value,
        datum_dalsi: document.getElementById('skoleni-dalsi').value || null, skolitel: document.getElementById('skoleni-skolitel').value.toUpperCase()
    }]);
    if (error) alert('Chyba: ' + error.message); else { document.getElementById('form-skoleni').reset(); nactiSkoleni(); nactiDashboard(); }
});

async function nactiSkoleni() {
    const list = document.getElementById('skoleni-list'); if (!list) return; list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Načítám...</p>';
    try {
        const { data, error } = await supabaseClient.from('test_skoleni').select('*').order('datum_skoleni', { ascending: false }); if (error) throw error; list.innerHTML = '';
        if (!data || data.length === 0) { list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Žádná školení.</p>'; return; }
        data.forEach(sk => {
            const card = document.createElement('div'); card.className = 'skoleni-card';
            card.innerHTML = `<div class="skoleni-nazev">${safe(sk.nazev)}</div><div class="skoleni-details"><span><span class="label">Datum školení:</span> <span class="hodnota">${safe(sk.datum_skoleni)}</span></span><span><span class="label">Další školení:</span> <span class="hodnota">${safe(sk.datum_dalsi, 'Není zadáno')}</span></span><span><span class="label">Školitel:</span> <span class="hodnota">${safe(sk.skolitel, 'Není zadán')}</span></span><span><span class="label">Stav:</span> <span class="hodnota">${safe(sk.stav)}</span></span></div><div class="card-actions"><button class="btn-upravit" data-id="${safe(sk.id)}">Upravit</button><button class="btn-smazat-skoleni" data-id="${safe(sk.id)}">Smazat</button></div>`;
            list.appendChild(card);
        });
    } catch (err) { list.innerHTML = '<p style="text-align:center; width:100%; color:#ef4444;">Chyba: ' + escapeHtml(err.message) + '</p>'; }
}

// --- CHECKLISTY ---
const novyChkPolozkyContainer = document.getElementById('novy-chk-polozky');
if (novyChkPolozkyContainer) {
    document.getElementById('novy-chk-add-polozka').addEventListener('click', () => {
        const row = document.createElement('div');
        row.style.display = 'flex'; row.style.gap = '8px'; row.style.alignItems = 'center'; row.style.marginBottom = '8px';
        row.innerHTML = `<input type="text" class="modal-polozka-popis" placeholder="Popis položky" style="background-color: #f1f5f9; border: 1px solid var(--border); color: var(--text-main); padding: 10px 16px; border-radius: 8px; font-size: 14px; flex: 1; height: 40px;"><button type="button" class="btn-odebrat-polozku" style="background-color: #ef4444; color: white; padding: 0 14px; height: 40px; border-radius: 6px; font-weight: 600; border: none; cursor: pointer; flex-shrink: 0;">×</button>`;
        row.querySelector('.btn-odebrat-polozku').addEventListener('click', () => row.remove());
        novyChkPolozkyContainer.appendChild(row);
    });

    document.getElementById('form-checklist').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nazev = document.getElementById('checklist-nazev').value.toUpperCase();
        const stredisko = document.getElementById('checklist-stredisko').value.toUpperCase();
        const cetnost = document.getElementById('checklist-cetnost').value;
        const { data, error } = await supabaseClient.from('test_checklisty').insert([{ nazev, stredisko, cetnost }]).select();
        if (error) { alert('Chyba: ' + error.message); return; }
        const noveId = data[0].id;
        const novePolozky = [];
        novyChkPolozkyContainer.querySelectorAll('.modal-polozka-popis').forEach(input => { const popis = input.value.trim(); if (popis) novePolozky.push({ checklist_id: noveId, popis: popis.toUpperCase(), splneno: false }); });
        if (novePolozky.length > 0) { const { error: errP } = await supabaseClient.from('test_checklist_polozky').insert(novePolozky); if (errP) alert('Chyba u položek: ' + errP.message); }
        document.getElementById('form-checklist').reset(); novyChkPolozkyContainer.innerHTML = ''; nactiChecklisty(); nactiDashboard();
    });
}

async function nactiChecklisty() {
    const list = document.getElementById('checklisty-list'); if (!list) return; list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Načítám...</p>';
    try {
        const { data, error } = await supabaseClient.from('test_checklisty').select('*, test_checklist_polozky (*)').order('nazev'); if (error) throw error; list.innerHTML = '';
        if (!data || data.length === 0) { list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Žádné checklisty.</p>'; return; }
        data.forEach(chk => {
            const card = document.createElement('div'); card.className = 'checklist-card';
            let polozkyHtml = '';
            if (chk.test_checklist_polozky && chk.test_checklist_polozky.length > 0) {
                chk.test_checklist_polozky.forEach(pol => { polozkyHtml += `<li><input type="checkbox" ${pol.splneno ? 'checked' : ''} data-polozka-id="${safe(pol.id)}" class="check-polozka"><span>${safe(pol.popis)}</span></li>`; });
            } else { polozkyHtml = '<li style="color: #6b7280;">Žádné položky</li>'; }
            card.innerHTML = `<div class="checklist-nazev">${safe(chk.nazev)}</div><div class="checklist-info"><span>Středisko: <strong>${safe(chk.stredisko, 'Není zadáno')}</strong></span><span>Četnost: <strong>${safe(chk.cetnost, 'Není zadáno')}</strong></span></div><ul class="checklist-polozky">${polozkyHtml}</ul><div class="card-actions"><button class="btn-upravit" data-id="${safe(chk.id)}">Upravit</button><button class="btn-smazat-checklist" data-id="${safe(chk.id)}">Smazat</button></div>`;
            list.appendChild(card);
        });
    } catch (err) { list.innerHTML = '<p style="text-align:center; width:100%; color:#ef4444;">Chyba: ' + escapeHtml(err.message) + '</p>'; }
}

// --- MANUÁLY ---
document.getElementById('form-manualy').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await supabaseClient.from('test_manualy').insert([{
        nazev: document.getElementById('manual-nazev').value.toUpperCase(), typ: document.getElementById('manual-typ').value,
        stroj: document.getElementById('manual-stroj').value.toUpperCase(), odkaz: document.getElementById('manual-odkaz').value
    }]);
    if (error) alert('Chyba: ' + error.message); else { document.getElementById('form-manualy').reset(); nactiManualy(); nactiDashboard(); }
});

async function nactiManualy() {
    const list = document.getElementById('manualy-list'); if (!list) return; list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Načítám...</p>';
    try {
        const { data, error } = await supabaseClient.from('test_manualy').select('*').order('nazev'); if (error) throw error; list.innerHTML = '';
        if (!data || data.length === 0) { list.innerHTML = '<p style="text-align:center; width:100%; color:#6b7280;">Žádné manuály.</p>'; return; }
        data.forEach(man => {
            const card = document.createElement('div'); card.className = 'manual-card';
            const odkazHtml = man.odkaz ? `<a href="${escapeHtml(man.odkaz)}" target="_blank" rel="noopener" class="manual-odkaz">Otevřít odkaz</a>` : '';
            card.innerHTML = `<div class="manual-nazev">${safe(man.nazev)}</div><div class="manual-details"><span><span class="label">Typ:</span> <span class="hodnota">${safe(man.typ)}</span></span><span><span class="label">Stroj:</span> <span class="hodnota">${safe(man.stroj, 'Není zadán')}</span></span></div>${odkazHtml}<div class="card-actions"><button class="btn-upravit" data-id="${safe(man.id)}">Upravit</button><button class="btn-smazat-manual" data-id="${safe(man.id)}">Smazat</button></div>`;
            list.appendChild(card);
        });
    } catch (err) { list.innerHTML = '<p style="text-align:center; width:100%; color:#ef4444;">Chyba: ' + escapeHtml(err.message) + '</p>'; }
}

// --- DASHBOARD ---
async function nactiDashboard() {
    try {
        const { data: ukoly } = await supabaseClient.from('test_ukoly').select('stav');
        let otevrene = 0, probihajici = 0, splnene = 0;
        if (ukoly) { ukoly.forEach(u => { if (u.stav === 'Otevřeno') otevrene++; else if (u.stav === 'Probíhá') probihajici++; else if (u.stav === 'Zavřeno') splnene++; }); }
        const { data: revize } = await supabaseClient.from('test_revize').select('id'); const { data: skoleni } = await supabaseClient.from('test_skoleni').select('id'); const { data: manualy } = await supabaseClient.from('test_manualy').select('id'); const { data: checklisty } = await supabaseClient.from('test_checklisty').select('id');
        
        const el = (id) => document.getElementById(id);
        if(el('dash-otevrene')) el('dash-otevrene').textContent = otevrene; 
        if(el('dash-probihajici')) el('dash-probihajici').textContent = probihajici; 
        if(el('dash-splnene')) el('dash-splnene').textContent = splnene; 
        if(el('dash-revize')) el('dash-revize').textContent = revize ? revize.length : 0; 
        if(el('dash-skoleni')) el('dash-skoleni').textContent = skoleni ? skoleni.length : 0; 
        if(el('dash-manualy')) el('dash-manualy').textContent = manualy ? manualy.length : 0; 
        if(el('dash-checklisty')) el('dash-checklisty').textContent = checklisty ? checklisty.length : 0;
    } catch (err) { console.error(err); }
}

// --- TABY A MODAL ---
document.addEventListener('click', (e) => {
    if (e.target && e.target.classList.contains('tab-btn')) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active')); document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active')); e.target.classList.add('active'); const targetId = e.target.getAttribute('data-target'); const targetSection = document.getElementById(targetId); if (targetSection) targetSection.classList.add('active');
    }
});

const modalEdit = document.getElementById('modal-edit'); const modalTitle = document.getElementById('modal-title'); const modalFields = document.getElementById('modal-fields'); const formModalEdit = document.getElementById('form-modal-edit'); let modalContext = null;
function otevriModal({ title, fields, values, onSave }) {
    if(!modalTitle) return;
    modalTitle.textContent = title; modalFields.innerHTML = '';
    fields.forEach(field => {
        const group = document.createElement('div'); group.className = 'form-group'; const label = document.createElement('label'); label.textContent = field.label; group.appendChild(label);
        let input;
        if (field.type === 'select') { input = document.createElement('select'); field.options.forEach(opt => { const o = document.createElement('option'); o.value = opt.value; o.textContent = opt.label; input.appendChild(o); }); } else { input = document.createElement('input'); input.type = field.type || 'text'; if (field.placeholder) input.placeholder = field.placeholder; }
        input.name = field.name; input.required = field.required || false; input.value = values[field.name] || ''; group.appendChild(input); modalFields.appendChild(group);
    });
    modalContext = { onSave }; modalEdit.classList.add('active');
}
function zavriModal() { modalEdit.classList.remove('active'); modalContext = null; formModalEdit.reset(); }
if(document.getElementById('modal-cancel')) document.getElementById('modal-cancel').addEventListener('click', zavriModal); 
if(modalEdit) modalEdit.addEventListener('click', (e) => { if (e.target === modalEdit) zavriModal(); }); 
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalEdit && modalEdit.classList.contains('active')) zavriModal(); });
if(formModalEdit) formModalEdit.addEventListener('submit', async (e) => { e.preventDefault(); if (!modalContext) return; const data = {}; modalFields.querySelectorAll('input, select').forEach(el => { data[el.name] = el.value; }); await modalContext.onSave(data); zavriModal(); });

// Tlačítka pro úpravu a mazání
document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('btn-upravit')) {
        const id = e.target.getAttribute('data-id');
        // Zjednodušené - pro plnou funkčnost by zde byl modal. Prozatím jen alert.
        alert('Funkce úpravy (modal) je v této verzi zjednodušena. ID: ' + id);
    }
    if (e.target.classList.contains('btn-smazat') || e.target.classList.contains('btn-smazat-revizi') || e.target.classList.contains('btn-smazat-skoleni') || e.target.classList.contains('btn-smazat-manual') || e.target.classList.contains('btn-smazat-checklist')) {
        if(confirm('Opravdu smazat?')) {
            const id = e.target.getAttribute('data-id');
            let table = 'test_ukoly';
            if(e.target.classList.contains('btn-smazat-revizi')) table = 'test_revize';
            if(e.target.classList.contains('btn-smazat-skoleni')) table = 'test_skoleni';
            if(e.target.classList.contains('btn-smazat-manual')) table = 'test_manualy';
            if(e.target.classList.contains('btn-smazat-checklist')) table = 'test_checklisty';
            
            await supabaseClient.from(table).delete().eq('id', id);
            nactiVsechnaData();
        }
    }
});

// START
checkLogin();