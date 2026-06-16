(function() {
  // 5. Incidence Map (screen-incidencia)
  window.initIncidenciaMap = function() {
    const mapEl = document.getElementById('incidencia-map');
    if (!mapEl) return;

    if (window.incidenciaMap) {
      window.incidenciaMap.invalidateSize();
      window.refreshSubMapExistingRecords(window.incidenciaMap);
      return;
    }

    const defaultCoords = [-12.062, -77.040];
    window.incidenciaMap = L.map('incidencia-map', {
      zoomControl: false
    }).setView(defaultCoords, 16);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(window.incidenciaMap);

    window.drawCercadoBoundaryOnMap(window.incidenciaMap);
    window.incidenciaSectorsLayerGroup = window.drawSectorsOnMap(window.incidenciaMap);
    window.refreshSubMapExistingRecords(window.incidenciaMap);

    window.incidenciaMap.on('click', (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      document.getElementById('incidencia-loc-lat').value = lat.toFixed(6);
      document.getElementById('incidencia-loc-lng').value = lng.toFixed(6);
      document.getElementById('incidencia-loc-google-coords').value = `${lat.toFixed(6)},${lng.toFixed(6)}`;

      const sector = window.getSectorForLatLng(lat, lng);
      const sectorInput = document.getElementById('incidencia-loc-sector');
      if (sectorInput) {
        sectorInput.value = sector;
      }

      window.updateIncidenciaMapMarker(lat, lng);
      
      const undoBtn = document.getElementById('incidencia-btn-undo-point');
      if (undoBtn) {
        undoBtn.disabled = false;
        undoBtn.style.opacity = '1';
      }

      window.reverseGeocode(lat, lng, 'incidencia-loc-address');
    });
  };

  window.updateIncidenciaMapMarker = function(lat, lng) {
    if (!window.incidenciaMap) return;
    if (window.incidenciaMapMarker) {
      window.incidenciaMapMarker.setLatLng([lat, lng]);
    } else {
      window.incidenciaMapMarker = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: '#ef4444',
        color: '#ffffff',
        weight: 2.5,
        fillOpacity: 0.95
      }).addTo(window.incidenciaMap);
    }
    window.incidenciaMap.setView([lat, lng]);
  };

  window.initIncidenciaListeners = function() {
    const undoBtn = document.getElementById('incidencia-btn-undo-point');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        if (window.incidenciaMapMarker) {
          window.incidenciaMap.removeLayer(window.incidenciaMapMarker);
          window.incidenciaMapMarker = null;
        }
        document.getElementById('incidencia-loc-lat').value = '';
        document.getElementById('incidencia-loc-lng').value = '';
        document.getElementById('incidencia-loc-google-coords').value = '';
        undoBtn.disabled = true;
        undoBtn.style.opacity = '0.5';
      });
    }

    const toggleSectorsBtn = document.getElementById('incidencia-btn-toggle-sectors');
    if (toggleSectorsBtn) {
      toggleSectorsBtn.addEventListener('click', () => {
        if (!window.incidenciaMap || !window.incidenciaSectorsLayerGroup) return;
        window.incidenciaSectorsVisible = !window.incidenciaSectorsVisible;
        const icon = document.getElementById('incidencia-sectors-icon');
        const text = document.getElementById('incidencia-sectors-text');
        
        if (window.incidenciaSectorsVisible) {
          window.incidenciaMap.addLayer(window.incidenciaSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye-slash';
          if (text) text.textContent = 'Ocultar Sector';
        } else {
          window.incidenciaMap.removeLayer(window.incidenciaSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye';
          if (text) text.textContent = 'Mostrar Sector';
        }
      });
    }

    const copyBtn = document.getElementById('incidencia-btn-copy-coords');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const coordsVal = document.getElementById('incidencia-loc-google-coords').value;
        if (coordsVal) {
          navigator.clipboard.writeText(coordsVal);
          window.showToast('Coordenadas copiadas al portapapeles');
        } else {
          window.showToast('No hay coordenadas para copiar', 'rose');
        }
      });
    }

  };


  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.initIncidenciaListeners === 'function') {
      window.initIncidenciaListeners();
    }

    const incidForm = document.getElementById('incidencia-form');
    if (incidForm) {
      incidForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const latInput = document.getElementById('incidencia-loc-lat');
        const lngInput = document.getElementById('incidencia-loc-lng');
        const latVal = latInput ? parseFloat(latInput.value) : null;
        const lngVal = lngInput ? parseFloat(lngInput.value) : null;

        if (!latVal || !lngVal) {
          if (typeof window.showToast === 'function') window.showToast('Por favor, selecciona una ubicación en el mapa.', 'rose');
          return;
        }

        const name = document.getElementById('incidencia-loc-name').value;
        const type = 'OTRO';
        const floors = 1;
        const address = document.getElementById('incidencia-loc-address').value;
        const sector = document.getElementById('incidencia-loc-sector') ? document.getElementById('incidencia-loc-sector').value.trim() : '';
        const zona = document.getElementById('incidencia-loc-zona') ? document.getElementById('incidencia-loc-zona').value.trim() : '';
        const alcance = document.getElementById('incidencia-loc-alcance') ? document.getElementById('incidencia-loc-alcance').value.trim() : '';
        const celular = document.getElementById('incidencia-loc-celular') ? document.getElementById('incidencia-loc-celular').value.trim() : '';
        const organizacion = document.getElementById('incidencia-loc-organizacion') ? document.getElementById('incidencia-loc-organizacion').value.trim() : '';
        const description = document.getElementById('incidencia-loc-desc').value;

        const record = {
          id: 'loc_' + Date.now(),
          name: name,
          type: type,
          floors: floors,
          address: address,
          description: description,
          latitude: latVal,
          longitude: lngVal,
          polygon: '',
          photos: typeof window.getPhotosBase64 === 'function' ? await window.getPhotosBase64('incidencia-loc-photos') : '',
          registered_by_name: window.user ? (window.user.name + ' (' + (window.user.username || window.user.email) + ')') : 'Desconocido',
          registered_by_id: window.user ? window.user.id : '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          needs_upload: true,
          form_category: 'Identificación de actores vecinales',
          sector: sector,
          zona: zona,
          alcance: alcance,
          celular: celular,
          organizacion: organizacion
        };

        const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
        all.unshift(record);
        localStorage.setItem(window.STORAGE_KEY, JSON.stringify(all));

        if (typeof window.showToast === 'function') window.showToast('✅ ¡Actor vecinal guardado localmente!');

        incidForm.reset();
        window.incidenciaMediaList = [];
        if (typeof window.renderMediaPreviews === 'function') {
          window.renderMediaPreviews('incidencia-loc-photos');
        }

        // Clear marker
        if (window.incidenciaMapMarker) {
          window.incidenciaMap.removeLayer(window.incidenciaMapMarker);
          window.incidenciaMapMarker = null;
        }

        const undoBtn = document.getElementById('incidencia-btn-undo-point');
        if (undoBtn) {
          undoBtn.disabled = true;
          undoBtn.style.opacity = '0.5';
        }

        // Refresh lists and maps
        if (typeof window.loadHistory === 'function') window.loadHistory();
        if (typeof window.renderMobileMapLocations === 'function') window.renderMobileMapLocations();
        if (typeof window.renderAdminRecordsList === 'function') window.renderAdminRecordsList();

        // Sync if function exists
        if (typeof window.doSincronizacion === 'function') {
          window.doSincronizacion(true);
        }
      });
    }

  });
})();