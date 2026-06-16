// Admin Dashboard, Charts, and User Management module
(function() {
  window.adminMiniMap = null;
  window.adminMiniMapMarkers = L.layerGroup();
  window.adminMiniBoundaryLayer = null;
  window.adminHeatLayer = null;

  window.adminModalMap = null;
  window.adminModalMapLayers = L.layerGroup();
  window.adminModalMapMarker = null;

  window.adminTypesChart = null;
  window.adminUsersChart = null;

  window.loadAdminDashboard = function() {
    const all = JSON.parse(localStorage.getItem(window.STORAGE_KEY) || '[]');
    
    const totalEl = document.getElementById('admin-stat-total');
    const avgFloorsEl = document.getElementById('admin-stat-avg-floors');
    const usersEl = document.getElementById('admin-stat-users');
    
    if (totalEl) totalEl.textContent = all.length;
    
    const brigadistas = (window.LOCAL_USERS || []).filter(u => u.role !== 'SUPERADMIN');
    if (usersEl) usersEl.textContent = brigadistas.length;
    
    const avg = all.length > 0 ? (all.reduce((sum, r) => sum + (parseInt(r.floors) || 1), 0) / all.length) : 0;
    if (avgFloorsEl) avgFloorsEl.textContent = avg.toFixed(1);

    // Render Chart.js charts
    initAdminDashboardCharts(all);

    // Render Control Mini-Map
    initAdminMiniMap(all);
  };

  function initAdminDashboardCharts(all) {
    const typesCount = { CASA: 0, EMPRESA: 0, FABRICA: 0, RESTAURANTE: 0, OTRO: 0 };
    all.forEach(r => {
      if (typesCount[r.type] !== undefined) typesCount[r.type]++;
      else typesCount.OTRO++;
    });

    const canvasTypes = document.getElementById('admin-chart-types');
    if (canvasTypes) {
      const ctxTypes = canvasTypes.getContext('2d');
      if (window.adminTypesChart) window.adminTypesChart.destroy();
      window.adminTypesChart = new Chart(ctxTypes, {
        type: 'doughnut',
        data: {
          labels: ['Casa', 'Empresa', 'Fábrica', 'Restaurante', 'Otro'],
          datasets: [{
            data: [typesCount.CASA, typesCount.EMPRESA, typesCount.FABRICA, typesCount.RESTAURANTE, typesCount.OTRO],
            backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#94a3b8'],
            borderWidth: 1,
            borderColor: '#121838'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: '#f8fafc', font: { size: 9, family: 'Outfit' } }
            }
          }
        }
      });
    }

    const userCounts = {};
    all.forEach(r => {
      const name = r.registered_by_name || 'Desconocido';
      userCounts[name] = (userCounts[name] || 0) + 1;
    });

    const userLabels = Object.keys(userCounts);
    const userData = Object.values(userCounts);

    const canvasUsers = document.getElementById('admin-chart-users');
    if (canvasUsers) {
      const ctxUsers = canvasUsers.getContext('2d');
      if (window.adminUsersChart) window.adminUsersChart.destroy();
      window.adminUsersChart = new Chart(ctxUsers, {
        type: 'bar',
        data: {
          labels: userLabels.length > 0 ? userLabels : ['Sin datos'],
          datasets: [{
            label: 'Registros',
            data: userData.length > 0 ? userData : [0],
            backgroundColor: 'rgba(99, 102, 241, 0.7)',
            borderColor: '#8b5cf6',
            borderWidth: 1,
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: '#f8fafc', font: { size: 8, family: 'Outfit' } }, grid: { display: false } },
            y: { ticks: { color: '#f8fafc', font: { size: 8, family: 'Outfit' }, stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } }
          },
          plugins: {
            legend: { display: false }
          }
        }
      });
    }
  }

  function initAdminMiniMap(all) {
    const miniMapContainer = document.getElementById('admin-mini-map');
    if (!miniMapContainer) return;

    if (window.adminMiniMap) {
      window.adminMiniMap.invalidateSize();
      if (window.adminHeatLayer) {
        window.adminMiniMap.removeLayer(window.adminHeatLayer);
        window.adminHeatLayer = null;
      }
    } else {
      window.adminMiniMap = L.map('admin-mini-map', {
        zoomControl: false,
        attributionControl: false
      }).setView([-12.062, -77.040], 14);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
      }).addTo(window.adminMiniMap);

      if (typeof window.drawCercadoBoundaryOnMap === 'function') {
        window.drawCercadoBoundaryOnMap(window.adminMiniMap);
      }
      if (typeof window.drawSectorsOnMap === 'function') {
        window.drawSectorsOnMap(window.adminMiniMap);
      }
    }

    const heatPoints = [];
    all.forEach(loc => {
      if (loc.latitude && loc.longitude) {
        heatPoints.push([parseFloat(loc.latitude), parseFloat(loc.longitude), 1.0]);
      }
    });

    if (heatPoints.length > 0) {
      if (typeof L.heatLayer === 'function') {
        window.adminHeatLayer = L.heatLayer(heatPoints, {
          radius: 25,
          blur: 15,
          maxZoom: 17
        }).addTo(window.adminMiniMap);
      } else {
        console.warn('L.heatLayer is not loaded');
      }

      const latlngs = heatPoints.map(p => [p[0], p[1]]);
      const bounds = L.latLngBounds(latlngs);
      if (bounds.isValid()) {
        window.adminMiniMap.fitBounds(bounds.pad(0.1));
      }
    }
  }

  // Admin users manager
  window.initAdminUserListeners = function() {
    const registerBtn = document.getElementById('btn-register-user');
    if (registerBtn) {
      // Clear previous click listeners to avoid double binding
      const newBtn = registerBtn.cloneNode(true);
      registerBtn.parentNode.replaceChild(newBtn, registerBtn);

      newBtn.addEventListener('click', (e) => {
        try {
          const nameInput = document.getElementById('new-user-name');
          const usernameInput = document.getElementById('new-user-username');
          const passwordInput = document.getElementById('new-user-password');
          const roleSelect = document.getElementById('new-user-role');

          const name = nameInput ? nameInput.value.trim() : '';
          const username = usernameInput ? usernameInput.value.trim().toLowerCase() : '';
          const password = passwordInput ? passwordInput.value : '';
          const role = roleSelect ? roleSelect.value : '';

          if (!name || !username || !password || !role) {
            window.showToast('⚠️ Por favor complete todos los campos', 'rose');
            return;
          }

          if (password.length < 6) {
            window.showToast('⚠️ La contraseña debe tener al menos 6 caracteres', 'rose');
            return;
          }

          const currentUserRole = (window.user && window.user.role) ? window.user.role.toUpperCase() : '';
          if (currentUserRole === 'ADMIN' && (role === 'ADMIN' || role === 'SUPERADMIN')) {
            window.showToast('⚠️ No tienes permiso para crear cuentas de Administrador o Superadmin', 'rose');
            return;
          }

          if (!Array.isArray(window.LOCAL_USERS)) {
            window.LOCAL_USERS = [];
          }

          if (window.LOCAL_USERS.some(u => (u.username || u.email || '').toLowerCase() === username)) {
            window.showToast('⚠️ El usuario ya está registrado', 'rose');
            return;
          }

          // Disable button to prevent double submit/lag
          newBtn.disabled = true;
          const originalText = newBtn.innerHTML;
          newBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Registrando...';

          const newUser = {
            id: 'u_' + Date.now(),
            name: name,
            username: username,
            password: password,
            role: role,
            needs_upload: true,
            created_at: new Date().toISOString()
          };

          window.LOCAL_USERS.push(newUser);
          localStorage.setItem('geolima_users', JSON.stringify(window.LOCAL_USERS));

          // Clear form inputs immediately
          if (nameInput) nameInput.value = '';
          if (usernameInput) usernameInput.value = '';
          if (passwordInput) passwordInput.value = '';
          if (roleSelect) roleSelect.selectedIndex = 0;
          const form = document.getElementById('admin-user-form');
          if (form) form.reset();

          // Beautiful success popup helper
          const showSuccessPopup = (onConfirm) => {
            const overlay = document.createElement('div');
            overlay.style.position = 'fixed';
            overlay.style.top = '0';
            overlay.style.left = '0';
            overlay.style.width = '100vw';
            overlay.style.height = '100vh';
            overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.6)';
            overlay.style.backdropFilter = 'blur(8px)';
            overlay.style.webkitBackdropFilter = 'blur(8px)';
            overlay.style.zIndex = '99999';
            overlay.style.display = 'flex';
            overlay.style.alignItems = 'center';
            overlay.style.justifyContent = 'center';
            overlay.style.opacity = '0';
            overlay.style.transition = 'opacity 0.25s ease';

            const card = document.createElement('div');
            card.style.background = 'var(--bg-surface, #ffffff)';
            card.style.border = '1px solid var(--border, rgba(255,255,255,0.08))';
            card.style.borderRadius = '16px';
            card.style.padding = '24px';
            card.style.width = '88%';
            card.style.maxWidth = '340px';
            card.style.textAlign = 'center';
            card.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 10px 10px -5px rgba(0, 0, 0, 0.3)';
            card.style.transform = 'scale(0.85)';
            card.style.transition = 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)';

            const iconContainer = document.createElement('div');
            iconContainer.style.width = '60px';
            iconContainer.style.height = '60px';
            iconContainer.style.backgroundColor = 'rgba(16, 185, 129, 0.15)';
            iconContainer.style.color = '#10b981';
            iconContainer.style.borderRadius = '50%';
            iconContainer.style.display = 'flex';
            iconContainer.style.alignItems = 'center';
            iconContainer.style.justifyContent = 'center';
            iconContainer.style.margin = '0 auto 16px auto';
            iconContainer.style.fontSize = '26px';
            iconContainer.innerHTML = '<i class="fa-solid fa-circle-check"></i>';

            const titleEl = document.createElement('h3');
            titleEl.innerText = '¡Registro Exitoso!';
            titleEl.style.margin = '0 0 8px 0';
            titleEl.style.fontSize = '18px';
            titleEl.style.fontWeight = '700';
            titleEl.style.color = 'var(--text-main, #000000)';

            const msgEl = document.createElement('p');
            msgEl.innerText = `El usuario "${name}" ha sido creado con éxito en el sistema local y se iniciará la sincronización.`;
            msgEl.style.margin = '0 0 20px 0';
            msgEl.style.fontSize = '13px';
            msgEl.style.color = 'var(--text-sub, #666666)';
            msgEl.style.lineHeight = '1.5';

            const btn = document.createElement('button');
            btn.innerText = 'Aceptar';
            btn.style.width = '100%';
            btn.style.padding = '12px';
            btn.style.backgroundColor = '#10b981';
            btn.style.color = '#ffffff';
            btn.style.border = 'none';
            btn.style.borderRadius = '8px';
            btn.style.fontSize = '14px';
            btn.style.fontWeight = '600';
            btn.style.cursor = 'pointer';
            btn.style.transition = 'background-color 0.2s';

            btn.onmouseover = () => { btn.style.backgroundColor = '#059669'; };
            btn.onmouseout = () => { btn.style.backgroundColor = '#10b981'; };

            card.appendChild(iconContainer);
            card.appendChild(titleEl);
            card.appendChild(msgEl);
            card.appendChild(btn);
            overlay.appendChild(card);
            document.body.appendChild(overlay);

            requestAnimationFrame(() => {
              overlay.style.opacity = '1';
              card.style.transform = 'scale(1)';
            });

            const handleClose = () => {
              overlay.style.opacity = '0';
              card.style.transform = 'scale(0.85)';
              setTimeout(() => {
                overlay.remove();
                if (typeof onConfirm === 'function') {
                  onConfirm();
                }
              }, 250);
            };

            btn.addEventListener('click', handleClose);
          };

          showSuccessPopup(() => {
            // Restore button state
            newBtn.disabled = false;
            newBtn.innerHTML = originalText;

            window.renderAdminUsersList();

            if (typeof window.doSincronizacion === 'function') {
              window.doSincronizacion(true);
            }
          });

        } catch (err) {
          console.error("Error al registrar usuario:", err);
          window.showToast("⚠️ Error al registrar usuario: " + err.message, "rose");
          if (typeof newBtn !== 'undefined') {
            newBtn.disabled = false;
            newBtn.innerHTML = (typeof originalText !== 'undefined') ? originalText : '<i class="fa-solid fa-plus"></i> Registrar Usuario';
          }
        }
      });
    }

    // Role filter buttons listener
    const filterButtons = document.querySelectorAll('.btn-role-filter');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        // Remove active class from all filter buttons
        filterButtons.forEach(b => {
          b.classList.remove('active');
          b.style.background = 'rgba(255,255,255,0.04)';
          b.style.color = 'var(--text-sub)';
          b.style.border = '1px solid var(--border)';
        });
        
        // Add active class to clicked button
        btn.classList.add('active');
        btn.style.background = 'var(--accent)';
        btn.style.color = 'white';
        btn.style.border = 'none';
        
        // Set filter value and render
        window.activeUserRoleFilter = btn.getAttribute('data-role');
        window.renderAdminUsersList();
      });
    });
  };

  window.populateRoleSelect = function() {
    const select = document.getElementById('new-user-role');
    if (!select) return;
    
    const currentUserRole = (window.user && window.user.role) ? window.user.role.toUpperCase() : '';
    select.innerHTML = '';
    
    if (currentUserRole === 'SUPERADMIN') {
      select.innerHTML = `
        <option value="ADMIN">⚡ Administrador (Acceso Completo)</option>
        <option value="COORDINADOR">📋 Coordinador (Planifica)</option>
        <option value="CAMPAÑA">📣 Campaña (Registra/Visualiza)</option>
      `;
    } else if (currentUserRole === 'ADMIN') {
      select.innerHTML = `
        <option value="COORDINADOR">📋 Coordinador (Planifica)</option>
        <option value="CAMPAÑA">📣 Campaña (Registra/Visualiza)</option>
      `;
    }
  };

  window.renderAdminUsersList = function() {
    // Populate role selector dropdown dynamically
    window.populateRoleSelect();

    const listEl = document.getElementById('admin-users-list');
    if (!listEl) return;

    if (!Array.isArray(window.LOCAL_USERS)) {
      window.LOCAL_USERS = [];
    }

    let visibleUsers = window.LOCAL_USERS.filter(u => u.role && u.role.toUpperCase() !== 'SUPERADMIN');
    
    // Filter by selected role if set
    const currentFilter = window.activeUserRoleFilter || 'all';
    if (currentFilter !== 'all') {
      visibleUsers = visibleUsers.filter(u => u.role.toUpperCase() === currentFilter.toUpperCase());
    }

    if (visibleUsers.length === 0) {
      listEl.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-sub); font-size:12px; font-style:italic;">No hay usuarios en esta categoría</div>`;
      return;
    }

    // Ordenar por categorías: Administrador (ADMIN), Coordinador (COORDINADOR), Campaña (CAMPAÑA)
    const rolePriority = { ADMIN: 1, COORDINADOR: 2, 'CAMPAÑA': 3 };
    const sortedUsers = [...visibleUsers].sort((a, b) => {
      const pA = rolePriority[a.role.toUpperCase()] || 99;
      const pB = rolePriority[b.role.toUpperCase()] || 99;
      if (pA === pB) {
        return (a.name || '').localeCompare(b.name || '');
      }
      return pA - pB;
    });

    listEl.innerHTML = sortedUsers.map(u => {
      const isSelf = window.user && u.id === window.user.id;
      const isDefaultAdmin = u.email === 'admin@geolima.pe' || u.email === 'superadmin@geolima.pe' || u.username === 'admin' || u.username === 'superadmin';
      const currentUserRole = (window.user && window.user.role) ? window.user.role.toUpperCase() : '';
      const targetRole = u.role.toUpperCase();
      
      let canDelete = true;
      if (isSelf || isDefaultAdmin) {
        canDelete = false;
      }
      if (currentUserRole === 'ADMIN' && (targetRole === 'ADMIN' || targetRole === 'SUPERADMIN')) {
        canDelete = false;
      }

      const roleLabels = {
        SUPERADMIN: '🛡️ Super Admin',
        ADMIN: '⚡ Admin',
        COORDINADOR: '📋 Coordinador',
        'CAMPAÑA': '📣 Campaña'
      };
      
      const badgeClass = u.role ? u.role.toLowerCase().replace(/ñ/g, 'n').replace(/á/g, 'a') : 'campana';
      const roleLabel = roleLabels[targetRole] || u.role;

      return `
        <div class="admin-user-card" style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-surface); padding:10px 12px; border-radius:var(--radius-sm); border:1px solid var(--border);">
          <div>
            <div class="user-name" style="font-weight:600; font-size:13px; color:var(--text-main);">${u.name}</div>
            <div class="user-email" style="font-size:11px; color:var(--text-sub);">${u.username || u.email || ''}</div>
            <span class="role-badge ${badgeClass}" style="display:inline-block; font-size:9px; margin-top:4px;">${roleLabel}</span>
          </div>
          ${canDelete ? `
            <button onclick="window.deleteAdminUser('${u.id}')" style="background:rgba(244, 63, 94, 0.15); border:none; color:var(--rose); padding:6px 10px; border-radius:6px; font-size:12px; cursor:pointer;" title="Eliminar cuenta">
              <i class="fa-solid fa-trash"></i>
            </button>
          ` : ''}
        </div>
      `;
    }).join('');
  };

  window.deleteAdminUser = function(id) {
    if (confirm('¿Estás seguro de eliminar este usuario?')) {
      const deletedUsers = JSON.parse(localStorage.getItem('geolima_deleted_users') || '[]');
      deletedUsers.push(id);
      localStorage.setItem('geolima_deleted_users', JSON.stringify(deletedUsers));

      window.LOCAL_USERS = (window.LOCAL_USERS || []).filter(u => u.id !== id);
      localStorage.setItem('geolima_users', JSON.stringify(window.LOCAL_USERS));
      window.showToast('Usuario eliminado');
      window.renderAdminUsersList();

      if (typeof window.doSincronizacion === 'function') {
        window.doSincronizacion(true);
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.initAdminUserListeners();
    });
  } else {
    window.initAdminUserListeners();
  }
})();
