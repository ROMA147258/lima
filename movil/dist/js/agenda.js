// Agenda module — Google Calendar style
// Roles: SUPERADMIN/ADMIN can do everything; COORDINADOR can add but not edit/delete;
//        CAMPAÑA can only view (no add/edit/delete)
(function () {
  const STORAGE_KEY = 'geolima_agenda';

  const cleanDateStr = (d) => {
    if (!d) return '';
    let str = String(d).trim();
    if (/^\d{5}$/.test(str)) {
      const serial = parseInt(str, 10);
      const utc_days  = Math.floor(serial - 25569);
      const utc_value = utc_days * 86400;
      const date_info = new Date(utc_value * 1000);
      const y = date_info.getUTCFullYear();
      const m = String(date_info.getUTCMonth() + 1).padStart(2, '0');
      const day = String(date_info.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    if (str.includes('T')) {
      str = str.split('T')[0];
    } else if (str.includes(' ')) {
      str = str.split(' ')[0];
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return str;
    }
    const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmyMatch) {
      const day = dmyMatch[1].padStart(2, '0');
      const month = dmyMatch[2].padStart(2, '0');
      const year = dmyMatch[3];
      return `${year}-${month}-${day}`;
    }
    const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (ymdMatch) {
      const year = ymdMatch[1];
      const month = ymdMatch[2].padStart(2, '0');
      const day = ymdMatch[3].padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    const timestamp = Date.parse(str);
    if (!isNaN(timestamp)) {
      const parsedDate = new Date(timestamp);
      const y = parsedDate.getFullYear();
      const m = String(parsedDate.getMonth() + 1).padStart(2, '0');
      const day = String(parsedDate.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return str;
  };

  const cleanTimeStr = (t) => {
    if (!t) return '';
    let str = String(t).trim();
    if (str.includes('T')) {
      str = str.split('T')[1] || '';
    } else if (str.includes(' ')) {
      str = str.split(' ')[1] || '';
    }
    const match = str.match(/^(\d{1,2}):(\d{2})/);
    if (match) {
      const hh = match[1].padStart(2, '0');
      const mm = match[2];
      return `${hh}:${mm}`;
    }
    return str;
  };

  const SAMPLE = [
    { id: 'evt_1', title: 'Visita de Inspección Sector 1', date: new Date().toISOString().split('T')[0], startTime: '10:00', endTime: '12:00', responsible: 'Luis Paredes', location: 'Av. Javier Prado Este 450', description: 'Inspección catastral del sector norte.', involucrados: ['Luis Paredes', 'Ana Quispe'] },
    { id: 'evt_2', title: 'Reunión Vecinal Sector 3', date: new Date(Date.now() + 86400000).toISOString().split('T')[0], startTime: '16:00', endTime: '18:30', responsible: 'Carlos Mendoza', location: 'Parque El Olivar', description: 'Reunión con dirigentes vecinales.', involucrados: ['Carlos Mendoza'] }
  ];

  let currentDate = new Date();
  let newTags  = [];
  let editTags = [];

  const FERIADOS = {
    '01-01': 'Año Nuevo',
    '05-01': 'Día del Trabajo',
    '06-07': 'Día de la Bandera',
    '06-29': 'San Pedro y San Pablo',
    '07-23': 'Día de la Fuerza Aérea',
    '07-28': 'Fiestas Patrias',
    '07-29': 'Fiestas Patrias',
    '08-06': 'Batalla de Junín',
    '08-30': 'Santa Rosa de Lima',
    '10-08': 'Combate de Angamos',
    '11-01': 'Todos los Santos',
    '12-08': 'Inmaculada Concepción',
    '12-09': 'Batalla de Ayacucho',
    '12-25': 'Navidad'
  };

  function getEasterHolidays(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    
    const easterDate = new Date(year, month - 1, day);
    const holyThursday = new Date(easterDate);
    holyThursday.setDate(easterDate.getDate() - 3);
    const goodFriday = new Date(easterDate);
    goodFriday.setDate(easterDate.getDate() - 2);
    
    const pad = n => String(n).padStart(2, '0');
    return {
      [`${holyThursday.getFullYear()}-${pad(holyThursday.getMonth() + 1)}-${pad(holyThursday.getDate())}`]: 'Jueves Santo',
      [`${goodFriday.getFullYear()}-${pad(goodFriday.getMonth() + 1)}-${pad(goodFriday.getDate())}`]: 'Viernes Santo'
    };
  }

  function getHoliday(key) {
    const [year, month, day] = key.split('-');
    const mmDd = `${month}-${day}`;
    if (FERIADOS[mmDd]) return FERIADOS[mmDd];
    const easter = getEasterHolidays(Number(year));
    if (easter[key]) return easter[key];
    return null;
  }

  // ── Storage ───────────────────────────────────────────────────────────────
  function generateHolidaysForYear(year) {
    const list = [];
    
    // Fixed holidays
    for (const key in FERIADOS) {
      const [m, d] = key.split('-');
      const dateStr = `${year}-${m}-${d}`;
      list.push({
        id: `feriado_${dateStr}`,
        title: `🎉 Feriado: ${FERIADOS[key]}`,
        date: dateStr,
        startTime: '00:00',
        endTime: '23:59',
        responsible: 'Gobierno de Perú',
        location: 'Nacional',
        description: 'Día no laborable por feriado nacional decretado por ley.',
        involucrados: [],
        isHoliday: true
      });
    }
    
    // Easter holidays
    const easter = getEasterHolidays(year);
    for (const dateStr in easter) {
      list.push({
        id: `feriado_${dateStr}`,
        title: `🎉 Feriado: ${easter[dateStr]}`,
        date: dateStr,
        startTime: '00:00',
        endTime: '23:59',
        responsible: 'Gobierno de Perú',
        location: 'Nacional',
        description: 'Día no laborable por festividad religiosa de Semana Santa.',
        involucrados: [],
        isHoliday: true
      });
    }
    
    return list;
  }

  function getEvents() {
    const raw = localStorage.getItem(STORAGE_KEY);
    let events = [];
    if (!raw) {
      events = [...SAMPLE];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE));
    } else {
      events = JSON.parse(raw);
    }
    
    events = events.map(e => ({
      ...e,
      date: cleanDateStr(e.date),
      startTime: cleanTimeStr(e.startTime),
      endTime: cleanTimeStr(e.endTime)
    }));
    
    const currentYear = currentDate.getFullYear();
    const holidays = [
      ...generateHolidaysForYear(currentYear - 1),
      ...generateHolidaysForYear(currentYear),
      ...generateHolidaysForYear(currentYear + 1)
    ];
    
    return [...events, ...holidays];
  }

  function saveEvents(ev) { 
    const filtered = ev.filter(e => !e.isHoliday && !String(e.id).startsWith('feriado_'));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered)); 
    if (typeof window.doSincronizacion === 'function') {
      window.doSincronizacion(true);
    }
  }

  // ── Permission helper ─────────────────────────────────────────────────────
  function canSchedule()    { return typeof window.userCan === 'function' ? window.userCan('scheduleAgenda') : true; }
  function canEditDelete()  {
    if (typeof window.userCan === 'function') {
      const role = (window.user && window.user.role) ? window.user.role.toUpperCase() : '';
      return window.userCan('editRecord') || role === 'COORDINADOR';
    }
    return true;
  }

  function locationsOverlap(loc1, loc2) {
    const stopWords = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'en', 'y', 'o', 'a', 'al', 'con', 'para', 'por', 'sobre', 'bajo']);
    const genericWords = new Set([
      'av', 'avenida', 'calle', 'jr', 'jiron', 'pasaje', 'psj', 'carretera', 'crtra', 'via',
      'parque', 'plaza', 'plazuela', 'sector', 'lote', 'mz', 'manzana', 'dpto', 'departamento',
      'oficina', 'piso', 'urb', 'urbanizacion', 'residencial', 'condominio', 'villa', 'club',
      'san', 'santa', 'santo', 'isidro', 'lima', 'cercado'
    ]);

    const getKeywords = str => {
      return (str || '')
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .map(w => w.trim())
        .filter(w => w.length > 1 && !stopWords.has(w));
    };

    const keys1 = getKeywords(loc1);
    const keys2 = getKeywords(loc2);

    if (keys1.length === 0 || keys2.length === 0) return false;

    // Check if there is any exact matching keyword that is NOT generic
    const hasSpecificMatch = keys1.some(w1 => 
      keys2.some(w2 => w1 === w2 && !genericWords.has(w1))
    );

    if (hasSpecificMatch) return true;

    // Fallback: If both locations are very similar or one contains the other entirely (normalized)
    const norm1 = (loc1 || '').trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
    const norm2 = (loc2 || '').trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
    if (norm1 && norm2) {
      if (norm1.includes(norm2) || norm2.includes(norm1)) {
        return true;
      }
    }

    return false;
  }

  // ── Time overlap detection ────────────────────────────────────────────────
  // Returns the conflicting event or null if no conflict (same date, same location, overlapping time)
  // Two events in DIFFERENT locations at the same time are allowed. Holidays are ignored.
  function detectConflict(newEvt, existingEvents, excludeId) {
    const toMins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const newS = toMins(newEvt.startTime);
    const newE = toMins(newEvt.endTime);

    const conflictingEvent = existingEvents
      .filter(ev => ev.id !== excludeId && ev.date === newEvt.date && !ev.isHoliday && !String(ev.id).startsWith('feriado_'))
      .find(ev => {
        if (!locationsOverlap(ev.location, newEvt.location)) return false;
        const evS = toMins(ev.startTime);
        const evE = toMins(ev.endTime);
        // Overlap: newS < evE && newE > evS
        return newS < evE && newE > evS;
      });

    return conflictingEvent || null;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  function fmtDate(d) {
    const [y, m, day] = d.split('-');
    const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    return `${day} de ${months[+m - 1]} ${y}`;
  }

  function renderTagChips(containerId, tags, onRemoveFn) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.innerHTML = tags.map((t, i) => `
      <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:20px;
        background:rgba(139,92,246,0.15);border:1px solid rgba(139,92,246,0.3);
        color:var(--accent);font-size:11px;font-weight:600;">
        ${t}
        <button type="button" onclick="${onRemoveFn}(${i})"
          style="background:none;border:none;color:var(--rose);cursor:pointer;font-size:11px;line-height:1;padding:0;">×</button>
      </span>`).join('');
  }

  function addTag(tagsArr, inputId, containerId, renderFn) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const v = inp.value.trim();
    if (v && !tagsArr.includes(v)) { tagsArr.push(v); renderFn(); }
    inp.value = '';
    inp.focus();
  }

  // ── Calendar rendering ────────────────────────────────────────────────────
  function renderCalendar() {
    const monthYearEl = document.getElementById('calendar-month-year');
    const grid        = document.getElementById('calendar-days-grid');
    if (!monthYearEl || !grid) return;

    const year  = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    monthYearEl.textContent = `${MONTHS[month]} ${year}`;

    const rawFirst  = new Date(year, month, 1).getDay();
    const firstOff  = rawFirst === 0 ? 6 : rawFirst - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevTotal = new Date(year, month, 0).getDate();
    const allEvents = getEvents();
    const todayObj  = new Date();

    grid.innerHTML = '';

    // prev-month fillers
    for (let i = firstOff; i > 0; i--) {
      const cell = document.createElement('div');
      cell.className = 'calendar-day-cell other-month';
      const num = document.createElement('div');
      num.className = 'cal-day-num';
      num.textContent = prevTotal - i + 1;
      cell.appendChild(num);
      grid.appendChild(cell);
    }

    // current-month cells
    for (let day = 1; day <= totalDays; day++) {
      const ms  = String(month + 1).padStart(2, '0');
      const ds  = String(day).padStart(2, '0');
      const key = `${year}-${ms}-${ds}`;
      const evts = allEvents.filter(e => e.date === key);

      const cell = document.createElement('div');
      cell.className = 'calendar-day-cell';

      if (day === todayObj.getDate() && month === todayObj.getMonth() && year === todayObj.getFullYear())
        cell.classList.add('today');

      // Busy: more than 3 events
      if (evts.length > 3) cell.classList.add('busy');

      // Day number
      const num = document.createElement('div');
      num.className = 'cal-day-num';
      num.textContent = day;
      cell.appendChild(num);

      // Holiday check
      const holidayName = getHoliday(key);
      if (holidayName) {
        cell.classList.add('holiday');
        cell.style.background = 'rgba(239, 68, 68, 0.04)';
      }

      // Event chips (max 3 visible)
      evts.slice(0, 3).forEach(evt => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cal-event-chip';
        chip.textContent = evt.title;
        if (evt.isHoliday) {
          chip.style.background = 'rgba(239, 68, 68, 0.15)';
          chip.style.color = '#ef4444';
          chip.style.border = '1px solid rgba(239, 68, 68, 0.3)';
          chip.style.fontWeight = 'bold';
        }
        chip.title = `${evt.title} — ${evt.startTime}–${evt.endTime} @ ${evt.location}`;
        chip.addEventListener('click', (e) => { e.stopPropagation(); window.openEventDetail(evt.id); });
        cell.appendChild(chip);
      });

      if (evts.length > 3) {
        const more = document.createElement('div');
        more.className = 'cal-more-label';
        more.textContent = `+${evts.length - 3} más`;
        cell.appendChild(more);
      }

      // Click on cell background → open day / add form
      cell.addEventListener('click', () => openDayModal(key, evts));

      grid.appendChild(cell);
    }

    // next-month fillers
    const used = firstOff + totalDays;
    const rem  = used % 7;
    if (rem > 0) {
      for (let i = 1; i <= 7 - rem; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-day-cell other-month';
        const num = document.createElement('div');
        num.className = 'cal-day-num';
        num.textContent = i;
        cell.appendChild(num);
        grid.appendChild(cell);
      }
    }
  }

  // ── Day modal ─────────────────────────────────────────────────────────────
  function openDayModal(dateKey, dayEvents) {
    const modal  = document.getElementById('calendar-day-modal');
    const title  = document.getElementById('calendar-modal-date-title');
    const hidden = document.getElementById('calendar-modal-date-input');
    const disp   = document.getElementById('calendar-act-date-display');
    if (!modal) return;

    if (hidden) hidden.value = dateKey;
    if (disp)   disp.value  = dateKey;
    const [y, m, d] = dateKey.split('-');
    if (title) title.textContent = `📅 ${d}/${m}/${y}`;

    renderModalActivities(dayEvents);
    resetNewForm(dateKey);

    // Show/hide form depending on role
    const form = document.getElementById('calendar-modal-form');
    if (form) form.style.display = canSchedule() ? 'flex' : 'none';

    // Show read-only notice for CAMPAÑA
    let notice = document.getElementById('calendar-modal-readonly-notice');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'calendar-modal-readonly-notice';
      notice.style.cssText = 'padding:10px;text-align:center;font-size:11px;color:var(--text-sub);background:rgba(255,255,255,0.03);border:1px dashed var(--border);border-radius:8px;margin-top:4px;';
      notice.textContent = '👁️ Tu rol solo permite visualizar la agenda.';
      form && form.parentNode.appendChild(notice);
    }
    notice.style.display = canSchedule() ? 'none' : 'block';

    modal.style.display = 'flex';
  }

  function renderModalActivities(events) {
    const container = document.getElementById('calendar-modal-activities-list');
    if (!container) return;
    if (!events || events.length === 0) {
      container.innerHTML = `<div style="padding:8px;text-align:center;color:var(--text-sub);font-size:11px;font-style:italic;">Sin actividades — ${canSchedule() ? 'usa el formulario para agregar.' : 'no hay eventos para este día.'}</div>`;
      return;
    }
    events.sort((a, b) => a.startTime.localeCompare(b.startTime));
    container.innerHTML = events.map(evt => `
      <button type="button" onclick="window.openEventDetail('${evt.id}')"
        style="width:100%;text-align:left;padding:9px 10px;background:rgba(139,92,246,0.07);
          border:1px solid rgba(139,92,246,0.2);border-radius:8px;cursor:pointer;
          display:flex;flex-direction:column;gap:2px;transition:all 0.15s;">
        <strong style="font-size:12px;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;display:block;">${evt.title}</strong>
        <span style="font-size:10px;color:var(--text-sub);">⏰ ${evt.startTime}–${evt.endTime} &nbsp;|&nbsp; 📍 ${evt.location}</span>
      </button>`).join('');
  }

  function resetNewForm(dateKey) {
    const form = document.getElementById('calendar-modal-form');
    if (form) form.reset();
    const hidden = document.getElementById('calendar-modal-date-input');
    const disp   = document.getElementById('calendar-act-date-display');
    if (hidden) hidden.value = dateKey;
    if (disp)   disp.value  = dateKey;
    newTags = [];
    renderTagChips('calendar-act-tags-container', newTags, 'window.removeNewTag');
    const tc = document.getElementById('calendar-act-title-counter');
    const dc = document.getElementById('calendar-act-desc-counter');
    if (tc) tc.textContent = '0 / 300';
    if (dc) dc.textContent = '0 / 1000';
  }

  // ── Event detail / edit modal ─────────────────────────────────────────────
  window.openEventDetail = function (id) {
    const evt = getEvents().find(e => e.id === id);
    if (!evt) return;

    document.getElementById('evt-view-title').textContent       = evt.title;
    document.getElementById('evt-view-date').textContent        = fmtDate(evt.date);
    document.getElementById('evt-view-time').textContent        = `${evt.startTime} – ${evt.endTime}`;
    document.getElementById('evt-view-responsible').textContent = evt.responsible || '—';
    document.getElementById('evt-view-location').textContent    = evt.location;
    const descEl = document.getElementById('evt-view-description');
    if (descEl) descEl.textContent = evt.description || '—';
    const descWrap = document.getElementById('evt-view-desc-wrap');
    if (descWrap) descWrap.style.display = 'block';

    const tagsWrap = document.getElementById('evt-view-tags-wrap');
    if (tagsWrap) {
      tagsWrap.innerHTML = (evt.involucrados || []).map(t =>
        `<span style="padding:2px 8px;border-radius:20px;background:rgba(139,92,246,0.15);color:var(--accent);font-size:10px;font-weight:600;">${t}</span>`
      ).join('');
    }

    // Show/hide edit button and delete button based on role
    const editBtn = document.getElementById('evt-detail-edit-btn');
    const delBtn  = document.getElementById('evt-detail-delete-btn');
    if (evt.isHoliday) {
      if (editBtn) editBtn.style.display = 'none';
      if (delBtn)  delBtn.style.display  = 'none';
    } else {
      if (editBtn) editBtn.style.display = canEditDelete() ? 'inline-flex' : 'none';
      if (delBtn)  delBtn.style.display  = canEditDelete() ? '' : 'none';
    }

    if (delBtn) {
      delBtn.onclick = () => {
        if (confirm('¿Eliminar esta actividad?')) {
          const deletedEvents = JSON.parse(localStorage.getItem('geolima_deleted_events') || '[]');
          deletedEvents.push(id);
          localStorage.setItem('geolima_deleted_events', JSON.stringify(deletedEvents));
          saveEvents(getEvents().filter(e => e.id !== id));
          document.getElementById('calendar-event-detail-modal').style.display = 'none';
          renderCalendar();
          if (typeof window.showToast === 'function') window.showToast('Actividad eliminada');
        }
      };
    }

    document.getElementById('evt-detail-view').style.display      = 'block';
    document.getElementById('evt-detail-edit-form').style.display = 'none';

    const editBtnEl = document.getElementById('evt-detail-edit-btn');
    if (editBtnEl) editBtnEl.dataset.evtId = id;

    document.getElementById('calendar-event-detail-modal').style.display = 'flex';
  };

  function openEditMode(id) {
    const evt = getEvents().find(e => e.id === id);
    if (!evt) return;

    document.getElementById('evt-edit-id').value          = id;
    document.getElementById('evt-edit-orig-date').value   = evt.date;
    document.getElementById('evt-edit-title').value       = evt.title;
    document.getElementById('evt-edit-date').value        = evt.date;
    document.getElementById('evt-edit-start').value       = evt.startTime;
    document.getElementById('evt-edit-end').value         = evt.endTime;
    document.getElementById('evt-edit-responsible').value = evt.responsible || '';
    document.getElementById('evt-edit-location').value    = evt.location;
    document.getElementById('evt-edit-description').value = evt.description || '';

    editTags = [...(evt.involucrados || [])];
    renderTagChips('evt-edit-tags-container', editTags, 'window.removeEditTag');

    document.getElementById('evt-detail-view').style.display      = 'none';
    document.getElementById('evt-detail-edit-form').style.display = 'flex';
  }

  // ── Tag helpers ───────────────────────────────────────────────────────────
  window.removeNewTag  = function (i) { newTags.splice(i, 1);  renderTagChips('calendar-act-tags-container', newTags,  'window.removeNewTag');  };
  window.removeEditTag = function (i) { editTags.splice(i, 1); renderTagChips('evt-edit-tags-container',     editTags, 'window.removeEditTag'); };

  // ── Public API ────────────────────────────────────────────────────────────
  window.renderAgendaList    = function () { renderCalendar(); };
  window.deleteCalendarEvent = function (id) {
    if (!canEditDelete()) { if (typeof window.showToast === 'function') window.showToast('Sin permiso para eliminar', 'rose'); return; }
    if (confirm('¿Eliminar esta actividad?')) {
      const deletedEvents = JSON.parse(localStorage.getItem('geolima_deleted_events') || '[]');
      deletedEvents.push(id);
      localStorage.setItem('geolima_deleted_events', JSON.stringify(deletedEvents));
      saveEvents(getEvents().filter(e => e.id !== id));
      renderCalendar();
      const modal = document.getElementById('calendar-day-modal');
      if (modal) modal.style.display = 'none';
      if (typeof window.showToast === 'function') window.showToast('Actividad eliminada');
    }
  };

  // ── Listeners ─────────────────────────────────────────────────────────────
  window.initAgendaListeners = function () {
    // Month nav
    document.getElementById('calendar-prev-month')?.addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    document.getElementById('calendar-next-month')?.addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });

    // Counters
    document.getElementById('calendar-act-title')?.addEventListener('input', function () {
      const c = document.getElementById('calendar-act-title-counter');
      if (c) c.textContent = `${this.value.length} / 300`;
    });
    document.getElementById('calendar-act-description')?.addEventListener('input', function () {
      const c = document.getElementById('calendar-act-desc-counter');
      if (c) c.textContent = `${this.value.length} / 1000`;
    });

    // Tags — new form
    document.getElementById('calendar-act-tag-add-btn')?.addEventListener('click', () =>
      addTag(newTags, 'calendar-act-tag-input', 'calendar-act-tags-container', () => renderTagChips('calendar-act-tags-container', newTags, 'window.removeNewTag')));
    document.getElementById('calendar-act-tag-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addTag(newTags, 'calendar-act-tag-input', 'calendar-act-tags-container', () => renderTagChips('calendar-act-tags-container', newTags, 'window.removeNewTag')); }
    });

    // Date display sync
    document.getElementById('calendar-act-date-display')?.addEventListener('change', function () {
      const h = document.getElementById('calendar-modal-date-input');
      if (h) h.value = this.value;
    });

    // Submit new event
    document.getElementById('calendar-modal-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!canSchedule()) { if (typeof window.showToast === 'function') window.showToast('Sin permiso para agendar', 'rose'); return; }

      const dateKey     = document.getElementById('calendar-modal-date-input').value;
      const title       = document.getElementById('calendar-act-title').value.trim();
      const startTime   = document.getElementById('calendar-act-start-time').value;
      const endTime     = document.getElementById('calendar-act-end-time').value;
      const responsible = document.getElementById('calendar-act-responsible').value.trim();
      const location    = document.getElementById('calendar-act-location').value.trim();
      const description = document.getElementById('calendar-act-description').value.trim();

      if (!dateKey || !title || !startTime || !endTime || !responsible || !location) {
        if (typeof window.showToast === 'function') window.showToast('Completa los campos obligatorios', 'rose');
        return;
      }
      if (startTime >= endTime) {
        if (typeof window.showToast === 'function') window.showToast('La hora de fin debe ser mayor que la de inicio', 'rose');
        return;
      }

      const newEvt = {
        id: 'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        title,
        date: dateKey,
        startTime,
        endTime,
        responsible,
        location,
        description,
        involucrados: [...newTags],
        needs_upload: true,
        created_at: new Date().toISOString()
      };
      const events = getEvents();
      const conflict = detectConflict(newEvt, events, null);
      if (conflict) {
        alert(`⚠️ CRUCE DE HORARIO DETECTADO:\n\nYa existe el evento "${conflict.title}" de ${conflict.startTime} a ${conflict.endTime} en este mismo lugar o zona coincidente ("${conflict.location}").\n\nPor favor, elija otro horario o lugar.`);
        if (typeof window.showToast === 'function')
          window.showToast(`⚠️ Cruce con "${conflict.title}".`, 'rose');
        return;
      }

      events.push(newEvt);
      saveEvents(events);
      resetNewForm(dateKey);
      renderCalendar();
      const dayEvts = getEvents().filter(ev => ev.date === dateKey);
      renderModalActivities(dayEvts);
      if (typeof window.showToast === 'function') window.showToast('✅ Actividad guardada');
    });

    // Detail modal — edit button
    document.getElementById('evt-detail-edit-btn')?.addEventListener('click', function () {
      if (!canEditDelete()) { if (typeof window.showToast === 'function') window.showToast('Sin permiso para editar', 'rose'); return; }
      openEditMode(this.dataset.evtId);
    });

    // Tags — edit form
    document.getElementById('evt-edit-tag-add-btn')?.addEventListener('click', () =>
      addTag(editTags, 'evt-edit-tag-input', 'evt-edit-tags-container', () => renderTagChips('evt-edit-tags-container', editTags, 'window.removeEditTag')));
    document.getElementById('evt-edit-tag-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addTag(editTags, 'evt-edit-tag-input', 'evt-edit-tags-container', () => renderTagChips('evt-edit-tags-container', editTags, 'window.removeEditTag')); }
    });

    // Edit form — cancel
    document.getElementById('evt-edit-cancel-btn')?.addEventListener('click', () => {
      document.getElementById('evt-detail-view').style.display      = 'block';
      document.getElementById('evt-detail-edit-form').style.display = 'none';
    });

    // Edit form — save
    document.getElementById('evt-detail-edit-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!canEditDelete()) { if (typeof window.showToast === 'function') window.showToast('Sin permiso para editar', 'rose'); return; }

      const id    = document.getElementById('evt-edit-id').value;
      const title = document.getElementById('evt-edit-title').value.trim();
      const date  = document.getElementById('evt-edit-date').value;
      const start = document.getElementById('evt-edit-start').value;
      const end   = document.getElementById('evt-edit-end').value;
      const resp  = document.getElementById('evt-edit-responsible').value.trim();
      const loc   = document.getElementById('evt-edit-location').value.trim();
      const desc  = document.getElementById('evt-edit-description').value.trim();

      if (!title || !date || !start || !end || !resp || !loc) {
        if (typeof window.showToast === 'function') window.showToast('Completa los campos obligatorios', 'rose');
        return;
      }
      if (start >= end) {
        if (typeof window.showToast === 'function') window.showToast('La hora de fin debe ser mayor que la de inicio', 'rose');
        return;
      }

      const events    = getEvents();
      const existingEvt = events.find(ev => ev.id === id) || {};
      const editedEvt = {
        id,
        title,
        date,
        startTime: start,
        endTime: end,
        responsible: resp,
        location: loc,
        description: desc,
        involucrados: [...editTags],
        needs_upload: true,
        created_at: existingEvt.created_at || new Date().toISOString()
      };

      const conflict = detectConflict(editedEvt, events, id);
      if (conflict) {
        alert(`⚠️ CRUCE DE HORARIO DETECTADO:\n\nYa existe el evento "${conflict.title}" de ${conflict.startTime} a ${conflict.endTime} en este mismo lugar o zona coincidente ("${conflict.location}").\n\nPor favor, elija otro horario o lugar.`);
        if (typeof window.showToast === 'function')
          window.showToast(`⚠️ Cruce con "${conflict.title}".`, 'rose');
        return;
      }

      saveEvents(events.map(ev => ev.id === id ? editedEvt : ev));
      renderCalendar();
      document.getElementById('calendar-event-detail-modal').style.display = 'none';
      if (typeof window.showToast === 'function') window.showToast('✅ Cambios guardados');
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.initAgendaListeners();
    renderCalendar();
  });
})();
