(function() {
  // 4. Registration Map (screen-register)
  window.initMobileRegisterMap = function() {
    const mapEl = document.getElementById('mobile-register-map');
    if (!mapEl) return;

    if (window.mobileRegisterMap) {
      window.mobileRegisterMap.invalidateSize();
      window.refreshSubMapExistingRecords(window.mobileRegisterMap);
      return;
    }

    const defaultCoords = [-12.062, -77.040];
    window.mobileRegisterMap = L.map('mobile-register-map', {
      zoomControl: false
    }).setView(defaultCoords, 16);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(window.mobileRegisterMap);

    window.drawCercadoBoundaryOnMap(window.mobileRegisterMap);
    window.registerSectorsLayerGroup = window.drawSectorsOnMap(window.mobileRegisterMap);
    window.refreshSubMapExistingRecords(window.mobileRegisterMap);

    window.mobileRegisterMap.on('click', (e) => {
      window.activeLat = e.latlng.lat;
      window.activeLng = e.latlng.lng;
      
      const latInput = document.getElementById('place-lat');
      const lngInput = document.getElementById('place-lng');
      const coordsInput = document.getElementById('place-google-coords');
      
      if (latInput) latInput.value = window.activeLat.toFixed(6);
      if (lngInput) lngInput.value = window.activeLng.toFixed(6);
      if (coordsInput) coordsInput.value = `${window.activeLat.toFixed(6)},${window.activeLng.toFixed(6)}`;

      const sector = window.getSectorForLatLng(window.activeLat, window.activeLng);
      const sectorInput = document.getElementById('place-sector');
      if (sectorInput) {
        sectorInput.value = sector;
      }

      window.updateRegisterMapMarker();
      
      const undoBtn = document.getElementById('btn-mobile-undo-point');
      if (undoBtn) {
        undoBtn.disabled = false;
        undoBtn.style.opacity = '1';
      }

      window.reverseGeocode(window.activeLat, window.activeLng, 'place-address');
    });

    window.updateRegisterMapMarker();
  };

  window.updateRegisterMapMarker = function() {
    if (!window.mobileRegisterMap || !window.activeLat || !window.activeLng) return;
    if (window.mobileRegisterMapMarker) {
      window.mobileRegisterMapMarker.setLatLng([window.activeLat, window.activeLng]);
    } else {
      window.mobileRegisterMapMarker = L.circleMarker([window.activeLat, window.activeLng], {
        radius: 9,
        fillColor: '#8b5cf6',
        color: '#ffffff',
        weight: 2.5,
        fillOpacity: 0.95
      }).addTo(window.mobileRegisterMap);
    }
  };

  window.initMobileRegisterListeners = function() {
    const undoBtn = document.getElementById('btn-mobile-undo-point');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        if (window.mobileRegisterMapMarker) {
          window.mobileRegisterMap.removeLayer(window.mobileRegisterMapMarker);
          window.mobileRegisterMapMarker = null;
        }
        window.activeLat = null;
        window.activeLng = null;
        
        const latInput = document.getElementById('place-lat');
        const lngInput = document.getElementById('place-lng');
        const coordsInput = document.getElementById('place-google-coords');
        
        if (latInput) latInput.value = '';
        if (lngInput) lngInput.value = '';
        if (coordsInput) coordsInput.value = '';
        
        undoBtn.disabled = true;
        undoBtn.style.opacity = '0.5';
      });
    }

    const toggleSectorsBtn = document.getElementById('btn-mobile-toggle-sectors');
    if (toggleSectorsBtn) {
      toggleSectorsBtn.addEventListener('click', () => {
        if (!window.mobileRegisterMap || !window.registerSectorsLayerGroup) return;
        window.registerSectorsVisible = !window.registerSectorsVisible;
        const icon = document.getElementById('mobile-sectors-icon');
        const text = document.getElementById('mobile-sectors-text');
        
        if (window.registerSectorsVisible) {
          window.mobileRegisterMap.addLayer(window.registerSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye-slash';
          if (text) text.textContent = 'Ocultar Sectores';
        } else {
          window.mobileRegisterMap.removeLayer(window.registerSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye';
          if (text) text.textContent = 'Mostrar Sectores';
        }
      });
    }

    const copyBtn = document.getElementById('place-btn-copy-coords');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const coordsVal = document.getElementById('place-google-coords').value;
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
    if (typeof window.initMobileRegisterListeners === 'function') {
      window.initMobileRegisterListeners();
    }

    const regForm = document.getElementById('register-form');
    if (regForm) {
      regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const latInput = document.getElementById('place-lat');
        const lngInput = document.getElementById('place-lng');
        const latVal = latInput ? parseFloat(latInput.value) : null;
        const lngVal = lngInput ? parseFloat(lngInput.value) : null;

        if (!latVal || !lngVal) {
          if (typeof window.showToast === 'function') window.showToast('Por favor, selecciona una ubicación en el mapa.', 'rose');
          return;
        }

        const name = document.getElementById('place-name').value;
        const type = document.getElementById('place-type').value;
        const floors = parseInt(document.getElementById('place-floors').value) || 1;
        const address = document.getElementById('place-address').value;
        const description = document.getElementById('place-desc').value;

        // Dynamic Casa fields
        const casa_titular = document.getElementById('place-casa-titular') ? document.getElementById('place-casa-titular').value : '';
        const casa_residents = document.getElementById('place-casa-residents') ? document.getElementById('place-casa-residents').value : '';
        const casa_count = document.getElementById('place-casa-count') ? parseInt(document.getElementById('place-casa-count').value) || 0 : 0;
        const casa_status = document.getElementById('place-casa-status') ? document.getElementById('place-casa-status').value : 'Habitado';

        // New fields
        const sector = document.getElementById('place-sector') ? document.getElementById('place-sector').value.trim() : '';
        const zona = document.getElementById('place-zona') ? document.getElementById('place-zona').value.trim() : '';
        const gravedad = document.getElementById('place-gravedad') ? document.getElementById('place-gravedad').value : 'Baja';
        const fuente = document.getElementById('place-fuente') ? document.getElementById('place-fuente').value.trim() : '';
        const propuesta_inicial = document.getElementById('place-propuesta-inicial') ? document.getElementById('place-propuesta-inicial').value.trim() : '';
        const observacion = document.getElementById('place-observacion') ? document.getElementById('place-observacion').value.trim() : '';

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
          photos: typeof window.getPhotosBase64 === 'function' ? await window.getPhotosBase64('place-photos') : '',
          registered_by_name: window.user ? (window.user.name + ' (' + (window.user.username || window.user.email) + ')') : 'Desconocido',
          registered_by_id: window.user ? window.user.id : '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          needs_upload: true,
          form_category: 'Incidencia de Campo',
          // Casa specific
          casa_titular: casa_titular,
          casa_residents: casa_residents,
          casa_count: casa_count,
          casa_status: casa_status,
          // New fields
          sector: sector,
          zona: zona,
          gravedad: gravedad,
          fuente: fuente,
          propuesta_inicial: propuesta_inicial,
          observacion: observacion
        };

        const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
        all.unshift(record);
        localStorage.setItem(window.STORAGE_KEY, JSON.stringify(all));

        if (typeof window.showToast === 'function') window.showToast('✅ ¡Registro guardado localmente!');
        
        regForm.reset();
        window.registerMediaList = [];
        if (typeof window.renderMediaPreviews === 'function') {
          window.renderMediaPreviews('place-photos');
        }
        
        // Hide Casa subform if reset
        const casaGroup = document.getElementById('place-casa-group');
        if (casaGroup) casaGroup.style.display = 'none';

        // Clear marker
        if (window.mobileRegisterMapMarker) {
          window.mobileRegisterMap.removeLayer(window.mobileRegisterMapMarker);
          window.mobileRegisterMapMarker = null;
        }
        window.activeLat = null;
        window.activeLng = null;

        const undoBtn = document.getElementById('btn-mobile-undo-point');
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