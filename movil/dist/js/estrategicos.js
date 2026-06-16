(function() {
  // 5b. Estratégicos Map (screen-estrategicos)
  window.initEstrategicosMap = function() {
    const mapEl = document.getElementById('estrategicos-map');
    if (!mapEl) return;

    if (window.estrategicosMap) {
      window.estrategicosMap.invalidateSize();
      window.refreshSubMapExistingRecords(window.estrategicosMap);
      return;
    }

    const defaultCoords = [-12.062, -77.040];
    window.estrategicosMap = L.map('estrategicos-map', {
      zoomControl: false
    }).setView(defaultCoords, 16);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(window.estrategicosMap);

    window.drawCercadoBoundaryOnMap(window.estrategicosMap);
    window.estrategicosSectorsLayerGroup = window.drawSectorsOnMap(window.estrategicosMap);
    window.refreshSubMapExistingRecords(window.estrategicosMap);

    window.estrategicosMap.on('click', (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      document.getElementById('estrategicos-loc-lat').value = lat.toFixed(6);
      document.getElementById('estrategicos-loc-lng').value = lng.toFixed(6);
      document.getElementById('estrategicos-loc-google-coords').value = `${lat.toFixed(6)},${lng.toFixed(6)}`;

      const sector = window.getSectorForLatLng(lat, lng);
      const sectorInput = document.getElementById('estrategicos-loc-sector');
      if (sectorInput) {
        sectorInput.value = sector;
      }

      window.updateEstrategicosMapMarker(lat, lng);
      
      const undoBtn = document.getElementById('estrategicos-btn-undo-point');
      if (undoBtn) {
        undoBtn.disabled = false;
        undoBtn.style.opacity = '1';
      }

      window.reverseGeocode(lat, lng, 'estrategicos-loc-address');
    });
  };

  window.updateEstrategicosMapMarker = function(lat, lng) {
    if (!window.estrategicosMap) return;
    if (window.estrategicosMapMarker) {
      window.estrategicosMapMarker.setLatLng([lat, lng]);
    } else {
      window.estrategicosMapMarker = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: '#8b5cf6',
        color: '#ffffff',
        weight: 2.5,
        fillOpacity: 0.95
      }).addTo(window.estrategicosMap);
    }
    window.estrategicosMap.setView([lat, lng]);
  };

  window.initEstrategicosListeners = function() {
    const undoBtn = document.getElementById('estrategicos-btn-undo-point');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        if (window.estrategicosMapMarker) {
          window.estrategicosMap.removeLayer(window.estrategicosMapMarker);
          window.estrategicosMapMarker = null;
        }
        document.getElementById('estrategicos-loc-lat').value = '';
        document.getElementById('estrategicos-loc-lng').value = '';
        document.getElementById('estrategicos-loc-google-coords').value = '';
        undoBtn.disabled = true;
        undoBtn.style.opacity = '0.5';
      });
    }

    const toggleSectorsBtn = document.getElementById('estrategicos-btn-toggle-sectors');
    if (toggleSectorsBtn) {
      toggleSectorsBtn.addEventListener('click', () => {
        if (!window.estrategicosMap || !window.estrategicosSectorsLayerGroup) return;
        window.estrategicosSectorsVisible = !window.estrategicosSectorsVisible;
        const icon = document.getElementById('estrategicos-sectors-icon');
        const text = document.getElementById('estrategicos-sectors-text');
        
        if (window.estrategicosSectorsVisible) {
          window.estrategicosMap.addLayer(window.estrategicosSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye-slash';
          if (text) text.textContent = 'Ocultar Sector';
        } else {
          window.estrategicosMap.removeLayer(window.estrategicosSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye';
          if (text) text.textContent = 'Mostrar Sector';
        }
      });
    }

    const copyBtn = document.getElementById('estrategicos-btn-copy-coords');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const coordsVal = document.getElementById('estrategicos-loc-google-coords').value;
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
    if (typeof window.initEstrategicosListeners === 'function') {
      window.initEstrategicosListeners();
    }

    const estrategicosForm = document.getElementById('estrategicos-form');
    if (estrategicosForm) {
      estrategicosForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const latInput = document.getElementById('estrategicos-loc-lat');
        const lngInput = document.getElementById('estrategicos-loc-lng');
        const latVal = latInput ? parseFloat(latInput.value) : null;
        const lngVal = lngInput ? parseFloat(lngInput.value) : null;

        if (!latVal || !lngVal) {
          if (typeof window.showToast === 'function') window.showToast('Por favor, selecciona una ubicación en el mapa.', 'rose');
          return;
        }

        const name = document.getElementById('estrategicos-loc-name').value;
        const type = 'OTRO';
        const floors = 1;
        const address = document.getElementById('estrategicos-loc-address').value;
        const sector = document.getElementById('estrategicos-loc-sector') ? document.getElementById('estrategicos-loc-sector').value.trim() : '';
        const zona = document.getElementById('estrategicos-loc-zona') ? document.getElementById('estrategicos-loc-zona').value.trim() : '';
        const lugar = document.getElementById('estrategicos-loc-lugar') ? document.getElementById('estrategicos-loc-lugar').value.trim() : '';
        const description = document.getElementById('estrategicos-loc-desc') ? document.getElementById('estrategicos-loc-desc').value.trim() : '';
        const contacto = document.getElementById('estrategicos-loc-contacto') ? document.getElementById('estrategicos-loc-contacto').value.trim() : '';
        const observacion = document.getElementById('estrategicos-loc-observacion') ? document.getElementById('estrategicos-loc-observacion').value.trim() : '';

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
          photos: typeof window.getPhotosBase64 === 'function' ? await window.getPhotosBase64('estrategicos-loc-photos') : '',
          registered_by_name: window.user ? (window.user.name + ' (' + (window.user.username || window.user.email) + ')') : 'Desconocido',
          registered_by_id: window.user ? window.user.id : '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          needs_upload: true,
          form_category: 'Lugares estratégicos',
          sector: sector,
          zona: zona,
          lugar: lugar,
          contacto: contacto,
          observacion: observacion
        };

        const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
        all.unshift(record);
        localStorage.setItem(window.STORAGE_KEY, JSON.stringify(all));

        if (typeof window.showToast === 'function') window.showToast('✅ ¡Lugar estratégico guardado localmente!');

        estrategicosForm.reset();
        window.estrategicosMediaList = [];
        if (typeof window.renderMediaPreviews === 'function') {
          window.renderMediaPreviews('estrategicos-loc-photos');
        }

        // Clear marker
        if (window.estrategicosMapMarker) {
          window.estrategicosMap.removeLayer(window.estrategicosMapMarker);
          window.estrategicosMapMarker = null;
        }

        const undoBtn = document.getElementById('estrategicos-btn-undo-point');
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