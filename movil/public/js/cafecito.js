(function() {
  // 5c. Lonche de cafecito Map (screen-cafecito)
  window.initCafecitoMap = function() {
    const mapEl = document.getElementById('cafecito-map');
    if (!mapEl) return;

    if (window.cafecitoMap) {
      window.cafecitoMap.invalidateSize();
      window.refreshSubMapExistingRecords(window.cafecitoMap);
      return;
    }

    const defaultCoords = [-12.062, -77.040];
    window.cafecitoMap = L.map('cafecito-map', {
      zoomControl: false
    }).setView(defaultCoords, 16);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(window.cafecitoMap);

    window.drawCercadoBoundaryOnMap(window.cafecitoMap);
    window.cafecitoSectorsLayerGroup = window.drawSectorsOnMap(window.cafecitoMap);
    window.refreshSubMapExistingRecords(window.cafecitoMap);

    window.cafecitoMap.on('click', (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      document.getElementById('cafecito-loc-lat').value = lat.toFixed(6);
      document.getElementById('cafecito-loc-lng').value = lng.toFixed(6);
      document.getElementById('cafecito-loc-google-coords').value = `${lat.toFixed(6)},${lng.toFixed(6)}`;

      const sector = window.getSectorForLatLng(lat, lng);
      const sectorInput = document.getElementById('cafecito-loc-sector');
      if (sectorInput) {
        sectorInput.value = sector;
      }

      window.updateCafecitoMapMarker(lat, lng);
      
      const undoBtn = document.getElementById('cafecito-btn-undo-point');
      if (undoBtn) {
        undoBtn.disabled = false;
        undoBtn.style.opacity = '1';
      }

      window.reverseGeocode(lat, lng, 'cafecito-loc-address');
    });
  };

  window.updateCafecitoMapMarker = function(lat, lng) {
    if (!window.cafecitoMap) return;
    if (window.cafecitoMapMarker) {
      window.cafecitoMapMarker.setLatLng([lat, lng]);
    } else {
      window.cafecitoMapMarker = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: '#f59e0b',
        color: '#ffffff',
        weight: 2.5,
        fillOpacity: 0.95
      }).addTo(window.cafecitoMap);
    }
    window.cafecitoMap.setView([lat, lng]);
  };

  window.initCafecitoListeners = function() {
    const undoBtn = document.getElementById('cafecito-btn-undo-point');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        if (window.cafecitoMapMarker) {
          window.cafecitoMap.removeLayer(window.cafecitoMapMarker);
          window.cafecitoMapMarker = null;
        }
        document.getElementById('cafecito-loc-lat').value = '';
        document.getElementById('cafecito-loc-lng').value = '';
        document.getElementById('cafecito-loc-google-coords').value = '';
        undoBtn.disabled = true;
        undoBtn.style.opacity = '0.5';
      });
    }

    const toggleSectorsBtn = document.getElementById('cafecito-btn-toggle-sectors');
    if (toggleSectorsBtn) {
      toggleSectorsBtn.addEventListener('click', () => {
        if (!window.cafecitoMap || !window.cafecitoSectorsLayerGroup) return;
        window.cafecitoSectorsVisible = !window.cafecitoSectorsVisible;
        const icon = document.getElementById('cafecito-sectors-icon');
        const text = document.getElementById('cafecito-sectors-text');
        
        if (window.cafecitoSectorsVisible) {
          window.cafecitoMap.addLayer(window.cafecitoSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye-slash';
          if (text) text.textContent = 'Ocultar Sector';
        } else {
          window.cafecitoMap.removeLayer(window.cafecitoSectorsLayerGroup);
          if (icon) icon.className = 'fa-solid fa-eye';
          if (text) text.textContent = 'Mostrar Sector';
        }
      });
    }

    const copyBtn = document.getElementById('cafecito-btn-copy-coords');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const coordsVal = document.getElementById('cafecito-loc-google-coords').value;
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
    if (typeof window.initCafecitoListeners === 'function') {
      window.initCafecitoListeners();
    }

    const cafecitoForm = document.getElementById('cafecito-form');
    if (cafecitoForm) {
      cafecitoForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const latInput = document.getElementById('cafecito-loc-lat');
        const lngInput = document.getElementById('cafecito-loc-lng');
        const latVal = latInput ? parseFloat(latInput.value) : null;
        const lngVal = lngInput ? parseFloat(lngInput.value) : null;

        if (!latVal || !lngVal) {
          if (typeof window.showToast === 'function') window.showToast('Por favor, selecciona una ubicación en el mapa.', 'rose');
          return;
        }

        const sector = document.getElementById('cafecito-loc-sector') ? document.getElementById('cafecito-loc-sector').value.trim() : '';
        const zona = document.getElementById('cafecito-loc-zona') ? document.getElementById('cafecito-loc-zona').value.trim() : '';
        const address = document.getElementById('cafecito-loc-address').value;
        const description = document.getElementById('cafecito-loc-desc') ? document.getElementById('cafecito-loc-desc').value.trim() : '';
        const type = document.getElementById('cafecito-loc-type') ? document.getElementById('cafecito-loc-type').value : 'Otros';
        const gravedad = document.getElementById('cafecito-loc-gravedad') ? document.getElementById('cafecito-loc-gravedad').value : 'Baja';
        const fuente = document.getElementById('cafecito-loc-fuente') ? document.getElementById('cafecito-loc-fuente').value.trim() : '';
        const propuesta_inicial = document.getElementById('cafecito-loc-propuesta-inicial') ? document.getElementById('cafecito-loc-propuesta-inicial').value.trim() : '';
        const observacion = document.getElementById('cafecito-loc-observacion') ? document.getElementById('cafecito-loc-observacion').value.trim() : '';

        const record = {
          id: 'loc_' + Date.now(),
          name: 'Lonche de cafecito - ' + address,
          type: type,
          floors: 1,
          address: address,
          description: description, // Problema
          latitude: latVal,
          longitude: lngVal,
          polygon: '',
          photos: typeof window.getPhotosBase64 === 'function' ? await window.getPhotosBase64('cafecito-loc-photos') : '',
          registered_by_name: window.user ? (window.user.name + ' (' + (window.user.username || window.user.email) + ')') : 'Desconocido',
          registered_by_id: window.user ? window.user.id : '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          needs_upload: true,
          form_category: 'Lonche de cafecito',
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

        if (typeof window.showToast === 'function') window.showToast('✅ ¡Lonche de cafecito guardado localmente!');

        cafecitoForm.reset();
        window.cafecitoMediaList = [];
        if (typeof window.renderMediaPreviews === 'function') {
          window.renderMediaPreviews('cafecito-loc-photos');
        }

        // Clear marker
        if (window.cafecitoMapMarker) {
          window.cafecitoMap.removeLayer(window.cafecitoMapMarker);
          window.cafecitoMapMarker = null;
        }

        const undoBtn = document.getElementById('cafecito-btn-undo-point');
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