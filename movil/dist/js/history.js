// Registration history and record details visualization module
(function() {
  let mobileViewMap = null;
  let mobileViewMapLayers = null;

  window.loadHistory = function() {
    const tbody = document.getElementById('history-table-body');
    if (!tbody) return;

    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const list = all; // Display all records in the table for Coordinador and Campaña

    tbody.innerHTML = '';
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:var(--text-sub); padding: 20px;">No hay registros aún.</td></tr>';
      return;
    }

    list.forEach(item => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid var(--border)';
      
      const name = item.name || '';
      const address = item.address || 'S/D';
      const type = item.type || 'OTRO';
      const coords = `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`;
      const floors = item.floors || 1;
      const description = item.description || '';

      let evidenciasHtml = 'Ninguna';
      if (item.photos) {
        try {
          const photosArr = JSON.parse(item.photos);
          if (photosArr.length > 0) {
            const showBtn = photosArr.length > 4;
            const visiblePhotos = showBtn ? photosArr.slice(0, 3) : photosArr.slice(0, 4);
            let thumbsHtml = visiblePhotos.map((photoData, idx) => {
              const src = photoData.startsWith('data:') ? photoData : '/api/media/' + item.id + '/' + idx;
              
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
                <button type="button" onclick="window.showMobileReadOnlyLocationDetails('${item.id}')" style="width: 45px; height: 45px; padding: 0; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; border-radius: 6px; border: 1px dashed var(--border); background: rgba(255,255,255,0.05); color: var(--text-secondary); cursor: pointer;" title="Ver todas las fotos">
                  +${extraCount}
                </button>
              `;
            }
            
            evidenciasHtml = `<div style="display: grid; grid-template-columns: repeat(2, 45px); gap: 4px; justify-content: start; align-items: start; width: fit-content;">${thumbsHtml}</div>`;
          }
        } catch(e) {}
      }

      const canDelete = typeof window.userCan === 'function' && window.userCan('deleteRecord');

      const typeLabel = item.form_category || type;

      tr.innerHTML = `
        <td style="padding: 10px; font-weight: 600; color: var(--text-main);">${name}</td>
        <td style="padding: 10px; color: var(--text-main);">${address}</td>
        <td style="padding: 10px;"><span class="role-badge" style="background: rgba(139,92,246,0.15); color: var(--accent); font-size:10px;">${typeLabel}</span></td>
        <td style="padding: 10px; font-family: monospace; color: var(--text-main);">${coords}</td>
        <td style="padding: 10px; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-sub);">${description}</td>
        <td style="padding: 10px; color: #a78bfa;">${evidenciasHtml}</td>
        <td style="padding: 10px; text-align: center;">
          <div style="display: flex; gap: 4px; justify-content: center;">
            <button type="button" class="btn btn-secondary" onclick="window.showMobileReadOnlyLocationDetails('${item.id}')" style="padding: 4px 8px; font-size: 11px; display: inline-flex; align-items: center; gap: 4px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-surface); color: var(--text-main); cursor: pointer;" title="Ver Detalle">
              <i class="fa-solid fa-eye" style="color: var(--accent);"></i> Ver
            </button>
            <button type="button" class="btn" onclick="window.showOnMobileMap('${item.id}')" style="padding: 4px 8px; font-size: 11px; display: inline-flex; align-items: center; gap: 4px; border-radius: var(--radius-sm); border: 1px solid rgba(16, 185, 129, 0.3); background: rgba(16, 185, 129, 0.1); color: #34d399; cursor: pointer;" title="Ver en Mapa">
              <i class="fa-solid fa-location-dot"></i> Mapa
            </button>
            ${canDelete ? `
            <button type="button" class="btn" onclick="window.deleteAdminLocation('${item.id}')" style="padding: 4px 8px; font-size: 11px; display: inline-flex; align-items: center; gap: 4px; border-radius: var(--radius-sm); border: 1px solid rgba(244, 63, 94, 0.3); background: rgba(244, 63, 94, 0.1); color: var(--rose); cursor: pointer;" title="Eliminar">
              <i class="fa-solid fa-trash"></i> Eliminar
            </button>
            ` : ''}
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  };

  window.showMobileReadOnlyLocationDetails = function(id) {
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const loc = all.find(r => String(r.id) === String(id));
    if (!loc) return;

    const nameEl = document.getElementById('mobile-view-loc-name');
    if (nameEl) nameEl.textContent = loc.name;
    
    const typeIcons = { 
      EMPRESA: '🏢', 
      FABRICA: '🏭', 
      RESTAURANTE: '🍽️', 
      CASA: '🏠', 
      IGLESIA: '⛪', 
      OTRO: '📍',
      'Identificación de actores vecinales': '👥',
      'Lugares estratégicos': '⭐'
    };
    const typeLabels = { EMPRESA: 'Empresa', FABRICA: 'Fábrica', RESTAURANTE: 'Restaurante', CASA: 'Casa', IGLESIA: 'Iglesia', OTRO: 'Otro' };
    const icon = typeIcons[loc.form_category] || typeIcons[loc.type] || '📍';
    const label = loc.form_category || typeLabels[loc.type] || loc.type;
    const typeEl = document.getElementById('mobile-view-loc-type');
    if (typeEl) typeEl.textContent = `${icon} ${label}`;
    
    const sectorEl = document.getElementById('mobile-view-loc-sector');
    if (sectorEl) sectorEl.textContent = loc.sector || '-';

    const zonaEl = document.getElementById('mobile-view-loc-zona');
    if (zonaEl) zonaEl.textContent = loc.zona || '-';

    const addrEl = document.getElementById('mobile-view-loc-address');
    if (addrEl) addrEl.textContent = loc.address || 'Sin dirección';

    const floorsEl = document.getElementById('mobile-view-loc-floors');
    if (floorsEl) floorsEl.textContent = `${loc.floors || 1} pisos`;

    const coordsEl = document.getElementById('mobile-view-loc-coords');
    if (coordsEl) coordsEl.textContent = `${loc.latitude.toFixed(6)}, ${loc.longitude.toFixed(6)}`;
    
    const hasPolygon = loc.polygon && loc.polygon.length > 5;
    const polyEl = document.getElementById('mobile-view-loc-poly');
    if (polyEl) {
      polyEl.innerHTML = hasPolygon 
        ? '<span style="color:#10b981;font-weight:600;"><i class="fa-solid fa-draw-polygon"></i> Trazado</span>'
        : '<span style="color:#f43f5e;font-weight:600;"><i class="fa-solid fa-circle-xmark"></i> No trazado</span>';
    }

    const casaGroup = document.getElementById('mobile-view-loc-casa-group');
    if (loc.type === 'CASA') {
      if (casaGroup) casaGroup.style.display = 'block';
      const titularEl = document.getElementById('mobile-view-casa-titular');
      if (titularEl) titularEl.textContent = loc.casa_titular || '-';
      const residentsEl = document.getElementById('mobile-view-casa-residents');
      if (residentsEl) residentsEl.textContent = loc.casa_residents || '-';
      const countEl = document.getElementById('mobile-view-casa-count');
      if (countEl) countEl.textContent = loc.casa_count !== undefined ? loc.casa_count : '-';
      const statusEl = document.getElementById('mobile-view-casa-status');
      if (statusEl) statusEl.textContent = loc.casa_status || '-';
    } else {
      if (casaGroup) casaGroup.style.display = 'none';
    }

    const actoresGroup = document.getElementById('mobile-view-loc-actores-group');
    if (loc.form_category === 'Identificación de actores vecinales') {
      if (actoresGroup) actoresGroup.style.display = 'block';
      const alcanceEl = document.getElementById('mobile-view-actores-alcance');
      if (alcanceEl) alcanceEl.textContent = loc.alcance || '-';
      const celularEl = document.getElementById('mobile-view-actores-celular');
      if (celularEl) celularEl.textContent = loc.celular || '-';
      const orgEl = document.getElementById('mobile-view-actores-organizacion');
      if (orgEl) orgEl.textContent = loc.organizacion || '-';
    } else {
      if (actoresGroup) actoresGroup.style.display = 'none';
    }

    const estrategicosGroup = document.getElementById('mobile-view-loc-estrategicos-group');
    if (loc.form_category === 'Lugares estratégicos') {
      if (estrategicosGroup) estrategicosGroup.style.display = 'block';
      const lugarEl = document.getElementById('mobile-view-estrategicos-lugar');
      if (lugarEl) lugarEl.textContent = loc.lugar || '-';
      const contactoEl = document.getElementById('mobile-view-estrategicos-contacto');
      if (contactoEl) contactoEl.textContent = loc.contacto || '-';
    } else {
      if (estrategicosGroup) estrategicosGroup.style.display = 'none';
    }

    const gravedadEl = document.getElementById('mobile-view-loc-gravedad');
    if (gravedadEl) gravedadEl.textContent = loc.gravedad || '-';

    const fuenteEl = document.getElementById('mobile-view-loc-fuente');
    if (fuenteEl) fuenteEl.textContent = loc.fuente || '-';

    const descEl = document.getElementById('mobile-view-loc-desc');
    if (descEl) descEl.textContent = loc.description || 'Sin descripción';

    const propuestaEl = document.getElementById('mobile-view-loc-propuesta-inicial');
    if (propuestaEl) propuestaEl.textContent = loc.propuesta_inicial || '-';

    const observacionEl = document.getElementById('mobile-view-loc-observacion');
    if (observacionEl) observacionEl.textContent = loc.observacion || '-';

    const userEl = document.getElementById('mobile-view-loc-user');
    if (userEl) userEl.textContent = typeof window.formatRegisteredByUser === 'function' ? window.formatRegisteredByUser(loc.registered_by_name) : (loc.registered_by_name || 'Administrador');
    
    let dateStr = 'S/D';
    if (loc.created_at) {
      try {
        dateStr = new Date(loc.created_at).toLocaleString('es-PE', {
          day: '2-digit', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
      } catch (e) {
        dateStr = loc.created_at;
      }
    }
    const dateEl = document.getElementById('mobile-view-loc-date');
    if (dateEl) dateEl.textContent = dateStr;

    // Render Photos/Evidences
    const photosContainer = document.getElementById('mobile-view-loc-photos');
    if (photosContainer) {
      photosContainer.innerHTML = '';
      if (loc.photos) {
        try {
          const photosArr = JSON.parse(loc.photos);
          if (photosArr.length > 0) {
            photosArr.forEach((photoData) => {
              const src = photoData.startsWith('data:') ? photoData : '/api/media/' + loc.id + '/' + photosArr.indexOf(photoData);
              const isVideo = photoData.startsWith('data:video/') || photoData.includes('.mp4') || photoData.includes('.mov') || photoData.includes('.webm');
              
              const thumb = document.createElement('div');
              thumb.style.cssText = 'position:relative; width:55px; height:55px; border-radius:6px; border:1px solid var(--border); overflow:hidden; background:#000; display:flex; align-items:center; justify-content:center; cursor:pointer;';

              if (isVideo) {
                const video = document.createElement('video');
                video.src = src;
                video.style.cssText = 'width:100%; height:100%; object-fit:cover;';
                thumb.appendChild(video);
                
                const playIcon = document.createElement('div');
                playIcon.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:12px; background:rgba(0,0,0,0.35); pointer-events:none;';
                playIcon.innerHTML = '<i class="fa-solid fa-circle-play"></i>';
                thumb.appendChild(playIcon);
              } else {
                const img = document.createElement('img');
                img.src = src;
                img.style.cssText = 'width:100%; height:100%; object-fit:cover;';
                img.onerror = function() {
                  this.onerror = null;
                  this.outerHTML = '<div style="width:55px;height:55px;display:flex;align-items:center;justify-content:center;background:var(--bg-surface);border:1px solid var(--border);border-radius:6px;"><i class="fa-solid fa-film" style="color:var(--text-sub);font-size:16px;"></i></div>';
                };
                thumb.appendChild(img);
              }

              thumb.onclick = () => window.openImageOverlay(src, isVideo);
              photosContainer.appendChild(thumb);
            });
          } else {
            photosContainer.innerHTML = '<span style="color:var(--text-sub);font-size:11px;">Ninguna evidencia adjunta</span>';
          }
        } catch(e) {
          photosContainer.innerHTML = '<span style="color:var(--text-sub);font-size:11px;">Ninguna evidencia adjunta</span>';
        }
      } else {
        photosContainer.innerHTML = '<span style="color:var(--text-sub);font-size:11px;">Ninguna evidencia adjunta</span>';
      }
    }

    const canDeleteDetail = typeof window.userCan === 'function' && window.userCan('deleteRecord');
    const modalDeleteBtn = document.getElementById('mobile-view-loc-delete-btn');
    if (modalDeleteBtn) {
      modalDeleteBtn.style.display = canDeleteDetail ? 'inline-flex' : 'none';
      modalDeleteBtn.onclick = () => {
        window.deleteAdminLocation(loc.id);
        window.closeMobileRecordViewModal();
      };
    }

    const modal = document.getElementById('mobile-record-view-modal');
    if (modal) modal.style.display = 'flex';

    // Initialize map inside modal
    setTimeout(() => {
      if (!document.getElementById('mobile-view-map')) return;
      if (mobileViewMap) {
        mobileViewMap.remove();
        mobileViewMap = null;
      }

      mobileViewMap = L.map('mobile-view-map', {
        zoomControl: false,
        attributionControl: false
      }).setView([loc.latitude, loc.longitude], 17);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
      }).addTo(mobileViewMap);

      mobileViewMapLayers = L.layerGroup().addTo(mobileViewMap);

      if (typeof window.drawCercadoBoundaryOnMap === 'function') {
        window.drawCercadoBoundaryOnMap(mobileViewMap);
      }
      if (typeof window.drawSectorsOnMap === 'function') {
        window.drawSectorsOnMap(mobileViewMap);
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
          }).addTo(mobileViewMapLayers);

          let sumLat = 0; let sumLng = 0;
          coords.forEach(pt => {
            sumLat += pt[0];
            sumLng += pt[1];
          });
          const centroidLat = sumLat / coords.length;
          const centroidLng = sumLng / coords.length;

          L.circleMarker([centroidLat, centroidLng], {
            radius: 8,
            fillColor: '#ef4444',
            color: '#ffffff',
            weight: 2,
            dashArray: '2, 2',
            fillOpacity: 0.9
          }).addTo(mobileViewMapLayers);

          mobileViewMap.fitBounds(poly.getBounds());
        } catch (e) {
          L.marker([loc.latitude, loc.longitude]).addTo(mobileViewMapLayers);
        }
      } else {
        L.circleMarker([loc.latitude, loc.longitude], {
          radius: 9,
          fillColor: polyColor,
          color: '#ffffff',
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.95
        }).addTo(mobileViewMapLayers);
      }
    }, 200);
  };

  window.closeMobileRecordViewModal = function() {
    const modal = document.getElementById('mobile-record-view-modal');
    if (modal) modal.style.display = 'none';
    if (mobileViewMap) {
      mobileViewMap.remove();
      mobileViewMap = null;
    }
  };

  window.openImageOverlay = function(src, isVideo = false) {
    let overlay = document.getElementById('image-viewer-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'image-viewer-overlay';
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;';
      
      const closeBtn = document.createElement('button');
      closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i> Cerrar';
      closeBtn.style.cssText = 'position:absolute;top:20px;right:20px;background:rgba(255,255,255,0.1);color:#fff;border:1px solid rgba(255,255,255,0.2);padding:10px 16px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:6px;backdrop-filter:blur(5px);';
      closeBtn.onclick = () => {
        overlay.style.display = 'none';
        const v = document.getElementById('image-viewer-video');
        if (v) v.pause();
      };
      
      const imgContainer = document.createElement('div');
      imgContainer.id = 'image-viewer-container';
      imgContainer.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
      
      const img = document.createElement('img');
      img.id = 'image-viewer-img';
      img.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,0.5);';
      
      imgContainer.appendChild(img);
      overlay.appendChild(closeBtn);
      overlay.appendChild(imgContainer);
      document.body.appendChild(overlay);
    }
    
    const img = document.getElementById('image-viewer-img');
    let video = document.getElementById('image-viewer-video');
    const container = document.getElementById('image-viewer-container');
    
    if (isVideo) {
      img.style.display = 'none';
      if (!video) {
        video = document.createElement('video');
        video.id = 'image-viewer-video';
        video.controls = true;
        video.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,0.5);outline:none;';
        container.appendChild(video);
      }
      video.src = src;
      video.style.display = 'block';
      video.play();
    } else {
      if (video) {
        video.pause();
        video.style.display = 'none';
      }
      img.src = src;
      img.style.display = 'block';
    }
    
    overlay.style.display = 'flex';
  };
})();
