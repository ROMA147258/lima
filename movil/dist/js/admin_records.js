// Admin Records view, edit, delete, map placement, and Excel export module
(function() {
  // Records view and CSV export
  window.initAdminRecordsListeners = function() {
    const searchInput = document.getElementById('admin-records-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        window.renderAdminRecordsList(searchInput.value.trim());
      });
    }

    const formFilterSelect = document.getElementById('admin-records-form-filter');
    if (formFilterSelect) {
      formFilterSelect.addEventListener('change', () => {
        window.renderAdminRecordsList(searchInput ? searchInput.value.trim() : '');
      });
    }

    const exportBtn = document.getElementById('admin-records-export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        window.exportAdminRecordsToExcel();
      });
    }

    // Modal Edit Form listener
    const modalForm = document.getElementById('admin-modal-edit-form');
    if (modalForm) {
      modalForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('admin-modal-loc-id').value;
        const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
        const idx = all.findIndex(r => r.id === id);
        if (idx === -1) return;

        let newPhotosModal = await window.getPhotosBase64('admin-modal-loc-photos');
        if (!newPhotosModal && all[idx].photos) {
          newPhotosModal = all[idx].photos;
        }

        const updated = {
          ...all[idx],
          name: document.getElementById('admin-modal-loc-name').value.trim(),
          type: document.getElementById('admin-modal-loc-type').value,
          latitude: parseFloat(document.getElementById('admin-modal-loc-lat').value) || all[idx].latitude,
          longitude: parseFloat(document.getElementById('admin-modal-loc-lng').value) || all[idx].longitude,
          address: document.getElementById('admin-modal-loc-address').value.trim(),
          floors: parseInt(document.getElementById('admin-modal-loc-floors').value) || 1,
          description: document.getElementById('admin-modal-loc-desc').value.trim(),
          photos: newPhotosModal,
          needs_upload: true,
          updated_at: new Date().toISOString(),
          sector: document.getElementById('admin-modal-loc-sector') ? document.getElementById('admin-modal-loc-sector').value.trim() : '',
          zona: document.getElementById('admin-modal-loc-zona') ? document.getElementById('admin-modal-loc-zona').value.trim() : '',
          gravedad: document.getElementById('admin-modal-loc-gravedad') ? document.getElementById('admin-modal-loc-gravedad').value : '',
          fuente: document.getElementById('admin-modal-loc-fuente') ? document.getElementById('admin-modal-loc-fuente').value.trim() : '',
          propuesta_inicial: document.getElementById('admin-modal-loc-propuesta-inicial') ? document.getElementById('admin-modal-loc-propuesta-inicial').value.trim() : '',
          observacion: document.getElementById('admin-modal-loc-observacion') ? document.getElementById('admin-modal-loc-observacion').value.trim() : ''
        };

        const cat = all[idx].form_category || 'Incidencia de Campo';
        if (cat === 'Identificación de actores vecinales') {
          updated.alcance = document.getElementById('admin-modal-loc-alcance').value.trim();
          updated.celular = document.getElementById('admin-modal-loc-celular').value.trim();
          updated.organizacion = document.getElementById('admin-modal-loc-organizacion').value.trim();
        } else if (cat === 'Lugares estratégicos') {
          updated.lugar = document.getElementById('admin-modal-loc-lugar').value.trim();
          updated.contacto = document.getElementById('admin-modal-loc-contacto').value.trim();
          updated.observacion = document.getElementById('admin-modal-loc-observacion').value.trim();
        } else if (cat === 'Lonche de cafecito' || cat === 'Lonche de Cafecito') {
          // Fields are mapped directly at top level
        } else {
          if (updated.type === 'CASA') {
            updated.casa_titular = document.getElementById('admin-modal-casa-titular').value.trim();
            updated.casa_residents = document.getElementById('admin-modal-casa-residents').value.trim();
            updated.casa_count = parseInt(document.getElementById('admin-modal-casa-count').value) || 0;
            updated.casa_status = document.getElementById('admin-modal-casa-status').value;
          }
        }

        all[idx] = updated;
        localStorage.setItem(window.STORAGE_KEY, JSON.stringify(all));
        window.showToast('✅ Cambios guardados con éxito');
        window.closeAdminRecordEditModal();
        
        window.renderAdminRecordsList();
        window.loadAdminDashboard();
        if (typeof window.renderMobileMapLocations === 'function') window.renderMobileMapLocations();
        if (typeof window.loadHistory === 'function') window.loadHistory();
      });
    }
  };

  window.renderAdminRecordsList = function(query = '') {
    const container = document.getElementById('admin-records-container');
    if (!container) return;

    const filterVal = document.getElementById('admin-records-form-filter') ? document.getElementById('admin-records-form-filter').value : 'ALL';
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    
    // Filter the records based on the form filter and query
    const filtered = all.filter(r => {
      // 1. Filter by Form Category
      if (filterVal !== 'ALL') {
        const cat = r.form_category || 'Incidencia de Campo';
        if (cat !== filterVal) return false;
      }
      
      // 2. Filter by search text
      const text = query.toLowerCase();
      return (r.name || '').toLowerCase().includes(text) || 
             (r.address && r.address.toLowerCase().includes(text)) ||
             (r.registered_by_name && r.registered_by_name.toLowerCase().includes(text));
    });

    let headersHtml = '';
    if (filterVal === 'Incidencia de Campo') {
      headersHtml = `
        <th style="padding: 10px; color: var(--text-sub); min-width: 120px;">Reporte</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 180px;">Dirección</th>
        <th style="padding: 10px; color: var(--text-sub);">Problema</th>
        <th style="padding: 10px; color: var(--text-sub);">Categoría</th>
        <th style="padding: 10px; color: var(--text-sub);">Gravedad</th>
        <th style="padding: 10px; color: var(--text-sub);">Fuente</th>
        <th style="padding: 10px; color: var(--text-sub);">Propuesta Inicial</th>
        <th style="padding: 10px; color: var(--text-sub);">Observación</th>
        <th style="padding: 10px; color: var(--text-sub);">Evidencias</th>
        <th style="padding: 10px; color: var(--text-sub);">Personal</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 130px;">Fecha de Registro</th>
        <th style="padding: 10px; color: var(--text-sub); text-align: center; min-width: 90px;">Acciones</th>
      `;
    } else if (filterVal === 'Identificación de actores vecinales') {
      headersHtml = `
        <th style="padding: 10px; color: var(--text-sub); min-width: 120px;">Reporte</th>
        <th style="padding: 10px; color: var(--text-sub);">Alcance</th>
        <th style="padding: 10px; color: var(--text-sub);">Celular</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 180px;">Dirección</th>
        <th style="padding: 10px; color: var(--text-sub);">Organización</th>
        <th style="padding: 10px; color: var(--text-sub);">Detalles</th>
        <th style="padding: 10px; color: var(--text-sub);">Evidencias</th>
        <th style="padding: 10px; color: var(--text-sub);">Personal</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 130px;">Fecha de Registro</th>
        <th style="padding: 10px; color: var(--text-sub); text-align: center; min-width: 90px;">Acciones</th>
      `;
    } else if (filterVal === 'Lugares estratégicos') {
      headersHtml = `
        <th style="padding: 10px; color: var(--text-sub); min-width: 120px;">Reporte</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 180px;">Dirección</th>
        <th style="padding: 10px; color: var(--text-sub);">Lugar</th>
        <th style="padding: 10px; color: var(--text-sub);">Descripción</th>
        <th style="padding: 10px; color: var(--text-sub);">Contacto</th>
        <th style="padding: 10px; color: var(--text-sub);">Observación</th>
        <th style="padding: 10px; color: var(--text-sub);">Evidencias</th>
        <th style="padding: 10px; color: var(--text-sub);">Personal</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 130px;">Fecha de Registro</th>
        <th style="padding: 10px; color: var(--text-sub); text-align: center; min-width: 90px;">Acciones</th>
      `;
    } else if (filterVal === 'Lonche de cafecito' || filterVal === 'Lonche de Cafecito') {
      headersHtml = `
        <th style="padding: 10px; color: var(--text-sub); min-width: 120px;">Nombre</th>
        <th style="padding: 10px; color: var(--text-sub);">Sector</th>
        <th style="padding: 10px; color: var(--text-sub);">Zona</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 180px;">Dirección</th>
        <th style="padding: 10px; color: var(--text-sub);">Problema</th>
        <th style="padding: 10px; color: var(--text-sub);">Categoría</th>
        <th style="padding: 10px; color: var(--text-sub);">Gravedad</th>
        <th style="padding: 10px; color: var(--text-sub);">Fuente</th>
        <th style="padding: 10px; color: var(--text-sub);">Propuesta Inicial</th>
        <th style="padding: 10px; color: var(--text-sub);">Observación</th>
        <th style="padding: 10px; color: var(--text-sub);">Evidencias</th>
        <th style="padding: 10px; color: var(--text-sub);">Personal</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 130px;">Fecha de Registro</th>
        <th style="padding: 10px; color: var(--text-sub); text-align: center; min-width: 90px;">Acciones</th>
      `;
    } else {
      // ALL
      headersHtml = `
        <th style="padding: 10px; color: var(--text-sub); min-width: 120px;">Nombre</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 180px;">Dirección</th>
        <th style="padding: 10px; color: var(--text-sub);">Tipo/Formulario</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 120px;">Coordenadas</th>
        <th style="padding: 10px; color: var(--text-sub);">Descripción</th>
        <th style="padding: 10px; color: var(--text-sub);">Evidencias</th>
        <th style="padding: 10px; color: var(--text-sub);">Personal</th>
        <th style="padding: 10px; color: var(--text-sub); min-width: 130px;">Fecha de Registro</th>
        <th style="padding: 10px; color: var(--text-sub); text-align: center; min-width: 90px;">Acciones</th>
      `;
    }

    let rowsHtml = '';
    if (filtered.length === 0) {
      const colSpan = (filterVal === 'Lonche de cafecito' || filterVal === 'Lonche de Cafecito') ? 14 : (filterVal === 'Incidencia de Campo' ? 12 : (filterVal === 'ALL' ? 9 : 10));
      rowsHtml = `<tr><td colspan="${colSpan}" style="color:var(--text-sub); font-size:11px; text-align:center; padding:16px; font-style:italic;">Sin registros en esta vista.</td></tr>`;
    } else {
      const typeIcons = { 
        EMPRESA: '🏢', 
        FABRICA: '🏭', 
        RESTAURANTE: '🍽️', 
        CASA: '🏠', 
        OTRO: '📍',
        'Identificación de actores vecinales': '👥',
        'Lugares estratégicos': '⭐',
        'Lonche de cafecito': '☕',
        'Lonche de Cafecito': '☕'
      };

      rowsHtml = filtered.map(loc => {
        const icon = typeIcons[loc.form_category] || typeIcons[loc.type] || '📍';
        let cleanName = loc.name || '';
        if (cleanName.toLowerCase().startsWith('lonche de cafecito - ') || cleanName.toLowerCase().startsWith('lonche de cafecito-')) {
          cleanName = 'Lonche de cafecito';
        } else if (cleanName.toLowerCase() === 'lonche de cafecito') {
          cleanName = 'Lonche de cafecito';
        }
        let date = 'S/F';
        if (loc.created_at) {
          try {
            const dObj = new Date(loc.created_at);
            if (!isNaN(dObj.getTime())) {
              date = dObj.toLocaleString('es-PE', { 
                day: '2-digit', 
                month: 'short', 
                year: 'numeric', 
                hour: '2-digit', 
                minute: '2-digit', 
                hour12: true 
              });
            } else {
              date = loc.created_at;
            }
          } catch(e) {
            date = loc.created_at;
          }
        }
        
        const typeLabels = { EMPRESA: 'Empresa', FABRICA: 'Fábrica', RESTAURANTE: 'Restaurante', CASA: 'Casa', OTRO: 'Otro' };
        const typeLabel = loc.form_category || typeLabels[loc.type] || loc.type;

        let displayDesc = loc.description || '—';
        if (displayDesc.startsWith('{')) {
          try {
            const p = JSON.parse(displayDesc);
            displayDesc = p.note || '—';
          } catch(e) {}
        }
        
        let evidenciasHtml = 'Ninguna';
        if (loc.photos) {
          try {
            const photosArr = JSON.parse(loc.photos);
            if (photosArr.length > 0) {
              const showBtn = photosArr.length > 4;
              const visiblePhotos = showBtn ? photosArr.slice(0, 3) : photosArr.slice(0, 4);
              let thumbsHtml = visiblePhotos.map((photoData, idx) => {
                const src = photoData.startsWith('data:') ? photoData : '/api/media/' + loc.id + '/' + idx;
                
                if (photoData.startsWith('data:video/') || photoData.includes('.mp4') || photoData.includes('.mov') || photoData.includes('.webm')) {
                  return `
                    <div onclick="window.openImageOverlay('${src}', true)" style="position:relative; width:45px; height:45px; cursor:pointer; overflow:hidden;" title="Ver video">
                      <video src="${src}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 6px; border: 1px solid var(--border); background: #000;"></video>
                      <div style="position:absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:12px; background:rgba(0,0,0,0.35); border-radius:6px;">
                        <i class="fa-solid fa-circle-play"></i>
                      </div>
                    </div>
                  `;
                } else {
                  return `
                    <div onclick="window.openImageOverlay('${src}', false)" style="width:45px; height:45px; cursor:pointer; overflow:hidden;" title="Ver foto">
                      <img src="${src}" onerror="this.onerror=null; this.outerHTML='<div style=\\'width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:var(--bg-surface);border:1px solid var(--border);border-radius:6px;\\'><i class=\\'fa-solid fa-film\\' style=\\'color:var(--text-sub);\\'></i></div>';" style="width: 100%; height: 100%; object-fit: cover; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-surface);" alt="Evidencia">
                    </div>
                  `;
                }
              }).join('');

              if (showBtn) {
                const extraCount = photosArr.length - 3;
                thumbsHtml += `
                  <button onclick="window.showMobileReadOnlyLocationDetails('${loc.id}')" style="width: 45px; height: 45px; padding: 0; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border-radius: 6px; border: 1px dashed var(--border); background: rgba(255,255,255,0.05); color: var(--text-secondary); cursor: pointer;" title="Ver todas las fotos">
                    +${extraCount}
                  </button>
                `;
              }
              
              evidenciasHtml = `<div style="display: grid; grid-template-columns: repeat(2, 45px); gap: 4px; justify-content: start; align-items: start; width: fit-content;">${thumbsHtml}</div>`;
            }
          } catch(e) {}
        }

        const canEdit = typeof window.userCan === 'function' && window.userCan('editRecord');
        const canDelete = typeof window.userCan === 'function' && window.userCan('deleteRecord');

        const editBtnHtml = canEdit ? `
          <button onclick="window.editAdminLocation('${loc.id}')" style="background:rgba(99, 102, 241, 0.2); border:none; color:#818cf8; padding:5px 8px; border-radius:6px; font-size:11px; cursor:pointer;" title="Editar">
            <i class="fa-solid fa-pencil"></i>
          </button>
        ` : '';

        const deleteBtnHtml = canDelete ? `
          <button onclick="window.deleteAdminLocation('${loc.id}')" style="background:rgba(244, 63, 94, 0.15); border:none; color:var(--rose); padding:5px 8px; border-radius:6px; font-size:11px; cursor:pointer;" title="Eliminar">
            <i class="fa-solid fa-trash"></i>
          </button>
        ` : '';

        const actions = `
          <div style="display:flex; gap:6px; justify-content:center;">
            <button onclick="window.showOnMobileMap('${loc.id}')" style="background:rgba(16, 185, 129, 0.2); border:none; color:#34d399; padding:5px 8px; border-radius:6px; font-size:11px; cursor:pointer;" title="Ver en Mapa">
              <i class="fa-solid fa-eye"></i>
            </button>
            ${editBtnHtml}
            ${deleteBtnHtml}
          </div>
        `;

        const formattedUser = typeof window.formatRegisteredByUser === 'function' ? window.formatRegisteredByUser(loc.registered_by_name) : (loc.registered_by_name || 'Desconocido');
        const personalHtml = `<span style="background:rgba(255,255,255,0.05); color:var(--text-main); padding:3px 6px; border-radius:4px; font-size:10px;">👤 ${formattedUser}</span>`;

        if (filterVal === 'Incidencia de Campo') {
          let categLabel = typeLabels[loc.type] || loc.type || '—';
          if (loc.type === 'CASA' && loc.casa_titular) {
            categLabel += ` (Propietario: ${loc.casa_titular})`;
          }
          return `
            <tr style="border-bottom: 1px solid var(--border);">
              <td style="padding: 10px; font-weight: 600; color: var(--text-main);">${icon} ${cleanName}</td>
              <td style="padding: 10px;">${loc.address || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${displayDesc}">${displayDesc}</td>
              <td style="padding: 10px;"><span style="background:rgba(139,92,246,0.15); color:#a78bfa; padding:2px 6px; border-radius:6px; font-size:9px; font-weight:700;">${categLabel}</span></td>
              <td style="padding: 10px;">${(() => {
                const grav = (loc.gravedad || '').trim().replace(/^[🟢🔴🟡]\s*/, '');
                if (grav === 'Alta') return '🔴 Alta';
                if (grav === 'Media') return '🟡 Media';
                return '🟢 Baja';
              })()}</td>
              <td style="padding: 10px;">${loc.fuente || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${loc.propuesta_inicial || ''}">${loc.propuesta_inicial || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${loc.observacion || ''}">${loc.observacion || '—'}</td>
              <td style="padding: 10px;">${evidenciasHtml}</td>
              <td style="padding: 10px;">${personalHtml}</td>
              <td style="padding: 10px; white-space: nowrap;">${date}</td>
              <td style="padding: 10px; text-align: center;">${actions}</td>
            </tr>
          `;
        } else if (filterVal === 'Identificación de actores vecinales') {
          return `
            <tr style="border-bottom: 1px solid var(--border);">
              <td style="padding: 10px; font-weight: 600; color: var(--text-main);">${icon} ${cleanName}</td>
              <td style="padding: 10px;">${loc.alcance || '—'}</td>
              <td style="padding: 10px;">${loc.celular || '—'}</td>
              <td style="padding: 10px;">${loc.address || '—'}</td>
              <td style="padding: 10px;">${loc.organizacion || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${displayDesc}">${displayDesc}</td>
              <td style="padding: 10px;">${evidenciasHtml}</td>
              <td style="padding: 10px;">${personalHtml}</td>
              <td style="padding: 10px; white-space: nowrap;">${date}</td>
              <td style="padding: 10px; text-align: center;">${actions}</td>
            </tr>
          `;
        } else if (filterVal === 'Lugares estratégicos') {
          return `
            <tr style="border-bottom: 1px solid var(--border);">
              <td style="padding: 10px; font-weight: 600; color: var(--text-main);">${icon} ${cleanName}</td>
              <td style="padding: 10px;">${loc.address || '—'}</td>
              <td style="padding: 10px;">${loc.lugar || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${displayDesc}">${displayDesc}</td>
              <td style="padding: 10px;">${loc.contacto || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${loc.observacion || ''}">${loc.observacion || '—'}</td>
              <td style="padding: 10px;">${evidenciasHtml}</td>
              <td style="padding: 10px;">${personalHtml}</td>
              <td style="padding: 10px; white-space: nowrap;">${date}</td>
              <td style="padding: 10px; text-align: center;">${actions}</td>
            </tr>
          `;
        } else if (filterVal === 'Lonche de cafecito' || filterVal === 'Lonche de Cafecito') {
          return `
            <tr style="border-bottom: 1px solid var(--border);">
              <td style="padding: 10px; font-weight: 600; color: var(--text-main);">${icon} ${cleanName}</td>
              <td style="padding: 10px;">${loc.sector || '—'}</td>
              <td style="padding: 10px;">${loc.zona || '—'}</td>
              <td style="padding: 10px;">${loc.address || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${displayDesc}">${displayDesc}</td>
              <td style="padding: 10px;">${loc.type || '—'}</td>
              <td style="padding: 10px;">${(() => {
                const grav = (loc.gravedad || '').trim().replace(/^[🟢🔴🟡]\s*/, '');
                if (grav === 'Alta') return '🔴 Alta';
                if (grav === 'Media') return '🟡 Media';
                return '🟢 Baja';
              })()}</td>
              <td style="padding: 10px;">${loc.fuente || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${loc.propuesta_inicial || ''}">${loc.propuesta_inicial || '—'}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${loc.observacion || ''}">${loc.observacion || '—'}</td>
              <td style="padding: 10px;">${evidenciasHtml}</td>
              <td style="padding: 10px;">${personalHtml}</td>
              <td style="padding: 10px; white-space: nowrap;">${date}</td>
              <td style="padding: 10px; text-align: center;">${actions}</td>
            </tr>
          `;
        } else {
          // ALL
          return `
            <tr style="border-bottom: 1px solid var(--border);">
              <td style="padding: 10px; font-weight: 600; color: var(--text-main);">${icon} ${cleanName}</td>
              <td style="padding: 10px;">${loc.address || '—'}</td>
              <td style="padding: 10px;"><span style="background:rgba(139,92,246,0.15); color:#a78bfa; padding:2px 6px; border-radius:6px; font-size:9px; font-weight:700;">${icon} ${typeLabel}</span></td>
              <td style="padding: 10px; font-family: monospace;">${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}</td>
              <td style="padding: 10px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${displayDesc}">${displayDesc}</td>
              <td style="padding: 10px;">${evidenciasHtml}</td>
              <td style="padding: 10px;">${personalHtml}</td>
              <td style="padding: 10px; white-space: nowrap;">${date}</td>
              <td style="padding: 10px; text-align: center;">${actions}</td>
            </tr>
          `;
        }
      }).join('');
    }

    container.innerHTML = `
      <div style="overflow-x: auto; width: 100%; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-surface); padding: 14px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; min-width: 950px; text-align: left;">
          <thead>
            <tr style="border-bottom: 1px solid var(--border); background: rgba(0,0,0,0.15);">
              ${headersHtml}
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  };

  window.showOnMobileMap = function(id) {
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const loc = all.find(r => String(r.id) === String(id));
    if (!loc) {
      window.showToast('Ubicación no encontrada');
      return;
    }

    // Switch tab/screen to screen-map
    const mapBtn = Array.from(document.querySelectorAll('.nav-btn')).find(btn => btn.getAttribute('data-screen') === 'screen-map');
    if (mapBtn) {
      mapBtn.click();
    }

    setTimeout(() => {
      if (window.mobileMap) {
        if (loc.polygon && loc.polygon.length > 5) {
          try {
            const coords = JSON.parse(loc.polygon);
            if (coords && coords.length > 0) {
              const polygonBounds = L.polygon(coords).getBounds();
              window.mobileMap.fitBounds(polygonBounds, { padding: [40, 40] });
            } else {
              window.mobileMap.setView([loc.latitude, loc.longitude], 18);
            }
          } catch(e) {
            window.mobileMap.setView([loc.latitude, loc.longitude], 18);
          }
        } else {
          window.mobileMap.setView([loc.latitude, loc.longitude], 18);
        }

        if (window.mobileLocationsLayer) {
          window.mobileLocationsLayer.eachLayer(layer => {
            if (layer instanceof L.CircleMarker) {
              const latlng = layer.getLatLng();
              if (Math.abs(latlng.lat - loc.latitude) < 0.0001 && Math.abs(latlng.lng - loc.longitude) < 0.0001) {
                layer.openPopup();
              }
            }
          });
        }
      }
    }, 250);
  };

  window.editAdminLocation = function(id) {
    if (typeof window.userCan !== 'function' || !window.userCan('editRecord')) {
      if (typeof window.showToast === 'function') {
        window.showToast('⚠️ No tienes permiso para editar registros', 'rose');
      }
      return;
    }
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const loc = all.find(r => r.id === id);
    if (!loc) return;

    document.getElementById('admin-modal-loc-id').value = loc.id;
    document.getElementById('admin-modal-loc-name').value = loc.name;
    
    // Handle Form Category show/hide and fields population
    const cat = loc.form_category || 'Incidencia de Campo';

    const typeSelect = document.getElementById('admin-modal-loc-type');
    if (typeSelect) {
      typeSelect.innerHTML = '';
      if (cat === 'Lonche de cafecito' || cat === 'Lonche de Cafecito') {
        typeSelect.innerHTML = `
          <option value="Vecinal">👥 Vecinal</option>
          <option value="Institucional">🏢 Institucional</option>
          <option value="Comercial">🛍️ Comercial</option>
          <option value="Otros">📍 Otros</option>
        `;
      } else {
        typeSelect.innerHTML = `
          <option value="EMPRESA">🏢 Empresa</option>
          <option value="CASA">🏠 Casa</option>
          <option value="FABRICA">🏭 Fábrica</option>
          <option value="RESTAURANTE">🍽️ Restaurante</option>
          <option value="IGLESIA">⛪ Iglesia</option>
          <option value="OTRO">📍 Otro</option>
        `;
      }
      typeSelect.value = loc.type || (cat.startsWith('Lonche') ? 'Vecinal' : 'OTRO');
    }
    
    document.getElementById('admin-modal-loc-lat').value = loc.latitude.toFixed(6);
    document.getElementById('admin-modal-loc-lng').value = loc.longitude.toFixed(6);
    document.getElementById('admin-modal-loc-address').value = loc.address || '';
    document.getElementById('admin-modal-loc-floors').value = loc.floors || 1;
    document.getElementById('admin-modal-loc-desc').value = loc.description || '';
    if (document.getElementById('admin-modal-loc-sector')) document.getElementById('admin-modal-loc-sector').value = loc.sector || '';
    if (document.getElementById('admin-modal-loc-zona')) document.getElementById('admin-modal-loc-zona').value = loc.zona || '';

    const typeGroup = document.getElementById('admin-modal-loc-type-group');
    const casaGroup = document.getElementById('admin-modal-loc-casa-group');
    const gravedadGroup = document.getElementById('admin-modal-loc-gravedad-group');
    const fuenteGroup = document.getElementById('admin-modal-loc-fuente-group');
    const propuestaGroup = document.getElementById('admin-modal-loc-propuesta-inicial-group');
    const observacionGroup = document.getElementById('admin-modal-loc-observacion-group');
    
    const alcanceGroup = document.getElementById('admin-modal-loc-alcance-group');
    const celularGroup = document.getElementById('admin-modal-loc-celular-group');
    const organizacionGroup = document.getElementById('admin-modal-loc-organizacion-group');
    
    const lugarGroup = document.getElementById('admin-modal-loc-lugar-group');
    const contactoGroup = document.getElementById('admin-modal-loc-contacto-group');
    const descLabel = document.getElementById('admin-modal-loc-desc-label');

    if (cat === 'Identificación de actores vecinales') {
      if (typeGroup) typeGroup.style.display = 'none';
      if (casaGroup) casaGroup.style.display = 'none';
      if (gravedadGroup) gravedadGroup.style.display = 'none';
      if (fuenteGroup) fuenteGroup.style.display = 'none';
      if (propuestaGroup) propuestaGroup.style.display = 'none';
      if (observacionGroup) observacionGroup.style.display = 'none';
      if (lugarGroup) lugarGroup.style.display = 'none';
      if (contactoGroup) contactoGroup.style.display = 'none';
      
      if (alcanceGroup) alcanceGroup.style.display = 'block';
      if (celularGroup) celularGroup.style.display = 'block';
      if (organizacionGroup) organizacionGroup.style.display = 'block';
      
      if (descLabel) descLabel.textContent = 'Detalles';
      
      if (document.getElementById('admin-modal-loc-alcance')) document.getElementById('admin-modal-loc-alcance').value = loc.alcance || '';
      if (document.getElementById('admin-modal-loc-celular')) document.getElementById('admin-modal-loc-celular').value = loc.celular || '';
      if (document.getElementById('admin-modal-loc-organizacion')) document.getElementById('admin-modal-loc-organizacion').value = loc.organizacion || '';
    } else if (cat === 'Lugares estratégicos') {
      if (typeGroup) typeGroup.style.display = 'none';
      if (casaGroup) casaGroup.style.display = 'none';
      if (gravedadGroup) gravedadGroup.style.display = 'none';
      if (fuenteGroup) fuenteGroup.style.display = 'none';
      if (propuestaGroup) propuestaGroup.style.display = 'none';
      if (alcanceGroup) alcanceGroup.style.display = 'none';
      if (celularGroup) celularGroup.style.display = 'none';
      if (organizacionGroup) organizacionGroup.style.display = 'none';
      
      if (observacionGroup) observacionGroup.style.display = 'block';
      if (lugarGroup) lugarGroup.style.display = 'block';
      if (contactoGroup) contactoGroup.style.display = 'block';
      
      if (descLabel) descLabel.textContent = 'Descripción';
      
      if (document.getElementById('admin-modal-loc-lugar')) document.getElementById('admin-modal-loc-lugar').value = loc.lugar || '';
      if (document.getElementById('admin-modal-loc-contacto')) document.getElementById('admin-modal-loc-contacto').value = loc.contacto || '';
      if (document.getElementById('admin-modal-loc-observacion')) document.getElementById('admin-modal-loc-observacion').value = loc.observacion || '';
    } else if (cat === 'Lonche de cafecito' || cat === 'Lonche de Cafecito') {
      if (alcanceGroup) alcanceGroup.style.display = 'none';
      if (celularGroup) celularGroup.style.display = 'none';
      if (organizacionGroup) organizacionGroup.style.display = 'none';
      if (lugarGroup) lugarGroup.style.display = 'none';
      if (contactoGroup) contactoGroup.style.display = 'none';
      if (casaGroup) casaGroup.style.display = 'none';
      
      if (typeGroup) typeGroup.style.display = 'block';
      if (gravedadGroup) gravedadGroup.style.display = 'block';
      if (fuenteGroup) fuenteGroup.style.display = 'block';
      if (propuestaGroup) propuestaGroup.style.display = 'block';
      if (observacionGroup) observacionGroup.style.display = 'block';
      
      if (descLabel) descLabel.textContent = 'Problema';
      
      if (document.getElementById('admin-modal-loc-gravedad')) document.getElementById('admin-modal-loc-gravedad').value = loc.gravedad || 'Baja';
      if (document.getElementById('admin-modal-loc-fuente')) document.getElementById('admin-modal-loc-fuente').value = loc.fuente || '';
      if (document.getElementById('admin-modal-loc-propuesta-inicial')) document.getElementById('admin-modal-loc-propuesta-inicial').value = loc.propuesta_inicial || '';
      if (document.getElementById('admin-modal-loc-observacion')) document.getElementById('admin-modal-loc-observacion').value = loc.observacion || '';
    } else {
      // Incidencia de Campo
      if (alcanceGroup) alcanceGroup.style.display = 'none';
      if (celularGroup) celularGroup.style.display = 'none';
      if (organizacionGroup) organizacionGroup.style.display = 'none';
      if (lugarGroup) lugarGroup.style.display = 'none';
      if (contactoGroup) contactoGroup.style.display = 'none';
      
      if (typeGroup) typeGroup.style.display = 'block';
      if (casaGroup) casaGroup.style.display = loc.type === 'CASA' ? 'block' : 'none';
      if (gravedadGroup) gravedadGroup.style.display = 'block';
      if (fuenteGroup) fuenteGroup.style.display = 'block';
      if (propuestaGroup) propuestaGroup.style.display = 'block';
      if (observacionGroup) observacionGroup.style.display = 'block';
      
      if (descLabel) descLabel.textContent = 'Problema';
      
      document.getElementById('admin-modal-casa-titular').value = loc.casa_titular || '';
      document.getElementById('admin-modal-casa-residents').value = loc.casa_residents || '';
      document.getElementById('admin-modal-casa-count').value = loc.casa_count || 0;
      document.getElementById('admin-modal-casa-status').value = loc.casa_status || 'Habitado';

      if (document.getElementById('admin-modal-loc-gravedad')) document.getElementById('admin-modal-loc-gravedad').value = loc.gravedad || 'Baja';
      if (document.getElementById('admin-modal-loc-fuente')) document.getElementById('admin-modal-loc-fuente').value = loc.fuente || '';
      if (document.getElementById('admin-modal-loc-propuesta-inicial')) document.getElementById('admin-modal-loc-propuesta-inicial').value = loc.propuesta_inicial || '';
      if (document.getElementById('admin-modal-loc-observacion')) document.getElementById('admin-modal-loc-observacion').value = loc.observacion || '';
    }

    try {
      window.adminEditMediaList = loc.photos ? JSON.parse(loc.photos) : [];
    } catch(e) {
      window.adminEditMediaList = [];
    }
    if (typeof window.renderMediaPreviews === 'function') {
      window.renderMediaPreviews('admin-modal-loc-photos');
    }

    const modalTypeSelect = document.getElementById('admin-modal-loc-type');
    if (modalTypeSelect) {
      const newSel = modalTypeSelect.cloneNode(true);
      modalTypeSelect.parentNode.replaceChild(newSel, modalTypeSelect);
      newSel.addEventListener('change', () => {
        const group = document.getElementById('admin-modal-loc-casa-group');
        if (group) group.style.display = newSel.value === 'CASA' ? 'block' : 'none';
        
        window.adminModalMapLayers.eachLayer(layer => {
          if (layer instanceof L.Polygon && !(layer instanceof L.CircleMarker)) {
            const polyColor = window.CATEGORY_COLORS[newSel.value] || '#94a3b8';
            layer.setStyle({ color: polyColor, fillColor: polyColor });
          }
        });
      });
    }

    const modal = document.getElementById('admin-record-edit-modal');
    if (modal) modal.style.display = 'flex';

    setTimeout(() => {
      if (window.adminModalMap) {
        window.adminModalMap.remove();
        window.adminModalMap = null;
      }

      window.adminModalMap = L.map('admin-modal-map', {
        zoomControl: false,
        attributionControl: false
      }).setView([loc.latitude, loc.longitude], 17);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
      }).addTo(window.adminModalMap);

      window.adminModalMapLayers = L.layerGroup().addTo(window.adminModalMap);

      if (typeof window.drawCercadoBoundaryOnMap === 'function') {
        window.drawCercadoBoundaryOnMap(window.adminModalMap);
      }
      if (typeof window.drawSectorsOnMap === 'function') {
        window.drawSectorsOnMap(window.adminModalMap);
      }

      const polyColor = window.CATEGORY_COLORS[loc.type] || '#94a3b8';

      if (loc.polygon) {
        try {
          const coords = JSON.parse(loc.polygon);
          const poly = L.polygon(coords, {
            color: polyColor,
            fillColor: polyColor,
            fillOpacity: 0.3,
            weight: 3
          }).addTo(window.adminModalMapLayers);

          window.adminModalMap.fitBounds(poly.getBounds());
        } catch (e) {}
      }

      window.adminModalMapMarker = L.circleMarker([loc.latitude, loc.longitude], {
        radius: 9,
        fillColor: polyColor,
        color: '#ffffff',
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95
      }).addTo(window.adminModalMapLayers);

      window.adminModalMap.on('click', (e) => {
        document.getElementById('admin-modal-loc-lat').value = e.latlng.lat.toFixed(6);
        document.getElementById('admin-modal-loc-lng').value = e.latlng.lng.toFixed(6);
        if (window.adminModalMapMarker) {
          window.adminModalMapMarker.setLatLng(e.latlng);
          window.adminModalMap.setView(e.latlng);
        }
      });

      const updateModalMarkerFromInputs = () => {
        const latVal = parseFloat(document.getElementById('admin-modal-loc-lat').value);
        const lngVal = parseFloat(document.getElementById('admin-modal-loc-lng').value);
        if (!isNaN(latVal) && !isNaN(lngVal) && window.adminModalMap && window.adminModalMapMarker) {
          const newLatLng = L.latLng(latVal, lngVal);
          window.adminModalMapMarker.setLatLng(newLatLng);
          window.adminModalMap.setView(newLatLng);
        }
      };

      const latInput = document.getElementById('admin-modal-loc-lat');
      const lngInput = document.getElementById('admin-modal-loc-lng');
      const newLatInput = latInput.cloneNode(true);
      const newLngInput = lngInput.cloneNode(true);
      latInput.parentNode.replaceChild(newLatInput, latInput);
      lngInput.parentNode.replaceChild(newLngInput, lngInput);

      newLatInput.addEventListener('input', updateModalMarkerFromInputs);
      newLngInput.addEventListener('input', updateModalMarkerFromInputs);
    }, 200);
  };

  window.closeAdminRecordEditModal = function() {
    const modal = document.getElementById('admin-record-edit-modal');
    if (modal) modal.style.display = 'none';
    if (window.adminModalMap) {
      window.adminModalMap.remove();
      window.adminModalMap = null;
    }
  };

  window.deleteAdminLocation = function(id) {
    if (typeof window.userCan !== 'function' || !window.userCan('deleteRecord')) {
      if (typeof window.showToast === 'function') {
        window.showToast('⚠️ No tienes permiso para eliminar registros', 'rose');
      }
      return;
    }
    if (confirm('¿Estás seguro de eliminar este predio?')) {
      const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
      const filtered = all.filter(r => String(r.id) !== String(id));
      localStorage.setItem(window.STORAGE_KEY, JSON.stringify(filtered));
      
      const deletedIds = JSON.parse(localStorage.getItem('geolima_deleted_ids') || '[]');
      if (!deletedIds.includes(String(id))) {
        deletedIds.push(String(id));
        localStorage.setItem('geolima_deleted_ids', JSON.stringify(deletedIds));
      }

      window.showToast('Predio eliminado');
      window.renderAdminRecordsList();
      window.loadAdminDashboard();
      if (typeof window.renderMobileMapLocations === 'function') window.renderMobileMapLocations();
      if (typeof window.loadHistory === 'function') window.loadHistory();
      
      // Intentar sincronizar automáticamente para que se refleje de inmediato
      if (typeof window.doSincronizacion === 'function') {
        window.doSincronizacion(true);
      }
    }
  };

  window.exportAdminRecordsToExcel = async function() {
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    if (all.length === 0) {
      window.showToast('No hay registros para exportar', 'rose');
      return;
    }

    const incidencias = [];
    const actores = [];
    const lugares = [];
    const cafecitos = [];

    all.forEach(r => {
      let cat = r.form_category || 'Incidencia de Campo';
      let cleanName = r.name || '';
      if (!r.form_category) {
        if (cleanName.toLowerCase().startsWith('incidencia:')) {
          cat = 'Identificación de actores vecinales';
          cleanName = cleanName.substring(11).trim();
        } else {
          cat = 'Incidencia de Campo';
        }
      }
      
      const recordCopy = { ...r, name: cleanName };

      if (cat === 'Identificación de actores vecinales' || cat === 'Actores Vecinales') {
        actores.push(recordCopy);
      } else if (cat === 'Lugares estratégicos' || cat === 'Lugares Estratégicos') {
        lugares.push(recordCopy);
      } else if (cat === 'Lonche de cafecito' || cat === 'Lonche de Cafecito') {
        cafecitos.push(recordCopy);
      } else {
        incidencias.push(recordCopy);
      }
    });

    if (typeof XLSX === 'undefined') {
      window.showToast('La biblioteca de exportación aún no está cargada.', 'rose');
      return;
    }

    const formatDate = (dateStr) => {
      if (!dateStr) return '';
      try {
        return new Date(dateStr).toLocaleString('es-PE');
      } catch(e) {
        return dateStr;
      }
    };

    // Create a new workbook
    const wb = XLSX.utils.book_new();

    // Helper to map and add worksheet
    const addSheet = (sheetName, headers, dataRows, rowMapper) => {
      const rows = [headers];
      dataRows.forEach((r, idx) => {
        rows.push(rowMapper(r, idx + 1));
      });
      const ws = XLSX.utils.aoa_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    };

    // 1. Incidencias de Campo
    addSheet(
      "Incidencias de Campo",
      ['ID', 'Nombre', 'Sector', 'Zona', 'Dirección', 'Problema', 'Categoría', 'Gravedad', 'Fuente', 'Propuesta Inicial', 'Observación', 'Coordenadas', 'Titular Casa', 'Residentes Casa', 'Nro Habitantes Casa', 'Estado Casa', 'Registrado Por', 'Fecha Registro'],
      incidencias,
      (r, num) => [
        num,
        r.name || '',
        r.sector || '',
        r.zona || '',
        r.address || '',
        r.description || '',
        r.type || '',
        r.gravedad || '',
        r.fuente || '',
        r.propuesta_inicial || '',
        r.observacion || '',
        `${r.latitude || ''},${r.longitude || ''}`,
        r.casa_titular || '',
        r.casa_residents || '',
        r.casa_count || 0,
        r.casa_status || '',
        r.registered_by_name || 'Servidor',
        formatDate(r.created_at)
      ]
    );

    // 2. Actores Vecinales
    addSheet(
      "Actores Vecinales",
      ['ID', 'Nombre', 'Sector', 'Zona', 'Alcance', 'Celular', 'Dirección', 'Organización', 'Detalles', 'Coordenadas', 'Registrado Por', 'Fecha Registro'],
      actores,
      (r, num) => [
        num,
        r.name || '',
        r.sector || '',
        r.zona || '',
        r.alcance || '',
        r.celular || '',
        r.address || '',
        r.organizacion || '',
        r.description || '',
        `${r.latitude || ''},${r.longitude || ''}`,
        r.registered_by_name || 'Servidor',
        formatDate(r.created_at)
      ]
    );

    // 3. Lugares Estratégicos
    addSheet(
      "Lugares Estratégicos",
      ['ID', 'Nombre', 'Sector', 'Zona', 'Dirección', 'Lugar', 'Descripción', 'Contacto', 'Observación', 'Coordenadas', 'Registrado Por', 'Fecha Registro'],
      lugares,
      (r, num) => [
        num,
        r.name || '',
        r.sector || '',
        r.zona || '',
        r.address || '',
        r.lugar || '',
        r.description || '',
        r.contacto || '',
        r.observacion || '',
        `${r.latitude || ''},${r.longitude || ''}`,
        r.registered_by_name || 'Servidor',
        formatDate(r.created_at)
      ]
    );

    // 4. Lonche de Cafecito
    addSheet(
      "Lonche de Cafecito",
      ['ID', 'Sector', 'Zona', 'Dirección', 'Problema', 'Categoría', 'Gravedad', 'Fuente', 'Propuesta Inicial', 'Observación', 'Coordenadas', 'Registrado Por', 'Fecha Registro'],
      cafecitos,
      (r, num) => [
        num,
        r.sector || '',
        r.zona || '',
        r.address || '',
        r.description || '',
        r.type || '',
        r.gravedad || '',
        r.fuente || '',
        r.propuesta_inicial || '',
        r.observacion || '',
        `${r.latitude || ''},${r.longitude || ''}`,
        r.registered_by_name || 'Servidor',
        formatDate(r.created_at)
      ]
    );

    const filename = `GeoLima_Registros_${Date.now()}.xlsx`;
    const isCapNative = typeof window.Capacitor !== 'undefined';

    if (isCapNative && window.Capacitor.Plugins && window.Capacitor.Plugins.DownloadPlugin) {
      try {
        if (typeof window.showToast === 'function') window.showToast('Generando archivo para descargar...', 'info');
        
        // Generate Excel as base64 string
        const base64Data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
        
        await window.Capacitor.Plugins.DownloadPlugin.downloadFile({
          fileName: filename,
          base64Data: base64Data,
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        
        if (typeof window.showToast === 'function') {
          window.showToast(`Descargado con éxito en la carpeta Descargas: ${filename}`);
        }
      } catch (err) {
        console.error('Error downloading file via DownloadPlugin:', err);
        if (typeof window.showToast === 'function') {
          window.showToast('Error al descargar: ' + err.message, 'rose');
        }
      }
    } else {
      try {
        XLSX.writeFile(wb, filename);
        if (typeof window.showToast === 'function') window.showToast('Exportación Excel descargada con éxito');
      } catch (err) {
        console.error('Error writing Excel file on web:', err);
        if (typeof window.showToast === 'function') {
          window.showToast('Error al exportar: ' + err.message, 'rose');
        }
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.initAdminRecordsListeners();
    });
  } else {
    window.initAdminRecordsListeners();
  }
})();
