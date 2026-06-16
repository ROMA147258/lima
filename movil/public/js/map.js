// Leaflet Map management, drawing, and layers module
(function() {
  // Point-in-polygon helper using ray-casting algorithm
  function isPointInPolygon(point, polygonCoords) {
    const x = point[0], y = point[1];
    let inside = false;
    for (let i = 0, j = polygonCoords.length - 1; i < polygonCoords.length; j = i++) {
      const xi = polygonCoords[i][0], yi = polygonCoords[i][1];
      const xj = polygonCoords[j][0], yj = polygonCoords[j][1];
      const intersect = ((yi > y) !== (yj > y))
          && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  window.getSectorForLatLng = function(lat, lng) {
    if (!window.CERCADO_LIMA_SECTORS) return '';
    const point = [lat, lng];
    for (const sector of window.CERCADO_LIMA_SECTORS) {
      if (sector.coords && isPointInPolygon(point, sector.coords)) {
        return sector.label;
      }
    }
    return '';
  };

  // Global map variables
  window.activeLat = null;
  window.activeLng = null;

  window.mobileMap = null;
  window.mapMarker = null;
  window.boundaryLayer = null;
  window.mobileSectorLayer = null;
  window.sectorsVisible = true;
  window.mobileLocationsLayer = null;
  window.currentMobileStyle = 'light';
  window.currentMobileFilter = 'all';

  window.isDrawingMode = false;
  window.tempDrawPoints = [];
  window.tempDrawMarkers = [];
  window.tempDrawPolyline = null;
  window.activePolygonCoords = null;
  window.currentDrawingPolygon = null;

  window.sectorPickerActive = false;
  window.sectorPickerPoints = [];
  window.sectorPickerMarkers = [];
  window.sectorPickerPolyline = null;
  window.sectorPickerPolygon = null;

  window.mobileRegisterMap = null;
  window.mobileRegisterMapMarker = null;
  window.registerPolygon = null;
  window.registerDrawPoints = [];
  window.registerDrawMarkers = [];
  window.registerSectorsLayerGroup = null;
  window.registerSectorsVisible = true;

  window.incidenciaMap = null;
  window.incidenciaMapMarker = null;
  window.incidenciaSectorsLayerGroup = null;
  window.incidenciaSectorsVisible = true;

  window.cafecitoMap = null;
  window.cafecitoMapMarker = null;
  window.cafecitoSectorsLayerGroup = null;
  window.cafecitoSectorsVisible = true;

  // 1. Core Map helper drawing functions
  window.drawCercadoBoundaryOnMap = function(map, color='#22d3ee') {
    if (!map || !window.LOCAL_CERCADO_LIMA_BOUNDARY) return null;
    return L.polygon(window.LOCAL_CERCADO_LIMA_BOUNDARY, {
      color: color,
      fillColor: color,
      fillOpacity: 0.01,
      weight: 2,
      dashArray: '5, 5',
      interactive: false
    }).addTo(map);
  };

  window.drawSectorsOnMap = function(map) {
    if (!map || !window.CERCADO_LIMA_SECTORS) return null;
    const layerGroup = L.layerGroup().addTo(map);
    window.CERCADO_LIMA_SECTORS.forEach(sector => {
      const poly = L.polygon(sector.coords, {
        color: sector.color,
        fillColor: sector.color,
        fillOpacity: sector.fillOpacity,
        weight: 1.5,
        opacity: 0.8,
        interactive: true,
        className: 'sector-polygon'
      });
      poly.bindTooltip(`<strong>${sector.label}</strong>`, {
        permanent: false,
        className: 'sector-tooltip',
        direction: 'center'
      });
      poly.addTo(layerGroup);

      // Centroid marker for label
      const bounds = poly.getBounds();
      const center = bounds.getCenter();
      L.marker(center, {
        icon: L.divIcon({
          className: '',
          html: `<div style="font-size:11px;font-weight:700;color:${sector.color};pointer-events:none;white-space:nowrap;">${sector.label}</div>`,
          iconAnchor: [24, 8]
        }),
        interactive: false
      }).addTo(layerGroup);
    });
    return layerGroup;
  };

  // 2. Main Map Screen (screen-map)
  window.initMobileMap = function() {
    const mapEl = document.getElementById('mobile-map');
    if (!mapEl) return;

    if (window.mobileMap) {
      window.mobileMap.invalidateSize();
      if (window.activeLat && window.activeLng) {
        window.mobileMap.setView([window.activeLat, window.activeLng], 16);
        window.updateMapMarker();
      }
      return;
    }

    const defaultCoords = [-12.062, -77.040];
    window.mobileMap = L.map('mobile-map', {
      zoomControl: false
    }).setView(defaultCoords, 16);

    window.changeMobileMapStyle(window.currentMobileStyle);
    window.drawMobileCercadoBoundary();
    window.drawSectorBoundaries();

    window.mobileMap.on('click', (e) => {
      if (window.isDrawingMode) {
        window.addMobileDrawingVertex(e.latlng);
      } else if (window.sectorPickerActive) {
        window.addSectorPickerPoint(e.latlng);
      } else {
        window.activeLat = e.latlng.lat;
        window.activeLng = e.latlng.lng;
        const gpsDisplay = document.getElementById('gps-display');
        if (gpsDisplay) {
          gpsDisplay.textContent = `${window.activeLat.toFixed(6)}, ${window.activeLng.toFixed(6)} (Manual)`;
        }
        window.updateMapMarker();
        window.showToast('Coordenadas fijadas en punto seleccionado');
      }
    });

    window.updateMapMarker();
    window.initMobileMapControls();
    window.initMapSearch();
    window.renderMobileMapLocations();
    window.initMobileSectorListeners();
  };

  window.updateMapMarker = function() {
    if (!window.mobileMap || !window.activeLat || !window.activeLng) return;

    const typeColors = { EMPRESA: '#818cf8', FABRICA: '#fbbf24', RESTAURANTE: '#34d399', CASA: '#67e8f9', OTRO: '#cbd5e1' };
    const selectedType = document.getElementById('place-type') ? document.getElementById('place-type').value : 'OTRO';
    const color = typeColors[selectedType] || '#8b5cf6';

    if (window.mapMarker) {
      window.mapMarker.setLatLng([window.activeLat, window.activeLng]);
      window.mapMarker.setStyle({ fillColor: color });
    } else {
      window.mapMarker = L.circleMarker([window.activeLat, window.activeLng], {
        radius: 10,
        fillColor: color,
        color: '#ffffff',
        weight: 3,
        fillOpacity: 0.8
      }).addTo(window.mobileMap).bindPopup('Mi ubicación actual / Puntero');
    }

    if (window.currentDrawingPolygon) {
      window.mobileMap.removeLayer(window.currentDrawingPolygon);
      window.currentDrawingPolygon = null;
    }

    if (window.activePolygonCoords && window.activePolygonCoords.length >= 3) {
      window.currentDrawingPolygon = L.polygon(window.activePolygonCoords, {
        color: color,
        fillColor: color,
        fillOpacity: 0.25,
        weight: 3,
        dashArray: '3, 3'
      }).addTo(window.mobileMap);
    }
  };

  window.drawMobileCercadoBoundary = function() {
    if (!window.mobileMap) return;
    if (window.boundaryLayer) {
      window.mobileMap.removeLayer(window.boundaryLayer);
    }
    window.boundaryLayer = window.drawCercadoBoundaryOnMap(window.mobileMap);
  };

  window.drawSectorBoundaries = function() {
    if (!window.mobileMap) return;
    if (window.mobileSectorLayer) {
      window.mobileMap.removeLayer(window.mobileSectorLayer);
    }
    window.mobileSectorLayer = window.drawSectorsOnMap(window.mobileMap);
  };

  window.toggleMobileSectorsVisibility = function() {
    window.sectorsVisible = !window.sectorsVisible;
    const btn = document.getElementById('toggle-sectors-btn');
    if (window.sectorsVisible) {
      if (window.mobileSectorLayer) window.mobileMap.addLayer(window.mobileSectorLayer);
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-eye-slash"></i> Ocultar Sectores';
        btn.style.background = 'rgba(18,24,56,0.95)';
      }
      window.showToast('Sectores visibles');
    } else {
      if (window.mobileSectorLayer) window.mobileMap.removeLayer(window.mobileSectorLayer);
      if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-eye"></i> Mostrar Sectores';
        btn.style.background = 'rgba(18,24,56,0.7)';
      }
      window.showToast('Sectores ocultos');
    }
  };

  window.changeMobileMapStyle = function(style) {
    window.currentMobileStyle = style;
    if (!window.mobileMap || !window.MOBILE_TILE_LAYERS) return;
    window.mobileMap.eachLayer(layer => {
      if (layer instanceof L.TileLayer) {
        window.mobileMap.removeLayer(layer);
      }
    });
    L.tileLayer(window.MOBILE_TILE_LAYERS[style], {
      maxZoom: 19
    }).addTo(window.mobileMap);
  };

  window.updateAllMapThemes = function(isLight) {
    const basemapUrl = isLight 
      ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    if (window.mobileMap) {
      window.mobileMap.eachLayer(layer => {
        if (layer instanceof L.TileLayer) {
          window.mobileMap.removeLayer(layer);
        }
      });
      L.tileLayer(basemapUrl, { maxZoom: 19 }).addTo(window.mobileMap);
    }

    if (window.adminMiniMap) {
      window.adminMiniMap.eachLayer(layer => {
        if (layer instanceof L.TileLayer) {
          window.adminMiniMap.removeLayer(layer);
        }
      });
      L.tileLayer(basemapUrl, { maxZoom: 19 }).addTo(window.adminMiniMap);
    }
  };

  window.renderMobileMapLocations = function() {
    if (!window.mobileMap) return;
    if (!window.mobileLocationsLayer) {
      window.mobileLocationsLayer = L.layerGroup().addTo(window.mobileMap);
    } else {
      window.mobileLocationsLayer.clearLayers();
    }

    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const filtered = window.currentMobileFilter === 'all' 
      ? all 
      : all.filter(loc => loc.type === window.currentMobileFilter);

    const typeColors = { EMPRESA: '#818cf8', FABRICA: '#fbbf24', RESTAURANTE: '#34d399', CASA: '#67e8f9', OTRO: '#cbd5e1' };
    const typeIcons = { EMPRESA: '🏢', FABRICA: '🏭', RESTAURANTE: '🍽️', CASA: '🏠', OTRO: '📍' };

    filtered.forEach(loc => {
      const color = typeColors[loc.type] || '#cbd5e1';
      const icon = typeIcons[loc.type] || '📍';

      if (loc.polygon && loc.polygon.length > 5) {
        try {
          const coords = JSON.parse(loc.polygon);
          L.polygon(coords, {
            color: color,
            fillColor: color,
            fillOpacity: 0.15,
            weight: 2,
            interactive: true
          }).addTo(window.mobileLocationsLayer).bindPopup(`
            <div class="popup-title">${icon} ${loc.name}</div>
            <div class="popup-detail"><strong>Tipo:</strong> ${loc.type}</div>
            <div class="popup-detail"><strong>Dirección:</strong> ${loc.address || 'Sin dirección'}</div>
            <div class="popup-detail" style="font-size:10px; color:var(--text-sub); margin-top:6px;">Registrado por: ${typeof window.formatRegisteredByUser === 'function' ? window.formatRegisteredByUser(loc.registered_by_name) : (loc.registered_by_name || 'Desconocido')}</div>
            <div style="margin-top:8px;">
              <button class="btn btn-secondary btn-sm" style="width:100%; font-size:11px; padding:6px; cursor:pointer;" onclick="showMobileReadOnlyLocationDetails('${loc.id}')">
                <i class="fa-solid fa-info-circle"></i> Más información
              </button>
            </div>
          `);
        } catch(e) {
          console.error('Error drawing polygon:', e);
        }
      }

      const marker = L.circleMarker([loc.latitude, loc.longitude], {
        radius: 8,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95
      }).addTo(window.mobileLocationsLayer);

      marker.bindPopup(`
        <div class="popup-title">${icon} ${loc.name}</div>
        <div class="popup-detail"><strong>Tipo:</strong> ${loc.type}</div>
        <div class="popup-detail"><strong>Dirección:</strong> ${loc.address || 'Sin dirección'}</div>
        <div class="popup-detail" style="font-size:10px; color:var(--text-sub); margin-top:6px;">Registrado por: ${typeof window.formatRegisteredByUser === 'function' ? window.formatRegisteredByUser(loc.registered_by_name) : (loc.registered_by_name || 'Desconocido')}</div>
        <div style="margin-top:8px;">
          <button class="btn btn-secondary btn-sm" style="width:100%; font-size:11px; padding:6px; cursor:pointer;" onclick="showMobileReadOnlyLocationDetails('${loc.id}')">
            <i class="fa-solid fa-info-circle"></i> Más información
          </button>
        </div>
      `);
    });
  };

  window.initMobileMapControls = function() {
    const expandBtn = document.getElementById('btn-map-expand-filters');
    const drawer = document.getElementById('map-filters-drawer');
    if (expandBtn && drawer) {
      expandBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = drawer.style.display === 'none';
        drawer.style.display = isHidden ? 'flex' : 'none';
        expandBtn.style.color = isHidden ? 'var(--accent)' : 'var(--text-sub)';
      });
    }

    const styleBtns = document.querySelectorAll('.mobile-style-btn');
    styleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        styleBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const style = btn.getAttribute('data-style');
        window.changeMobileMapStyle(style);
      });
    });

    const filterChips = document.querySelectorAll('.mobile-filter-chip');
    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        filterChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        window.currentMobileFilter = chip.getAttribute('data-filter');
        window.renderMobileMapLocations();
      });
    });
  };

  window.initMapSearch = function() {
    const searchInput = document.getElementById('map-search-input');
    const resultsDiv = document.getElementById('map-search-results');
    if (!searchInput || !resultsDiv) return;

    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLowerCase();
      if (!query) {
        resultsDiv.style.display = 'none';
        return;
      }

      const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
      const matches = all.filter(loc => 
        loc.name.toLowerCase().includes(query) || 
        (loc.address && loc.address.toLowerCase().includes(query))
      ).slice(0, 5);

      if (matches.length === 0) {
        resultsDiv.innerHTML = '<div style="color:var(--text-sub); padding:8px; font-size:12px; text-align:center;">No hay resultados</div>';
        resultsDiv.style.display = 'block';
        return;
      }

      resultsDiv.innerHTML = matches.map(loc => `
        <div class="search-result-item" data-id="${loc.id}" style="padding:8px 12px; border-bottom:1px solid var(--border); cursor:pointer; font-size:12px; color:var(--text-main); display:flex; justify-content:space-between; align-items:center;">
          <span>${loc.name}</span>
          <span style="font-size:10px; color:var(--text-sub);">${loc.type}</span>
        </div>
      `).join('');
      resultsDiv.style.display = 'block';

      resultsDiv.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
          const id = item.getAttribute('data-id');
          const loc = all.find(l => l.id === id);
          if (loc && window.mobileMap) {
            window.mobileMap.setView([loc.latitude, loc.longitude], 18);
            resultsDiv.style.display = 'none';
            searchInput.value = loc.name;

            window.mobileLocationsLayer.eachLayer(layer => {
              if (layer instanceof L.CircleMarker && layer.getLatLng().lat === loc.latitude && layer.getLatLng().lng === loc.longitude) {
                layer.openPopup();
              }
            });
          }
        });
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#map-search-input') && !e.target.closest('#map-search-results')) {
        resultsDiv.style.display = 'none';
      }
    });
  };

  // 3. Sector picker drawer (Only on map screen)
  window.initMobileSectorListeners = function() {
    const toggleBtn = document.getElementById('sector-picker-toggle');
    const closeBtn = document.getElementById('btn-close-sector-picker');
    const undoBtn = document.getElementById('btn-mobile-undo-sector');
    const clearBtn = document.getElementById('btn-mobile-clear-sector');
    const copyBtn = document.getElementById('btn-mobile-copy-sector');
    const mainToggleBtn = document.getElementById('toggle-sectors-btn');

    if (mainToggleBtn) {
      const newMainToggleBtn = mainToggleBtn.cloneNode(true);
      mainToggleBtn.parentNode.replaceChild(newMainToggleBtn, mainToggleBtn);
      newMainToggleBtn.addEventListener('click', () => {
        window.toggleMobileSectorsVisibility();
      });
    }

    if (toggleBtn) {
      const newToggleBtn = toggleBtn.cloneNode(true);
      toggleBtn.parentNode.replaceChild(newToggleBtn, toggleBtn);
      newToggleBtn.addEventListener('click', () => {
        window.toggleMobileSectorPicker();
      });
    }

    if (closeBtn) {
      const newCloseBtn = closeBtn.cloneNode(true);
      closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);
      newCloseBtn.addEventListener('click', () => {
        window.toggleMobileSectorPicker();
      });
    }

    if (undoBtn) {
      const newUndoBtn = undoBtn.cloneNode(true);
      undoBtn.parentNode.replaceChild(newUndoBtn, undoBtn);
      newUndoBtn.addEventListener('click', () => {
        window.undoMobileSectorPoint();
      });
    }

    if (clearBtn) {
      const newClearBtn = clearBtn.cloneNode(true);
      clearBtn.parentNode.replaceChild(newClearBtn, clearBtn);
      newClearBtn.addEventListener('click', () => {
        window.clearMobileSectorPoints();
        window.showToast('Trazos del sector borrados');
      });
    }

    if (copyBtn) {
      const newCopyBtn = copyBtn.cloneNode(true);
      copyBtn.parentNode.replaceChild(newCopyBtn, copyBtn);
      newCopyBtn.addEventListener('click', () => {
        window.copyMobileSectorCoords();
      });
    }
  };

  window.toggleMobileSectorPicker = function() {
    window.sectorPickerActive = !window.sectorPickerActive;
    const panel = document.getElementById('sector-picker-panel');
    const toggleBtn = document.getElementById('sector-picker-toggle');
    if (!panel || !toggleBtn) return;

    const mapEl = document.getElementById('mobile-map');
    if (window.sectorPickerActive) {
      panel.style.display = 'block';
      toggleBtn.style.background = 'linear-gradient(135deg,#dc2626,#b91c1c)';
      toggleBtn.innerHTML = '<i class="fa-solid fa-xmark"></i> Cerrar Trazador';
      window.showToast('Trazador activo: toca el mapa para agregar vértices');
      if (mapEl) mapEl.classList.add('map-drawing-active');
    } else {
      panel.style.display = 'none';
      toggleBtn.style.background = 'linear-gradient(135deg,#2563eb,#7c3aed)';
      toggleBtn.innerHTML = '<i class="fa-solid fa-draw-polygon"></i> Trazar Sector';
      if (mapEl) mapEl.classList.remove('map-drawing-active');
    }
  };

  window.addSectorPickerPoint = function(latlng) {
    if (!window.sectorPickerActive) return;
    const pt = [latlng.lat, latlng.lng];
    window.sectorPickerPoints.push(pt);

    const marker = L.circleMarker(latlng, {
      radius: 6,
      color: '#f59e0b',
      fillColor: '#fbbf24',
      fillOpacity: 1,
      weight: 2
    }).addTo(window.mobileMap);

    marker.bindTooltip(`#${window.sectorPickerPoints.length}`, {
      permanent: true,
      direction: 'top',
      className: 'sector-tooltip',
      offset: [0, -8]
    });
    window.sectorPickerMarkers.push(marker);

    window.renderMobileSectorPickerPreview();
    window.renderMobileSectorPickerCoordsList();
  };

  window.renderMobileSectorPickerPreview = function() {
    if (window.sectorPickerPolyline) { window.mobileMap.removeLayer(window.sectorPickerPolyline); window.sectorPickerPolyline = null; }
    if (window.sectorPickerPolygon) { window.mobileMap.removeLayer(window.sectorPickerPolygon); window.sectorPickerPolygon = null; }
    if (window.sectorPickerPoints.length < 2) return;

    if (window.sectorPickerPoints.length >= 3) {
      window.sectorPickerPolygon = L.polygon(window.sectorPickerPoints, {
        color: '#f59e0b',
        fillColor: '#f59e0b',
        fillOpacity: 0.15,
        weight: 2,
        dashArray: '6,4'
      }).addTo(window.mobileMap);
    } else {
      window.sectorPickerPolyline = L.polyline(window.sectorPickerPoints, {
        color: '#f59e0b',
        weight: 2,
        dashArray: '6,4'
      }).addTo(window.mobileMap);
    }
  };

  window.renderMobileSectorPickerCoordsList = function() {
    const countEl = document.getElementById('sector-picker-count');
    const listEl = document.getElementById('sector-picker-coords');
    if (!countEl || !listEl) return;

    countEl.textContent = window.sectorPickerPoints.length;

    if (window.sectorPickerPoints.length === 0) {
      listEl.innerHTML = '<span style="color:#64748b;">Sin puntos aún...</span>';
      return;
    }

    listEl.innerHTML = window.sectorPickerPoints.map((pt, i) =>
      `<div style="display:flex;justify-content:space-between;align-items:center;padding:2px 0;border-bottom:1px solid rgba(100,116,139,0.15);">` +
      `<span><span style="color:#f59e0b;font-weight:700;">${i + 1}.</span> ${pt[0].toFixed(6)},${pt[1].toFixed(6)}</span>` +
      `<button onclick="window.removeMobileSectorPoint(${i})" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:10px;padding:0 2px;" title="Quitar"><i class="fa-solid fa-xmark"></i></button>` +
      `</div>`
    ).join('');
  };

  window.undoMobileSectorPoint = function() {
    if (window.sectorPickerPoints.length === 0) return;
    window.sectorPickerPoints.pop();
    const m = window.sectorPickerMarkers.pop();
    if (m) window.mobileMap.removeLayer(m);
    window.renderMobileSectorPickerPreview();
    window.renderMobileSectorPickerCoordsList();
  };

  window.removeMobileSectorPoint = function(index) {
    window.sectorPickerPoints.splice(index, 1);
    const m = window.sectorPickerMarkers.splice(index, 1)[0];
    if (m) window.mobileMap.removeLayer(m);
    // Renumber remaining markers
    window.sectorPickerMarkers.forEach((mk, i) => {
      mk.unbindTooltip();
      mk.bindTooltip(`#${i + 1}`, { permanent: true, direction: 'top', className: 'sector-tooltip', offset: [0, -8] });
    });
    window.renderMobileSectorPickerPreview();
    window.renderMobileSectorPickerCoordsList();
  };

  window.clearMobileSectorPoints = function() {
    window.sectorPickerPoints = [];
    window.sectorPickerMarkers.forEach(m => window.mobileMap.removeLayer(m));
    window.sectorPickerMarkers = [];
    if (window.sectorPickerPolyline) { window.mobileMap.removeLayer(window.sectorPickerPolyline); window.sectorPickerPolyline = null; }
    if (window.sectorPickerPolygon) { window.mobileMap.removeLayer(window.sectorPickerPolygon); window.sectorPickerPolygon = null; }
    window.renderMobileSectorPickerCoordsList();
  };

  window.copyMobileSectorCoords = function() {
    if (window.sectorPickerPoints.length === 0) {
      window.showToast('No hay puntos para copiar', 'rose');
      return;
    }
    const text = window.sectorPickerPoints.map(pt => `${pt[0].toFixed(6)},${pt[1].toFixed(6)}`).join('\n');
    navigator.clipboard.writeText(text).then(() => {
      window.showToast(`${window.sectorPickerPoints.length} coordenadas copiadas al portapapeles ✓`);
    }).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      window.showToast(`${window.sectorPickerPoints.length} coordenadas copiadas ✓`);
    });
  };

  window.reverseGeocode = async function(lat, lng, addressFieldId) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`, {
        headers: { 'Accept-Language': 'es' }
      });
      if (res.ok) {
        const data = await res.json();
        const addressField = document.getElementById(addressFieldId);
        if (addressField) {
          let addr = '';
          if (data.address) {
            const road = data.address.road || data.address.pedestrian || data.address.path || data.address.footway || '';
            const house = data.address.house_number || '';
            const district = data.address.suburb || data.address.neighbourhood || data.address.residential || '';
            if (road) {
              addr = road;
              if (house) addr += ' ' + house;
              if (district) addr += ', ' + district;
            } else if (district) {
              addr = district;
            } else {
              addr = data.display_name ? data.display_name.split(',')[0] : '';
            }
          } else {
            addr = data.display_name ? data.display_name.split(',')[0] : '';
          }
          addressField.value = addr;
          addressField.dispatchEvent(new Event('change'));
        }
      }
    } catch(e) {
      console.warn("Reverse geocode error:", e);
    }
  };

  window.refreshSubMapExistingRecords = function(mapInstance, layerName) {
    if (!mapInstance) return;
    const propName = layerName || '_existingRecordsLayer';
    if (!mapInstance[propName]) {
      mapInstance[propName] = L.layerGroup().addTo(mapInstance);
    } else {
      mapInstance[propName].clearLayers();
    }
    const layerGroup = mapInstance[propName];
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    const typeColors = { EMPRESA: '#818cf8', FABRICA: '#fbbf24', RESTAURANTE: '#34d399', CASA: '#67e8f9', OTRO: '#cbd5e1' };
    const typeIcons = { EMPRESA: '🏢', FABRICA: '🏭', RESTAURANTE: '🍽️', CASA: '🏠', OTRO: '📍' };

    all.forEach(loc => {
      if (!loc.latitude || !loc.longitude) return;
      const color = typeColors[loc.type] || '#cbd5e1';
      const icon = typeIcons[loc.type] || '📍';

      if (loc.polygon && loc.polygon.length > 5) {
        try {
          const coords = JSON.parse(loc.polygon);
          L.polygon(coords, {
            color: color,
            fillColor: color,
            fillOpacity: 0.15,
            weight: 1.5,
            interactive: true
          }).addTo(layerGroup).bindPopup(`
            <div class="popup-title" style="font-size:11px; font-weight:700;">${icon} ${loc.name}</div>
            <div style="font-size:10px; color:var(--text-sub);">Tipo: ${loc.type}</div>
          `);
        } catch(e) {}
      }

      L.circleMarker([loc.latitude, loc.longitude], {
        radius: 5,
        fillColor: color,
        color: '#ffffff',
        weight: 1,
        opacity: 0.8,
        fillOpacity: 0.8,
        interactive: true
      }).addTo(layerGroup).bindPopup(`
        <div class="popup-title" style="font-size:11px; font-weight:700;">${icon} ${loc.name}</div>
        <div style="font-size:10px; color:var(--text-sub);">Tipo: ${loc.type}</div>
      `);
    });
  };

  // 6. Common drawing tools
  window.startMobileDrawing = function() {
    window.isDrawingMode = true;
    window.tempDrawPoints = [];
    window.tempDrawMarkers = [];
    
    const drawingBar = document.getElementById('mobile-drawing-bar');
    if (drawingBar) drawingBar.style.display = 'flex';
    window.showToast('Modo de límites activo: Marca esquinas de la propiedad en el mapa');

    const mapEl = document.getElementById('mobile-map');
    if (mapEl) mapEl.classList.add('map-drawing-active');
  };

  window.addMobileDrawingVertex = function(latlng) {
    window.tempDrawPoints.push([latlng.lat, latlng.lng]);
    
    const marker = L.circleMarker(latlng, {
      radius: 7,
      fillColor: '#8b5cf6',
      color: '#ffffff',
      weight: 2,
      fillOpacity: 1
    }).addTo(window.mobileMap);

    window.tempDrawMarkers.push(marker);

    if (window.tempDrawPolyline) {
      window.mobileMap.removeLayer(window.tempDrawPolyline);
    }
    window.tempDrawPolyline = L.polyline(window.tempDrawPoints, {
      color: '#8b5cf6',
      weight: 3,
      dashArray: '5, 5'
    }).addTo(window.mobileMap);
  };

  window.finishMobileDrawing = function() {
    if (window.tempDrawPoints.length < 3) {
      window.showToast('Error: Debes colocar al menos 3 vértices', 'rose');
      return;
    }

    window.activePolygonCoords = [...window.tempDrawPoints];
    window.cleanupMobileDrawingLayers();

    window.isDrawingMode = false;
    const drawingBar = document.getElementById('mobile-drawing-bar');
    if (drawingBar) drawingBar.style.display = 'none';

    const mapEl = document.getElementById('mobile-map');
    if (mapEl) mapEl.classList.remove('map-drawing-active');

    let sumLat = 0; let sumLng = 0;
    window.activePolygonCoords.forEach(pt => {
      sumLat += pt[0];
      sumLng += pt[1];
    });
    window.activeLat = sumLat / window.activePolygonCoords.length;
    window.activeLng = sumLng / window.activePolygonCoords.length;
    
    const gpsDisplay = document.getElementById('gps-display');
    if (gpsDisplay) {
      gpsDisplay.textContent = `${window.activeLat.toFixed(6)}, ${window.activeLng.toFixed(6)} (Centrado)`;
    }

    const polyStatus = document.getElementById('place-polygon-status');
    if (polyStatus) polyStatus.value = `${window.activePolygonCoords.length} esquinas definidas`;
    const clearBtn = document.getElementById('btn-mobile-clear');
    if (clearBtn) clearBtn.style.display = 'inline-flex';

    window.showToast('Límites trazados con éxito');

    const registerTab = Array.from(document.querySelectorAll('.nav-btn')).find(btn => btn.getAttribute('data-screen') === 'screen-register');
    if (registerTab) registerTab.click();
  };

  window.cancelMobileDrawing = function() {
    window.cleanupMobileDrawingLayers();
    window.isDrawingMode = false;
    const drawingBar = document.getElementById('mobile-drawing-bar');
    if (drawingBar) drawingBar.style.display = 'none';

    const mapEl = document.getElementById('mobile-map');
    if (mapEl) mapEl.classList.remove('map-drawing-active');
    
    const registerTab = Array.from(document.querySelectorAll('.nav-btn')).find(btn => btn.getAttribute('data-screen') === 'screen-register');
    if (registerTab) registerTab.click();
  };

  window.cleanupMobileDrawingLayers = function() {
    window.tempDrawMarkers.forEach(m => window.mobileMap.removeLayer(m));
    window.tempDrawMarkers = [];
    if (window.tempDrawPolyline) {
      window.mobileMap.removeLayer(window.tempDrawPolyline);
      window.tempDrawPolyline = null;
    }
    window.tempDrawPoints = [];
  };

  window.startGpsTracking = function() {
    const gpsDisplay = document.getElementById('gps-display');
    const gpsDot = document.getElementById('gps-dot');
    const gpsStatusText = document.getElementById('gps-status-text');

    if (!("geolocation" in navigator)) {
      if (gpsDisplay) gpsDisplay.textContent = 'GPS no disponible';
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    navigator.geolocation.watchPosition(
      (position) => {
        window.activeLat = position.coords.latitude;
        window.activeLng = position.coords.longitude;

        if (gpsDisplay) gpsDisplay.textContent = `${window.activeLat.toFixed(6)}, ${window.activeLng.toFixed(6)}`;
        if (gpsDot) gpsDot.classList.add('active');
        if (gpsStatusText) gpsStatusText.textContent = 'Conectado (GPS)';
        
        if (typeof window.updateMapMarker === 'function') {
          window.updateMapMarker();
        }
        if (typeof window.updateRegisterMapMarker === 'function') {
          window.updateRegisterMapMarker();
        }
      },
      (err) => {
        console.warn('GPS Error: ', err.message);
        window.activeLat = -12.062 + (Math.random() - 0.5) * 0.005;
        window.activeLng = -77.040 + (Math.random() - 0.5) * 0.005;
        if (gpsDisplay) gpsDisplay.textContent = `${window.activeLat.toFixed(6)}, ${window.activeLng.toFixed(6)} (Simulado)`;
        if (gpsDot) gpsDot.classList.add('active');
        if (gpsStatusText) gpsStatusText.textContent = 'Modo Simulación';
        
        if (typeof window.updateMapMarker === 'function') {
          window.updateMapMarker();
        }
        if (typeof window.updateRegisterMapMarker === 'function') {
          window.updateRegisterMapMarker();
        }
      },
      options
    );
  };

  // Centra cualquier instancia de mapa Leaflet en la ubicación GPS actual
  window.centerMapOnGps = function(mapInstance) {
    if (!mapInstance) {
      window.showToast && window.showToast('El mapa no está listo aún', 'rose');
      return;
    }
    if (window.activeLat && window.activeLng) {
      mapInstance.setView([window.activeLat, window.activeLng], 17, { animate: true });
      window.showToast && window.showToast('Centrando en tu ubicación');
    } else {
      window.showToast && window.showToast('GPS aún no disponible', 'rose');
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            mapInstance.setView([pos.coords.latitude, pos.coords.longitude], 17, { animate: true });
            window.showToast && window.showToast('Centrando en tu ubicación');
          },
          () => { window.showToast && window.showToast('No se pudo obtener ubicación GPS', 'rose'); },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.startGpsTracking === 'function') {
      window.startGpsTracking();
    }
    if (typeof window.initMobileSectorListeners === 'function') {
      window.initMobileSectorListeners();
    }
  });
})();