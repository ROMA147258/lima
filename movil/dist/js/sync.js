// Synchronization, Theme configuration, and Camera helper module
(function() {
  // Migrate URL if using old default script
  const newestUrl = 'https://script.google.com/macros/s/AKfycbzhu9H82syghwJmbJ5zLIXvB4ERBpLxpIHG0QCrFbz8FNV0LbO-Gyajm37xYq3sUUKxSg/exec';
  const currentSaved = localStorage.getItem('geolima_api_url');
  if (!currentSaved || 
      currentSaved.includes(':5173') ||
      (currentSaved.includes('script.google.com') && currentSaved !== newestUrl)) {
    localStorage.setItem('geolima_api_url', newestUrl);
  }

  window.takeNativePhoto = function(inputId, statusId) {
    const camInput = document.getElementById(inputId + '-camera');
    if (camInput) {
      camInput.click();
    }
  };

  // Initialize media lists
  window.registerMediaList = [];
  window.incidenciaMediaList = [];
  window.adminEditMediaList = [];
  window.estrategicosMediaList = [];
  window.cafecitoMediaList = [];

  window.processMediaFile = function(file) {
    return new Promise((resolve) => {
      if (file.size > 100 * 1024 * 1024) {
        alert(`El archivo ${file.name} supera el límite de 100MB y no será procesado.`);
        return resolve(null);
      }

      const reader = new FileReader();
      if (file.type.startsWith('video/')) {
        reader.onload = (e) => resolve({ type: 'video', data: e.target.result, name: file.name });
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      } else {
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width, height = img.height;
            const MAX = 800;
            if (width > height && width > MAX) { height *= MAX / width; width = MAX; }
            else if (height > MAX) { width *= MAX / height; height = MAX; }
            canvas.width = width; canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve({ type: 'image', data: canvas.toDataURL('image/jpeg', 0.6), name: file.name });
          };
          img.onerror = () => resolve(null);
          img.src = e.target.result;
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      }
    });
  };

  window.updatePhotoStatus = async function(cameraId, galleryId, statusId, prefix) {
    const camInput = document.getElementById(cameraId);
    const galInput = document.getElementById(galleryId);
    const statusEl = document.getElementById(statusId);
    
    let list;
    if (prefix === 'place-photos') list = window.registerMediaList;
    else if (prefix === 'incidencia-loc-photos') list = window.incidenciaMediaList;
    else if (prefix === 'admin-modal-loc-photos') list = window.adminEditMediaList;
    else if (prefix === 'estrategicos-loc-photos') list = window.estrategicosMediaList;
    else if (prefix === 'cafecito-loc-photos') list = window.cafecitoMediaList;
    else return;

    const filesToProcess = [];
    if (camInput && camInput.files) {
      for (let i = 0; i < camInput.files.length; i++) {
        filesToProcess.push(camInput.files[i]);
      }
      camInput.value = '';
    }
    if (galInput && galInput.files) {
      for (let i = 0; i < galInput.files.length; i++) {
        filesToProcess.push(galInput.files[i]);
      }
      galInput.value = '';
    }

    if (filesToProcess.length > 0) {
      if (statusEl) statusEl.textContent = 'Procesando archivo(s)...';
      for (const file of filesToProcess) {
        const res = await window.processMediaFile(file);
        if (res && res.data) {
          list.push(res.data);
        }
      }
    }

    window.renderMediaPreviews(prefix);
  };

  window.renderMediaPreviews = function(prefix) {
    const previewEl = document.getElementById(prefix + '-preview');
    const statusEl = document.getElementById(prefix + '-status');
    if (!previewEl) return;

    let list;
    if (prefix === 'place-photos') list = window.registerMediaList;
    else if (prefix === 'incidencia-loc-photos') list = window.incidenciaMediaList;
    else if (prefix === 'admin-modal-loc-photos') list = window.adminEditMediaList;
    else if (prefix === 'estrategicos-loc-photos') list = window.estrategicosMediaList;
    else if (prefix === 'cafecito-loc-photos') list = window.cafecitoMediaList;
    else return;

    previewEl.innerHTML = '';
    
    if (statusEl) {
      statusEl.textContent = list.length > 0 ? `${list.length} evidencia(s) seleccionada(s)` : 'Ninguna foto seleccionada';
    }

    list.forEach((data, index) => {
      const isVideo = data.startsWith('data:video/') || data.includes('.mp4') || data.includes('.mov') || data.includes('.webm');
      
      const thumb = document.createElement('div');
      thumb.style.cssText = 'position:relative; width:65px; height:65px; border-radius:6px; border:1px solid var(--border); overflow:hidden; background:#000; display:flex; align-items:center; justify-content:center;';

      if (isVideo) {
        const video = document.createElement('video');
        video.src = data;
        video.style.cssText = 'width:100%; height:100%; object-fit:cover;';
        thumb.appendChild(video);
        
        const playIcon = document.createElement('div');
        playIcon.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:12px; background:rgba(0,0,0,0.2); pointer-events:none;';
        playIcon.innerHTML = '<i class="fa-solid fa-circle-play"></i>';
        thumb.appendChild(playIcon);
      } else {
        const img = document.createElement('img');
        img.src = data;
        img.style.cssText = 'width:100%; height:100%; object-fit:cover;';
        thumb.appendChild(img);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.style.cssText = 'position:absolute; top:2px; right:2px; width:18px; height:18px; border-radius:50%; background:rgba(239,68,68,0.85); border:none; color:#fff; font-size:10px; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 2px 4px rgba(0,0,0,0.3);';
      delBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
      delBtn.onclick = (e) => {
        e.stopPropagation();
        list.splice(index, 1);
        window.renderMediaPreviews(prefix);
      };
      
      thumb.appendChild(delBtn);
      
      thumb.onclick = () => {
        if (typeof window.openImageOverlay === 'function') {
          window.openImageOverlay(data, isVideo);
        }
      };
      
      previewEl.appendChild(thumb);
    });
  };

  window.getPhotosBase64 = async function(prefix) {
    if (prefix === 'place-photos') {
      return JSON.stringify(window.registerMediaList || []);
    }
    if (prefix === 'incidencia-loc-photos') {
      return JSON.stringify(window.incidenciaMediaList || []);
    }
    if (prefix === 'admin-modal-loc-photos') {
      return JSON.stringify(window.adminEditMediaList || []);
    }
    if (prefix === 'estrategicos-loc-photos') {
      return JSON.stringify(window.estrategicosMediaList || []);
    }
    if (prefix === 'cafecito-loc-photos') {
      return JSON.stringify(window.cafecitoMediaList || []);
    }
    return '';
  };

  window.openSyncModal = function() {
    const isMobileDevice = window.location.origin.includes('localhost') || window.location.origin.includes('capacitor') || window.location.origin.includes('file:');
    const defaultOrigin = window.location.origin.includes('geolima-campo.loca.lt') ? 'https://geolima.loca.lt' : window.location.origin;
    
    // Restrict Server URL visibility to SUPERADMIN only
    const isSuper = window.user && window.user.role && window.user.role.toUpperCase() === 'SUPERADMIN';
    const serverGroup = document.getElementById('sync-server-url-group');
    if (serverGroup) {
      serverGroup.style.display = isSuper ? 'block' : 'none';
    }

    const syncServerUrl = document.getElementById('sync-server-url');
    if (syncServerUrl) {
      const savedUrl = localStorage.getItem('geolima_api_url');
      if (savedUrl && !savedUrl.includes(':5173')) {
        syncServerUrl.value = savedUrl;
      } else {
        syncServerUrl.value = 'https://script.google.com/macros/s/AKfycbzhu9H82syghwJmbJ5zLIXvB4ERBpLxpIHG0QCrFbz8FNV0LbO-Gyajm37xYq3sUUKxSg/exec';
      }
    }
    const syncLastTime = document.getElementById('sync-last-time');
    if (syncLastTime) {
      syncLastTime.textContent = localStorage.getItem('geolima_last_sync') || 'Nunca';
    }
    
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const localOnly = all.filter(r => r.needs_upload).length;
    const syncLocalCount = document.getElementById('sync-local-count');
    if (syncLocalCount) {
      syncLocalCount.textContent = localOnly;
    }
    
    const syncStatusArea = document.getElementById('sync-status-area');
    if (syncStatusArea) syncStatusArea.style.display = 'none';
    const syncModal = document.getElementById('sync-modal');
    if (syncModal) syncModal.style.display = 'flex';
  };

  window.closeSyncModal = function() {
    const syncModal = document.getElementById('sync-modal');
    if (syncModal) syncModal.style.display = 'none';
  };

  window.doSincronizacion = async function(silent = false) {
    const defaultOrigin = window.location.origin.includes('geolima-campo.loca.lt') ? 'https://geolima.loca.lt' : window.location.origin;
    const defaultGoogleScript = 'https://script.google.com/macros/s/AKfycbzhu9H82syghwJmbJ5zLIXvB4ERBpLxpIHG0QCrFbz8FNV0LbO-Gyajm37xYq3sUUKxSg/exec';
    
    let apiBase = localStorage.getItem('geolima_api_url');
    if (!apiBase || apiBase.includes(':5173') || apiBase.includes('localhost:5173')) {
      apiBase = defaultGoogleScript;
    }
    
    if (apiBase.endsWith('/')) {
      apiBase = apiBase.slice(0, -1);
    }

    let networkErrorOccurred = false;
    const getRemoteId = (localId) => {
      if (!localId) return '';
      const str = String(localId);
      if (str.startsWith('loc_') || str.startsWith('incid_') || str.startsWith('estr_') || str.startsWith('caf_')) {
        return str;
      }
      const parts = str.split('_');
      if (parts.length > 1) {
        return parts[parts.length - 1];
      }
      return str;
    };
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
    const parseToIsoString = (dateStr) => {
      if (!dateStr) return new Date().toISOString();
      const str = String(dateStr).trim();
      const parsed = Date.parse(str);
      if (!isNaN(parsed)) {
        return new Date(parsed).toISOString();
      }
      const cleaned = cleanDateStr(str);
      const cleanedParsed = Date.parse(cleaned);
      if (!isNaN(cleanedParsed)) {
        let timePart = '';
        if (str.includes(' ')) {
          const split = str.split(' ');
          if (split[1]) {
            const timeCleaned = cleanTimeStr(split[1]);
            if (timeCleaned) timePart = 'T' + timeCleaned + ':00.000Z';
          }
        } else if (str.includes('T')) {
          const split = str.split('T');
          if (split[1]) {
            const timeCleaned = cleanTimeStr(split[1]);
            if (timeCleaned) timePart = 'T' + timeCleaned + ':00.000Z';
          }
        }
        if (timePart) {
          const fullIso = cleaned + timePart;
          const fullParsed = Date.parse(fullIso);
          if (!isNaN(fullParsed)) {
            return new Date(fullParsed).toISOString();
          }
        }
        return new Date(cleanedParsed).toISOString();
      }
      return new Date().toISOString();
    };
    const originalFetch = window.fetch;
    const fetch = async (url, options = {}) => {
      const isCapacitor = typeof window.Capacitor !== 'undefined' && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      const method = (options.method || 'GET').toUpperCase();
      
      const headers = { ...options.headers };
      if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
        if (!headers['Content-Type'] && !headers['content-type']) {
          const isGoogleSheets = url.includes('script.google.com');
          headers['Content-Type'] = isGoogleSheets ? 'text/plain' : 'application/json';
        }
      }

      const timeoutMs = 15000;

      if (isCapacitor) {
        try {
          const capOptions = {
            url: url,
            method: method,
            headers: headers,
            connectTimeout: timeoutMs,
            readTimeout: timeoutMs
          };
          
          if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
            if (options.body) {
              try {
                capOptions.data = JSON.parse(options.body);
              } catch (e) {
                capOptions.data = options.body;
              }
            }
          }
          
          const requestPromise = window.Capacitor.Plugins.CapacitorHttp.request(capOptions);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout de red (15s)')), timeoutMs)
          );
          
          const response = await Promise.race([requestPromise, timeoutPromise]);
          
          return {
            ok: response.status >= 200 && response.status < 300,
            status: response.status,
            statusText: String(response.status),
            text: async () => {
              if (response.data === undefined || response.data === null) return '';
              return typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
            },
            json: async () => {
              if (response.data === undefined || response.data === null) return {};
              return typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
            }
          };
        } catch (err) {
          console.error('CapacitorHttp native request failed in sync:', err);
          networkErrorOccurred = true;
          throw err;
        }
      } else {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await originalFetch(url, { ...options, headers, signal: controller.signal });
          clearTimeout(id);
          if (!res.ok) {
            networkErrorOccurred = true;
          }
          return res;
        } catch (err) {
          clearTimeout(id);
          networkErrorOccurred = true;
          if (err.name === 'AbortError') {
            throw new Error('Timeout de red (15s)');
          }
          throw err;
        }
      }
    };
    
    const syncModal = document.getElementById('sync-modal');
    const isModalOpen = syncModal && syncModal.style.display === 'flex';
    
    const statusArea = document.getElementById('sync-status-area');
    const statusMsg = document.getElementById('sync-status-msg');
    
    if (isModalOpen || !silent) {
      if (statusArea) {
        statusArea.style.display = 'block';
        statusArea.style.background = 'rgba(37,99,235,0.1)';
        statusArea.style.color = '#60a5fa';
      }
      if (statusMsg) statusMsg.textContent = 'Conectando con el servidor...';
    }

    if (!window.user) {
      if (isModalOpen || !silent) {
        if (statusArea) {
          statusArea.style.background = 'rgba(244,63,94,0.1)';
          statusArea.style.color = '#f87171';
        }
        if (statusMsg) statusMsg.textContent = 'Error: Debes iniciar sesión primero';
      }
      return;
    }
    const password = localStorage.getItem('gs_password');
    if (!password) {
      if (isModalOpen || !silent) {
        if (statusArea) {
          statusArea.style.background = 'rgba(244,63,94,0.1)';
          statusArea.style.color = '#f87171';
        }
        if (statusMsg) statusMsg.textContent = 'Error: Inicia sesión nuevamente para sincronizar';
      }
      return;
    }

    const isGoogleSheets = apiBase.includes('script.google.com');

    if (isGoogleSheets) {
      if (isModalOpen || !silent) {
        if (statusMsg) statusMsg.textContent = 'Conectando directamente con Google Sheets...';
      }

      // ==========================================
      // PART 1: LOCATIONS / PREDIOS SYNC
      // ==========================================
      // A. Process Pending Deletions
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Procesando eliminaciones de predios en Google Sheets...';
        }
        const deletedIds = JSON.parse(localStorage.getItem('geolima_deleted_ids') || '[]');
        const remainingDeletes = [];
        for (const delId of deletedIds) {
          try {
            const delRes = await fetch(apiBase, {
              method: 'POST',
              body: JSON.stringify({ action: 'DELETE', payload: { id: getRemoteId(delId) }, user: window.user ? window.user.name : 'Desconocido' })
            });
            if (delRes.ok) {
              const delData = await delRes.json();
              if (delData.status !== 'success') remainingDeletes.push(delId);
            } else {
              remainingDeletes.push(delId);
            }
          } catch(e) {
            remainingDeletes.push(delId);
          }
        }
        localStorage.setItem('geolima_deleted_ids', JSON.stringify(remainingDeletes));
      } catch(e) {
        console.error('Error en eliminaciones de predios en Sheets:', e);
      }

      // B. Upload Local Modifications
      const uploadedIdsInThisSession = new Set();
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Subiendo predios locales a Google Sheets...';
        }
        const localRecords = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
        for (let i = 0; i < localRecords.length; i++) {
          const rec = localRecords[i];
          if (rec.needs_upload) {
            try {
              let finalDesc = rec.description || '';
              const payload = {
                id: getRemoteId(rec.id),
                name: rec.name,
                type: rec.type,
                latitude: rec.latitude,
                longitude: rec.longitude,
                address: rec.address,
                floors: rec.floors || 1,
                description: finalDesc,
                polygon: rec.polygon || '',
                photos_count: (() => { try { return rec.photos ? JSON.parse(rec.photos).length : 0; } catch(e) { return 0; } })(),
                registered_by_name: rec.registered_by_name || (window.user ? (window.user.name + ' (' + (window.user.username || window.user.email) + ')') : 'Administrador'),
                created_at: rec.created_at || new Date().toISOString(),
                casa_titular: rec.casa_titular || '',
                casa_residents: rec.casa_residents || '',
                casa_count: parseInt(rec.casa_count) || 0,
                casa_status: rec.casa_status || '',
                sector: rec.sector || '',
                zona: rec.zona || '',
                gravedad: rec.gravedad || '',
                fuente: rec.fuente || '',
                propuesta_inicial: rec.propuesta_inicial || '',
                observacion: rec.observacion || '',
                alcance: rec.alcance || '',
                celular: rec.celular || '',
                organizacion: rec.organizacion || '',
                lugar: rec.lugar || '',
                contacto: rec.contacto || '',
                form_category: rec.form_category || 'Incidencia de Campo'
              };

              const uploadRes = await fetch(apiBase, {
                method: 'POST',
                body: JSON.stringify({ action: 'CREATE', payload: payload, user: window.user ? window.user.name : 'Desconocido' })
              });

              if (uploadRes.ok) {
                const resData = await uploadRes.json();
                if (resData.status === 'success') {
                  rec.needs_upload = false;
                  if (resData.id) {
                    const cat = rec.form_category || 'Incidencia de Campo';
                    rec.id = cat + '_' + resData.id;
                  }
                  uploadedIdsInThisSession.add(rec.id);
                }
              }
            } catch(e) {
              console.error('Fallo al subir predio individual:', e);
            }
          }
        }
        localStorage.setItem(window.STORAGE_KEY, JSON.stringify(localRecords));
      } catch(e) {
        console.error('Error en subida de predios a Sheets:', e);
      }

      // C. Download Remote Locations
      let downloadSuccess = false;
      let freshRemoteLocs = [];
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Descargando predios desde Google Sheets...';
        }
        const freshRemoteLocsRes = await fetch(apiBase);
        if (freshRemoteLocsRes.ok) {
          const freshRemoteLocsText = await freshRemoteLocsRes.text();
          if (!freshRemoteLocsText.trim().startsWith('<') && !freshRemoteLocsText.trim().toLowerCase().startsWith('<!doctype')) {
            freshRemoteLocs = JSON.parse(freshRemoteLocsText);
            downloadSuccess = true;
          }
        }
      } catch(err) {
        console.warn('Fallo al descargar predios de Google Sheets:', err.message);
      }

      // D. Merge downloaded locations into local storage
      if (downloadSuccess && freshRemoteLocs && Array.isArray(freshRemoteLocs)) {
        try {
          const mergedRecords = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
           const localMap = new Map(mergedRecords.map(l => [String(l.id), l]));

          const remoteIds = new Set(freshRemoteLocs.map(rem => {
            const cat = rem["form_category"] || 'Incidencia de Campo';
            const id = rem["ID"] || rem["id"] || '';
            return id ? (cat + '_' + id) : '';
          }).filter(Boolean));

          freshRemoteLocs.forEach(rem => {
            const id = rem["ID"] || rem["id"];
            if (!id) return;

            const formCategory = rem["form_category"] || 'Incidencia de Campo';
            const localId = formCategory + '_' + id;

            // Si el ID está en la lista de eliminaciones locales pendientes, no lo volvemos a importar del servidor
            const deletedIdsSet = new Set(JSON.parse(localStorage.getItem('geolima_deleted_ids') || '[]'));
            if (deletedIdsSet.has(String(localId)) || deletedIdsSet.has(String(id))) {
              return;
            }

            const sector = rem["Sector"] || rem["sector"] || '';
            const zona = rem["Zona"] || rem["zona"] || '';
            const address = rem["Dirección"] || rem["dirección"] || '';
            const parsedLat = parseFloat(rem["Latitud"] || rem["latitude"]) || 0;
            const parsedLng = parseFloat(rem["Longitud"] || rem["longitude"]) || 0;
            const registered_by_name = rem["Usuario Registrador"] || rem["Registrado Por"] || rem["registrado_por"] || 'Servidor';
            const created_at = parseToIsoString(rem["Fecha Creación"] || rem["fecha_creacion"] || rem["created_at"]);

            let type = 'OTRO';
            let displayDesc = '';
            let titular = '';
            let residents = '';
            let count = 0;
            let status = '';
            let gravedad = '';
            let fuente = '';
            let propuesta_inicial = '';
            let observacion = '';
            let alcance = '';
            let celular = '';
            let organizacion = '';
            let lugar = '';
            let contacto = '';
            let polygon = '';

            if (formCategory === 'Identificación de actores vecinales') {
              alcance = rem["Alcance"] || '';
              celular = rem["Celular"] || '';
              organizacion = rem["Organización"] || '';
              displayDesc = rem["Detalles"] || '';
            } else if (formCategory === 'Lugares estratégicos') {
              lugar = rem["Lugar"] || '';
              displayDesc = rem["Descripción"] || '';
              contacto = rem["Contacto"] || '';
              observacion = rem["Observación"] || '';
            } else if (formCategory === 'Lonche de cafecito' || formCategory === 'Lonche de Cafecito') {
              displayDesc = rem["Problema"] || '';
              type = rem["Categoría"] || 'Vecinal';
              gravedad = rem["Gravedad"] || '';
              fuente = rem["Fuente"] || '';
              propuesta_inicial = rem["Propuesta Inicial"] || '';
              observacion = rem["Observación"] || '';
            } else {
              // Incidencia de Campo
              displayDesc = rem["Problema"] || '';
              type = rem["Categoría"] || 'OTRO';
              gravedad = rem["Gravedad"] || '';
              fuente = rem["Fuente"] || '';
              propuesta_inicial = rem["Propuesta Inicial"] || '';
              observacion = rem["Observación"] || '';
              polygon = rem["Polígono"] || '';
              titular = rem["Titular Casa"] || '';
              residents = rem["Residentes Casa"] || '';
              count = parseInt(rem["Nro Habitantes Casa"]) || 0;
              status = rem["Estado Casa"] || '';
            }

            const localObj = localMap.get(String(localId));
            if (localObj && localObj.needs_upload) return;

            const parsedFloors = 1;

            if (localObj) {
              localObj.name = rem["Nombre"] || rem["nombre"] || localObj.name;
              localObj.address = address;
              localObj.type = type;
              localObj.latitude = parsedLat;
              localObj.longitude = parsedLng;
              localObj.floors = parsedFloors;
              localObj.description = displayDesc;
              localObj.polygon = polygon;
              localObj.casa_titular = titular;
              localObj.casa_residents = residents;
              localObj.casa_count = count;
              localObj.casa_status = status;
              localObj.sector = sector;
              localObj.zona = zona;
              localObj.gravedad = gravedad;
              localObj.fuente = fuente;
              localObj.propuesta_inicial = propuesta_inicial;
              localObj.observacion = observacion;
              localObj.alcance = alcance;
              localObj.celular = celular;
              localObj.organizacion = organizacion;
              localObj.lugar = lugar;
              localObj.contacto = contacto;
              localObj.form_category = formCategory;
              localObj.registered_by_name = registered_by_name;
              localObj.created_at = created_at;
            } else {
              mergedRecords.push({
                id: String(localId),
                name: rem["Nombre"] || rem["nombre"] || (formCategory.startsWith('Lonche') ? ('Lonche de cafecito - ' + (address || 'S/D')) : 'Sin nombre'),
                type: type,
                latitude: parsedLat,
                longitude: parsedLng,
                address: address,
                floors: parsedFloors,
                description: displayDesc,
                polygon: polygon,
                photos: '',
                casa_titular: titular,
                casa_residents: residents,
                casa_count: count,
                casa_status: status,
                sector: sector,
                zona: zona,
                gravedad: gravedad,
                fuente: fuente,
                propuesta_inicial: propuesta_inicial,
                observacion: observacion,
                alcance: alcance,
                celular: celular,
                organizacion: organizacion,
                lugar: lugar,
                contacto: contacto,
                form_category: formCategory,
                registered_by_name: registered_by_name,
                registered_by_id: 'u1',
                created_at: created_at,
                needs_upload: false
              });
            }
          });
          const finalMerged = mergedRecords.filter(rec => {
            if (rec.needs_upload) return true;
            if (remoteIds.has(String(rec.id))) return true;
            if (uploadedIdsInThisSession.has(String(rec.id))) return true;
            const recTime = rec.updated_at || rec.created_at;
            if (recTime) {
              const ageMs = Date.now() - Date.parse(recTime);
              if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
                return true;
              }
            }
            return false;
          });
          localStorage.setItem(window.STORAGE_KEY, JSON.stringify(finalMerged));
        } catch(e) {
          console.error('Error al combinar predios:', e);
        }
      }

      // ==========================================
      // PART 2: AGENDA EVENTS SYNC
      // ==========================================
      // A. Process Pending Deletions
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Procesando eliminaciones de agenda en Google Sheets...';
        }
        const deletedEvtIds = JSON.parse(localStorage.getItem('geolima_deleted_events') || '[]');
        const remainingEvtDeletes = [];
        for (const delId of deletedEvtIds) {
          try {
            const delRes = await fetch(apiBase, {
              method: 'POST',
              body: JSON.stringify({ action: 'DELETE_EVENT', payload: { id: delId }, user: window.user ? window.user.name : 'Desconocido' })
            });
            if (delRes.ok) {
              const delData = await delRes.json();
              if (delData.status !== 'success') remainingEvtDeletes.push(delId);
            } else {
              remainingEvtDeletes.push(delId);
            }
          } catch(e) {
            remainingEvtDeletes.push(delId);
          }
        }
        localStorage.setItem('geolima_deleted_events', JSON.stringify(remainingEvtDeletes));
      } catch(e) {
        console.error('Error en eliminaciones de agenda en Sheets:', e);
      }

      // B. Upload Local Modifications
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Subiendo eventos de agenda a Google Sheets...';
        }
        const localEvents = JSON.parse(localStorage.getItem('geolima_agenda') || '[]');
        for (let i = 0; i < localEvents.length; i++) {
          const ev = localEvents[i];
          if (ev.needs_upload) {
            try {
              const payload = {
                id: ev.id,
                title: ev.title,
                date: ev.date,
                startTime: ev.startTime,
                endTime: ev.endTime,
                responsible: ev.responsible || '',
                location: ev.location || '',
                description: ev.description || '',
                involucrados: Array.isArray(ev.involucrados) ? ev.involucrados.join(',') : (ev.involucrados || ''),
                registered_by_name: window.user ? window.user.name : 'Administrador',
                created_at: new Date().toISOString()
              };

              const uploadRes = await fetch(apiBase, {
                method: 'POST',
                body: JSON.stringify({ action: 'CREATE_EVENT', payload: payload, user: window.user ? window.user.name : 'Desconocido' })
              });

              if (uploadRes.ok) {
                const resData = await uploadRes.json();
                if (resData.status === 'success') {
                  ev.needs_upload = false;
                  if (resData.id) {
                    ev.id = String(resData.id);
                  }
                }
              }
            } catch(e) {
              console.error('Fallo al subir evento individual:', e);
            }
          }
        }
        localStorage.setItem('geolima_agenda', JSON.stringify(localEvents));
      } catch(e) {
        console.error('Error en subida de agenda a Sheets:', e);
      }

      // C. Download Remote Events
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Descargando eventos de agenda desde Google Sheets...';
        }
        const freshEventsRes = await fetch(`${apiBase}?action=GET_EVENTS`);
        if (freshEventsRes.ok) {
          const freshEventsText = await freshEventsRes.text();
          if (!freshEventsText.trim().startsWith('<') && !freshEventsText.trim().toLowerCase().startsWith('<!doctype')) {
            const freshEventsRaw = JSON.parse(freshEventsText);
            const freshEvents = freshEventsRaw.map(evt => {
              const cleaned = {};
              for (const key in evt) {
                cleaned[key.trim()] = evt[key];
              }
              return cleaned;
            });
            const localEvents = JSON.parse(localStorage.getItem('geolima_agenda') || '[]');
            const localMap = new Map(localEvents.map(e => [String(e.id).trim(), e]));
            const remoteEvtIds = new Set(freshEvents.map(rem => String(rem["ID"] || rem["id"] || '').trim()).filter(Boolean));

            freshEvents.forEach(rem => {
              const id = String(rem["ID"] || rem["id"] || '').trim();
              if (!id) return;
              const localObj = localMap.get(id);
              if (localObj && localObj.needs_upload) return;

              const parsedInvolucrados = rem["Involucrados"] ? String(rem["Involucrados"]).split(',').map(s => s.trim()).filter(Boolean) : [];

              const ev_created_at = parseToIsoString(rem["Fecha Creación"] || rem["fecha_creacion"] || rem["created_at"]);
              if (localObj) {
                localObj.title = rem["Título"] || rem["title"] || localObj.title;
                localObj.date = cleanDateStr(rem["Fecha"] || rem["date"] || localObj.date);
                localObj.startTime = cleanTimeStr(rem["Hora Inicio"] || rem["startTime"] || localObj.startTime);
                localObj.endTime = cleanTimeStr(rem["Hora Fin"] || rem["endTime"] || localObj.endTime);
                localObj.responsible = rem["Responsable"] || rem["responsible"] || localObj.responsible;
                localObj.location = rem["Lugar"] || rem["location"] || localObj.location;
                localObj.description = rem["Descripción"] || rem["description"] || localObj.description;
                localObj.involucrados = parsedInvolucrados;
                localObj.created_at = ev_created_at;
              } else {
                localEvents.push({
                  id: id,
                  title: rem["Título"] || rem["title"] || '',
                  date: cleanDateStr(rem["Fecha"] || rem["date"] || ''),
                  startTime: cleanTimeStr(rem["Hora Inicio"] || rem["startTime"] || ''),
                  endTime: cleanTimeStr(rem["Hora Fin"] || rem["endTime"] || ''),
                  responsible: rem["Responsable"] || rem["responsible"] || '',
                  location: rem["Lugar"] || rem["location"] || '',
                  description: rem["Descripción"] || rem["description"] || '',
                  involucrados: parsedInvolucrados,
                  created_at: ev_created_at,
                  needs_upload: false
                });
              }
            });
            const finalMergedEvents = localEvents.filter(e => {
              if (e.needs_upload) return true;
              if (remoteEvtIds.has(String(e.id).trim())) return true;
              const evTime = e.created_at;
              if (evTime) {
                const ageMs = Date.now() - Date.parse(evTime);
                if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
                  return true;
                }
              }
              return false;
            });
            localStorage.setItem('geolima_agenda', JSON.stringify(finalMergedEvents));
          }
        }
      } catch(err) {
        console.warn('Fallo al descargar agenda de Google Sheets:', err.message);
      }

      // ==========================================
      // PART 3: USERS / CUENTAS SYNC
      // ==========================================
      // A. Process Pending Deletions
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Procesando eliminaciones de usuarios en Google Sheets...';
        }
        const deletedUserIds = JSON.parse(localStorage.getItem('geolima_deleted_users') || '[]');
        const remainingUserDeletes = [];
        for (const delId of deletedUserIds) {
          try {
            const delRes = await fetch(apiBase, {
              method: 'POST',
              body: JSON.stringify({ action: 'DELETE_USER', payload: { id: delId }, user: window.user ? window.user.name : 'Desconocido' })
            });
            if (delRes.ok) {
              const delData = await delRes.json();
              if (delData.status !== 'success') remainingUserDeletes.push(delId);
            } else {
              remainingUserDeletes.push(delId);
            }
          } catch(e) {
            remainingUserDeletes.push(delId);
          }
        }
        localStorage.setItem('geolima_deleted_users', JSON.stringify(remainingUserDeletes));
      } catch(e) {
        console.error('Error en eliminaciones de usuarios en Sheets:', e);
      }

      // B. Upload Local Modifications
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Subiendo usuarios locales a Google Sheets...';
        }
        const localUsers = JSON.parse(localStorage.getItem('geolima_users') || '[]');
        for (let i = 0; i < localUsers.length; i++) {
          const u = localUsers[i];
          if (u.needs_upload) {
            try {
              const payload = {
                id: u.id,
                name: u.name,
                username: u.username || u.email,
                password: u.password,
                role: u.role,
                created_at: new Date().toISOString()
              };

              const uploadRes = await fetch(apiBase, {
                method: 'POST',
                body: JSON.stringify({ action: 'CREATE_USER', payload: payload, user: window.user ? window.user.name : 'Desconocido' })
              });

              if (uploadRes.ok) {
                const resData = await uploadRes.json();
                if (resData.status === 'success') {
                  u.needs_upload = false;
                  if (resData.id) {
                    u.id = String(resData.id);
                  }
                  u.created_at = u.created_at || new Date().toISOString();
                }
              }
            } catch(e) {
              console.error('Fallo al subir usuario individual:', e);
            }
          }
        }
        localStorage.setItem('geolima_users', JSON.stringify(localUsers));
        window.LOCAL_USERS = localUsers;
      } catch(e) {
        console.error('Error en subida de usuarios a Sheets:', e);
      }

      // C. Download Remote Users
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Descargando usuarios desde Google Sheets...';
        }
        const freshUsersRes = await fetch(`${apiBase}?action=GET_USERS`);
        if (freshUsersRes.ok) {
          const freshUsersText = await freshUsersRes.text();
          if (!freshUsersText.trim().startsWith('<') && !freshUsersText.trim().toLowerCase().startsWith('<!doctype')) {
            const freshUsersRaw = JSON.parse(freshUsersText);
            const freshUsers = freshUsersRaw.map(u => {
              const cleaned = {};
              for (const key in u) {
                cleaned[key.trim()] = u[key];
              }
              return cleaned;
            });
            const localUsers = JSON.parse(localStorage.getItem('geolima_users') || '[]');
            const localMap = new Map(localUsers.map(u => [String(u.id), u]));
            const remoteUserIds = new Set(freshUsers.map(rem => String(rem["ID"] || rem["id"] || '')).filter(Boolean));

            freshUsers.forEach(rem => {
              const id = rem["ID"] || rem["id"];
              if (!id) return;
              const localObj = localMap.get(String(id));
              if (localObj && localObj.needs_upload) return;

              const user_created_at = parseToIsoString(rem["Fecha Creación"] || rem["fecha_creacion"] || rem["created_at"]);
              if (localObj) {
                if (localObj.username === 'superadmin' || String(id) === 'u1') {
                  return;
                }
                localObj.name = rem["Nombre"] || rem["name"] || localObj.name;
                localObj.username = rem["Usuario"] || rem["username"] || localObj.username || rem["Email"] || rem["email"] || '';
                localObj.password = rem["Contraseña"] || rem["password"] || localObj.password;
                localObj.role = rem["Rol"] || rem["role"] || localObj.role;
                localObj.created_at = user_created_at;
              } else {
                localUsers.push({
                  id: String(id),
                  name: rem["Nombre"] || rem["name"] || '',
                  username: rem["Usuario"] || rem["username"] || rem["Email"] || rem["email"] || '',
                  password: rem["Contraseña"] || rem["password"] || '',
                  role: rem["Rol"] || rem["role"] || 'CAMPAÑA',
                  created_at: user_created_at,
                  needs_upload: false
                });
              }
            });
            const defaultIds = ['u1', 'u2', 'u3', 'u4'];
            const finalMergedUsers = localUsers.filter(u => {
              if (u.needs_upload) return true;
              if (remoteUserIds.has(String(u.id))) return true;
              if (defaultIds.includes(String(u.id))) return true;
              const uTime = u.created_at;
              if (uTime) {
                const ageMs = Date.now() - Date.parse(uTime);
                if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
                  return true;
                }
              }
              return false;
            });
            localStorage.setItem('geolima_users', JSON.stringify(finalMergedUsers));
            window.LOCAL_USERS = finalMergedUsers;
          }
        }
      } catch(err) {
        console.warn('Fallo al descargar usuarios de Google Sheets:', err.message);
      }

      // Finalize Sync State Presentation
      const nowStr = new Date().toLocaleString();
      if (!networkErrorOccurred) {
        localStorage.setItem('geolima_last_sync', nowStr);
      }
      
      const allDone = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
      const localOnlyDone = allDone.filter(r => r.needs_upload).length;

      if (isModalOpen || !silent) {
        const syncLastTime = document.getElementById('sync-last-time');
        if (syncLastTime) syncLastTime.textContent = localStorage.getItem('geolima_last_sync') || 'Nunca';
        const syncLocalCount = document.getElementById('sync-local-count');
        if (syncLocalCount) syncLocalCount.textContent = localOnlyDone;
        
        if (networkErrorOccurred) {
          if (statusArea) {
            statusArea.style.background = 'rgba(244,63,94,0.1)';
            statusArea.style.color = '#f87171';
          }
          if (statusMsg) statusMsg.textContent = 'Error: Falló la conexión con Google Sheets (Failed to fetch).';
          window.showToast('Error de conexión con Google Sheets', 'rose');
        } else {
          if (statusArea) {
            statusArea.style.background = 'rgba(16,185,129,0.1)';
            statusArea.style.color = '#34d399';
          }
          if (statusMsg) statusMsg.textContent = '¡Sincronización con Google Sheets completada!';
          window.showToast('Sincronización exitosa con Sheets');
        }
      }

      if (typeof window.renderMobileMapLocations === 'function') window.renderMobileMapLocations();
      if (typeof window.renderAdminRecordsList === 'function') window.renderAdminRecordsList();
      if (typeof window.loadAdminDashboard === 'function') window.loadAdminDashboard();
      if (typeof window.loadHistory === 'function') window.loadHistory();
      if (typeof window.renderAgendaList === 'function') window.renderAgendaList();
      if (typeof window.renderAdminUsersList === 'function') window.renderAdminUsersList();

      return;
    }

    try {
      if (isModalOpen || !silent) {
        if (statusMsg) statusMsg.textContent = 'Iniciando sesión en el servidor...';
      }
      const loginRes = await fetch(`${apiBase}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: window.user.email, password: password })
      });

      if (!loginRes.ok) {
        throw new Error('Credenciales inválidas en el servidor remoto');
      }
      const loginData = await loginRes.json();
      const token = loginData.token;

      // 1. Sync Users
      if (isModalOpen || !silent) {
        if (statusMsg) statusMsg.textContent = 'Actualizando cuentas de usuarios...';
      }
      const usersRes = await fetch(`${apiBase}/api/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (usersRes.ok) {
        const remoteUsers = await usersRes.json();
        if (Array.isArray(remoteUsers) && remoteUsers.length > 0) {
          const localUsers = JSON.parse(localStorage.getItem('geolima_users') || '[]');
          const defaultIds = ['u1', 'u2', 'u3', 'u4'];
          
          // Keep default users and locally created users that are not yet uploaded
          const mergedUsers = localUsers.filter(u => {
            if (defaultIds.includes(String(u.id))) return true;
            if (u.needs_upload) return true;
            const uTime = u.created_at;
            if (uTime) {
              const ageMs = Date.now() - Date.parse(uTime);
              if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
                return true;
              }
            }
            return false;
          });
          
          // Add remote users if they don't overwrite default users by ID
          remoteUsers.forEach(rem => {
            const remId = String(rem.id || rem._id || '');
            if (!remId || defaultIds.includes(remId)) return;
            
            const existsIdx = mergedUsers.findIndex(u => String(u.id) === remId);
            const formattedUser = {
              id: remId,
              name: rem.name || '',
              username: rem.username || rem.email || '',
              email: rem.email || rem.username || '',
              password: rem.password || '',
              role: rem.role || 'CAMPAÑA',
              needs_upload: false
            };
            
            if (existsIdx !== -1) {
              // Update existing remote user
              mergedUsers[existsIdx] = formattedUser;
            } else {
              // Add new remote user
              mergedUsers.push(formattedUser);
            }
          });
          
          localStorage.setItem('geolima_users', JSON.stringify(mergedUsers));
          window.LOCAL_USERS = mergedUsers;
        }
      }

      // 2. Process Pending Deletions
      if (isModalOpen || !silent) {
        if (statusMsg) statusMsg.textContent = 'Procesando eliminaciones pendientes...';
      }
      const deletedIds = JSON.parse(localStorage.getItem('geolima_deleted_ids') || '[]');
      const remainingDeletes = [];
      for (const delId of deletedIds) {
        try {
          const delRes = await fetch(`${apiBase}/api/locations/${delId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (!delRes.ok && delRes.status !== 404) {
            remainingDeletes.push(delId);
          }
        } catch(e) {
          remainingDeletes.push(delId);
        }
      }
      localStorage.setItem('geolima_deleted_ids', JSON.stringify(remainingDeletes));

      // 3. Upload Local Modifications
      if (isModalOpen || !silent) {
        if (statusMsg) statusMsg.textContent = 'Subiendo registros locales...';
      }
      const uploadedIdsInThisSession = new Set();
      const localRecords = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
      
      const remoteLocsRes = await fetch(`${apiBase}/api/locations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!remoteLocsRes.ok) {
        throw new Error('No se pudo obtener listado del servidor');
      }
      const remoteLocs = await remoteLocsRes.json();
      const remoteLocsMap = new Map(remoteLocs.map(l => [l.id, l]));

      for (let i = 0; i < localRecords.length; i++) {
        const rec = localRecords[i];
        if (rec.needs_upload) {
          let finalDesc = rec.description || '';
          if (rec.type === 'CASA') {
            finalDesc = JSON.stringify({
              note: rec.description || '',
              census: {
                titular: rec.casa_titular || '',
                residents: rec.casa_residents || '',
                count: parseInt(rec.casa_count) || 0,
                status: rec.casa_status || 'Habitado'
              }
            });
          }

          const payload = {
            id: rec.id,
            name: rec.name,
            type: rec.type,
            latitude: rec.latitude,
            longitude: rec.longitude,
            address: rec.address,
            floors: rec.floors || 1,
            description: finalDesc,
            polygon: rec.polygon || '',
            photos: rec.photos || ''
          };

          const existsOnServer = remoteLocsMap.has(rec.id);
          const url = existsOnServer ? `${apiBase}/api/locations/${rec.id}` : `${apiBase}/api/locations`;
          const method = existsOnServer ? 'PUT' : 'POST';

          const uploadRes = await fetch(url, {
            method: method,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          });

          if (uploadRes.ok) {
            rec.needs_upload = false;
            uploadedIdsInThisSession.add(rec.id);
          }
        }
      }
      localStorage.setItem(window.STORAGE_KEY, JSON.stringify(localRecords));

      // 4. Download Remote Locations
      if (isModalOpen || !silent) {
        if (statusMsg) statusMsg.textContent = 'Descargando nuevos registros...';
      }
      const freshRemoteLocsRes = await fetch(`${apiBase}/api/locations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const freshRemoteLocs = await freshRemoteLocsRes.json();
      
      const mergedRecords = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
      const localMap = new Map(mergedRecords.map(l => [String(l.id), l]));

      const remoteIds = new Set(freshRemoteLocs.map(rem => String(rem.id || '')).filter(Boolean));

      freshRemoteLocs.forEach(rem => {
        const id = String(rem.id);
        if (!id) return;

        // Si el ID está en la lista de eliminaciones locales pendientes, no lo volvemos a importar del servidor
        const deletedIdsSet = new Set(JSON.parse(localStorage.getItem('geolima_deleted_ids') || '[]'));
        if (deletedIdsSet.has(String(id))) {
          return;
        }

        let displayDesc = rem.description || '';
        let titular = '', residents = '', count = 0, status = 'Habitado';
        if (rem.type === 'CASA' && displayDesc.startsWith('{')) {
          try {
            const parsed = JSON.parse(displayDesc);
            displayDesc = parsed.note || '';
            if (parsed.census) {
              titular = parsed.census.titular || '';
              residents = parsed.census.residents || '';
              count = parseInt(parsed.census.count) || 0;
              status = parsed.census.status || 'Habitado';
            }
          } catch(e){}
        } else if (displayDesc.startsWith('{')) {
          try {
            const parsed = JSON.parse(displayDesc);
            displayDesc = parsed.note || '';
          } catch(e){}
        }

        const localObj = localMap.get(id);
        if (localObj) {
          if (!localObj.needs_upload) {
            localObj.name = rem.name;
            localObj.type = rem.type;
            localObj.latitude = rem.latitude;
            localObj.longitude = rem.longitude;
            localObj.address = rem.address;
            localObj.floors = rem.floors || 1;
            localObj.description = displayDesc;
            localObj.polygon = rem.polygon || '';
            localObj.photos = rem.photos || '';
            localObj.casa_titular = titular;
            localObj.casa_residents = residents;
            localObj.casa_count = count;
            localObj.casa_status = status;
            localObj.registered_by_name = rem.registered_by_name || 'Servidor';
            localObj.registered_by_id = rem.registered_by;
            localObj.created_at = rem.created_at;
            localObj.updated_at = rem.updated_at;
          }
        } else {
          mergedRecords.push({
            id: String(rem.id),
            name: rem.name,
            type: rem.type,
            latitude: rem.latitude,
            longitude: rem.longitude,
            address: rem.address,
            floors: rem.floors || 1,
            description: displayDesc,
            polygon: rem.polygon || '',
            photos: rem.photos || '',
            casa_titular: titular,
            casa_residents: residents,
            casa_count: count,
            casa_status: status,
            registered_by_name: rem.registered_by_name || 'Servidor',
            registered_by_id: rem.registered_by,
            created_at: rem.created_at,
            updated_at: rem.updated_at,
            needs_upload: false
          });
        }
      });

      const finalMerged = mergedRecords.filter(rec => {
        if (rec.needs_upload) return true;
        if (remoteIds.has(String(rec.id))) return true;
        if (uploadedIdsInThisSession.has(String(rec.id))) return true;
        const recTime = rec.updated_at || rec.created_at;
        if (recTime) {
          const ageMs = Date.now() - Date.parse(recTime);
          if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
            return true;
          }
        }
        return false;
      });
      localStorage.setItem(window.STORAGE_KEY, JSON.stringify(finalMerged));

      // 5. Sync Agenda Events (Express backend)
      try {
        if (isModalOpen || !silent) {
          if (statusMsg) statusMsg.textContent = 'Sincronizando agenda con el servidor...';
        }
        
        // A. Process Pending Deletions for Events
        const deletedEvtIds = JSON.parse(localStorage.getItem('geolima_deleted_events') || '[]');
        const remainingEvtDeletes = [];
        for (const delId of deletedEvtIds) {
          try {
            const delRes = await fetch(`${apiBase}/api/events/${delId}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!delRes.ok && delRes.status !== 404) {
              remainingEvtDeletes.push(delId);
            }
          } catch(e) {
            remainingEvtDeletes.push(delId);
          }
        }
        localStorage.setItem('geolima_deleted_events', JSON.stringify(remainingEvtDeletes));

        // B. Upload Local Modifications for Events
        const localEvents = JSON.parse(localStorage.getItem('geolima_agenda') || '[]');
        for (let i = 0; i < localEvents.length; i++) {
          const ev = localEvents[i];
          if (ev.needs_upload) {
            try {
              const payload = {
                id: ev.id,
                title: ev.title,
                date: ev.date,
                startTime: ev.startTime,
                endTime: ev.endTime,
                responsible: ev.responsible || '',
                location: ev.location || '',
                description: ev.description || '',
                involucrados: ev.involucrados || []
              };

              const uploadRes = await fetch(`${apiBase}/api/events`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
              });

              if (uploadRes.ok) {
                ev.needs_upload = false;
              }
            } catch(e) {
              console.error('Fallo al subir evento individual:', e);
            }
          }
        }
        localStorage.setItem('geolima_agenda', JSON.stringify(localEvents));

        // C. Download Remote Events
        const freshEventsRes = await fetch(`${apiBase}/api/events`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (freshEventsRes.ok) {
          const freshEvents = await freshEventsRes.json();
          const localEvents = JSON.parse(localStorage.getItem('geolima_agenda') || '[]');
          const localMap = new Map(localEvents.map(e => [String(e.id), e]));
          const remoteEvtIds = new Set(freshEvents.map(rem => String(rem.id || '')).filter(Boolean));

          freshEvents.forEach(rem => {
            const id = String(rem.id);
            if (!id) return;
            const localObj = localMap.get(id);
            if (localObj) {
              if (!localObj.needs_upload) {
                localObj.title = rem.title;
                localObj.date = rem.date;
                localObj.startTime = rem.startTime;
                localObj.endTime = rem.endTime;
                localObj.responsible = rem.responsible;
                localObj.location = rem.location;
                localObj.description = rem.description;
                localObj.involucrados = rem.involucrados || [];
              }
            } else {
              localEvents.push({
                id: id,
                title: rem.title,
                date: rem.date,
                startTime: rem.startTime,
                endTime: rem.endTime,
                responsible: rem.responsible,
                location: rem.location,
                description: rem.description,
                involucrados: rem.involucrados || [],
                needs_upload: false
              });
            }
          });
          const finalMergedEvents = localEvents.filter(e => {
            if (e.needs_upload) return true;
            if (remoteEvtIds.has(String(e.id))) return true;
            const evTime = e.created_at;
            if (evTime) {
              const ageMs = Date.now() - Date.parse(evTime);
              if (!isNaN(ageMs) && ageMs < 10 * 60 * 1000) {
                return true;
              }
            }
            return false;
          });
          localStorage.setItem('geolima_agenda', JSON.stringify(finalMergedEvents));
        }
      } catch(err) {
        console.warn('Fallo al sincronizar agenda con el servidor Express:', err.message);
      }
      
      const nowStr = new Date().toLocaleString();
      localStorage.setItem('geolima_last_sync', nowStr);
      
      const allDone = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
      const localOnlyDone = allDone.filter(r => r.needs_upload).length;

      if (isModalOpen || !silent) {
        const syncLastTime = document.getElementById('sync-last-time');
        if (syncLastTime) syncLastTime.textContent = nowStr;
        const syncLocalCount = document.getElementById('sync-local-count');
        if (syncLocalCount) syncLocalCount.textContent = localOnlyDone;
        if (statusArea) {
          statusArea.style.background = 'rgba(16,185,129,0.1)';
          statusArea.style.color = '#34d399';
        }
        if (statusMsg) statusMsg.textContent = '¡Sincronización completada con éxito!';
        window.showToast('Sincronización exitosa');
      }

      if (typeof window.renderMobileMapLocations === 'function') window.renderMobileMapLocations();
      if (typeof window.renderAdminRecordsList === 'function') window.renderAdminRecordsList();
      if (typeof window.loadAdminDashboard === 'function') window.loadAdminDashboard();
      if (typeof window.loadHistory === 'function') window.loadHistory();
      if (typeof window.renderAgendaList === 'function') window.renderAgendaList();
      if (typeof window.renderAdminUsersList === 'function') window.renderAdminUsersList();

    } catch (err) {
      if (isModalOpen || !silent) {
        if (statusArea) {
          statusArea.style.background = 'rgba(244,63,94,0.1)';
          statusArea.style.color = '#f87171';
        }
        if (statusMsg) statusMsg.textContent = `Error: ${err.message}`;
        window.showToast(`Fallo en la sincronización: ${err.message}`, 'rose');
      }
    }
  };

  // Theme support
  window.initTheme = function() {
    const savedTheme = localStorage.getItem('geolima_theme') || 'dark';
    const themeIcon = document.getElementById('theme-icon');
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
      if (themeIcon) {
        themeIcon.className = 'fa-solid fa-sun';
        themeIcon.style.color = '#fbbf24';
      }
      if (typeof window.updateAllMapThemes === 'function') {
        window.updateAllMapThemes(true);
      }
    } else {
      document.body.classList.remove('light-theme');
      if (themeIcon) {
        themeIcon.className = 'fa-solid fa-moon';
        themeIcon.style.color = 'var(--text-sub)';
      }
      if (typeof window.updateAllMapThemes === 'function') {
        window.updateAllMapThemes(false);
      }
    }

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      const newThemeBtn = themeBtn.cloneNode(true);
      themeBtn.parentNode.replaceChild(newThemeBtn, themeBtn);

      newThemeBtn.addEventListener('click', () => {
        const isLight = document.body.classList.toggle('light-theme');
        const currentThemeIcon = document.getElementById('theme-icon');
        if (isLight) {
          localStorage.setItem('geolima_theme', 'light');
          if (currentThemeIcon) {
            currentThemeIcon.className = 'fa-solid fa-sun';
            currentThemeIcon.style.color = '#fbbf24';
          }
          if (typeof window.updateAllMapThemes === 'function') window.updateAllMapThemes(true);
          window.showToast('Modo Claro activado');
        } else {
          localStorage.setItem('geolima_theme', 'dark');
          if (currentThemeIcon) {
            currentThemeIcon.className = 'fa-solid fa-moon';
            currentThemeIcon.style.color = 'var(--text-sub)';
          }
          if (typeof window.updateAllMapThemes === 'function') window.updateAllMapThemes(false);
          window.showToast('Modo Oscuro activado');
        }
      });
    }
  };

  // Register DOM listeners on load
  const initSync = () => {
    // Sync buttons
    const btnSync = document.getElementById('btn-sync');
    if (btnSync) {
      btnSync.addEventListener('click', () => {
        if (typeof window.openSyncModal === 'function') {
          window.openSyncModal();
        }
      });
    }

    const btnCloseSync = document.getElementById('sync-btn-close');
    if (btnCloseSync) btnCloseSync.addEventListener('click', window.closeSyncModal);

    const btnDoSync = document.getElementById('btn-do-sync');
    if (btnDoSync) {
      btnDoSync.addEventListener('click', async () => {
        const syncUrlInput = document.getElementById('sync-server-url');
        let apiBase = syncUrlInput ? syncUrlInput.value.trim() : '';
        if (!apiBase) {
          apiBase = localStorage.getItem('geolima_api_url') || 'https://script.google.com/macros/s/AKfycbzhu9H82syghwJmbJ5zLIXvB4ERBpLxpIHG0QCrFbz8FNV0LbO-Gyajm37xYq3sUUKxSg/exec';
          if (syncUrlInput) syncUrlInput.value = apiBase;
        }
        if (apiBase.endsWith('/')) {
          apiBase = apiBase.slice(0, -1);
        }
        localStorage.setItem('geolima_api_url', apiBase);
        
        try {
          await window.doSincronizacion(false);
        } catch (err) {
          console.error('Error during manual sync:', err);
          window.showToast('Error de sincronización: ' + err.message, 'rose');
        }
      });
    }

    const btnResetSyncUrl = document.getElementById('btn-reset-sync-url');
    if (btnResetSyncUrl) {
      btnResetSyncUrl.addEventListener('click', () => {
        const newestUrl = 'https://script.google.com/macros/s/AKfycbzhu9H82syghwJmbJ5zLIXvB4ERBpLxpIHG0QCrFbz8FNV0LbO-Gyajm37xYq3sUUKxSg/exec';
        localStorage.setItem('geolima_api_url', newestUrl);
        const syncServerUrl = document.getElementById('sync-server-url');
        if (syncServerUrl) syncServerUrl.value = newestUrl;
        if (typeof window.showToast === 'function') window.showToast('✅ URL de Google Sheets restablecida por defecto');
      });
    }

    // Initialize Theme
    window.initTheme();

    // Background sync interval
    setInterval(() => {
      const isSyncModalOpen = document.getElementById('sync-modal') && document.getElementById('sync-modal').style.display === 'flex';
      const isAnyDetailsModalOpen = document.getElementById('mobile-record-view-modal') && document.getElementById('mobile-record-view-modal').style.display === 'flex';
      const isDrawing = window.isDrawingMode || false;

      if (!isSyncModalOpen && !isAnyDetailsModalOpen && !isDrawing) {
        window.doSincronizacion(true);
      }
    }, 15000);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSync);
  } else {
    initSync();
  }
})();
