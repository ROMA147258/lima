// Authentication and Role-based UI module
// Single source of truth: window.LOCAL_USERS (populated by data.js from localStorage)
(function () {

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

    if (isCapacitor) {
      try {
        const capOptions = {
          url: url,
          method: method,
          headers: headers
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
        
        const response = await window.Capacitor.Plugins.CapacitorHttp.request(capOptions);
        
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
        console.error('CapacitorHttp native request failed in auth:', err);
        throw err;
      }
    } else {
      return originalFetch(url, { ...options, headers });
    }
  };

  // ── Permission matrix ─────────────────────────────────────────────────────
  const PERMISSIONS = {
    SUPERADMIN:  { createAdmin:true,  createUser:true,  editRecord:true,  deleteRecord:true,  viewDashboard:true,  scheduleAgenda:true,  viewAgenda:true,  register:true  },
    ADMIN:       { createAdmin:false, createUser:true,  editRecord:true,  deleteRecord:true,  viewDashboard:true,  scheduleAgenda:true,  viewAgenda:true,  register:true  },
    COORDINADOR: { createAdmin:false, createUser:false, editRecord:false, deleteRecord:false, viewDashboard:true,  scheduleAgenda:true,  viewAgenda:true,  register:true  },
    'CAMPAÑA':   { createAdmin:false, createUser:false, editRecord:false, deleteRecord:false, viewDashboard:true,  scheduleAgenda:false, viewAgenda:true,  register:true  },
  };

  window.userCan = function (action) {
    const role = (window.user && window.user.role) ? window.user.role.toUpperCase() : '';
    return !!(PERMISSIONS[role] && PERMISSIONS[role][action]);
  };

  // ── Role display ──────────────────────────────────────────────────────────
  const ROLE_LABEL = {
    SUPERADMIN:  '🛡️ Super Administrador',
    ADMIN:       '⚡ Administrador',
    COORDINADOR: '📋 Coordinador',
    'CAMPAÑA':   '📣 Campaña',
  };
  const ROLE_COLOR = {
    SUPERADMIN:  '#f59e0b',
    ADMIN:       '#a78bfa',
    COORDINADOR: '#34d399',
    'CAMPAÑA':   '#60a5fa',
  };

  // Always start on the login screen on app launch
  localStorage.removeItem('gs_user');
  localStorage.removeItem('gs_password');
  window.user = null;

  // ── User lookup — username OR email prefix OR full email ──────────────────
  function findUser(input, password) {
    const defaultUsers = [
      window.ROLE_SUPERADMIN,
      window.ROLE_ADMIN,
      window.ROLE_COORDINADOR,
      window.ROLE_CAMPANA
    ].filter(Boolean);

    const q = input.toLowerCase().trim();

    // 1. Prioritize direct check against default credentials
    const foundDefault = defaultUsers.find(u => {
      const uname  = (u.username || '').toLowerCase();
      const uemail = (u.email || '').toLowerCase();
      const prefix = uemail.split('@')[0];
      const match  = (uname === q || uemail === q || prefix === q);
      return match && u.password === password;
    });
    if (foundDefault) return foundDefault;

    // 2. Regular check against LOCAL_USERS
    const users = window.LOCAL_USERS || [];
    return users.find(u => {
      const uname  = (u.username || '').toLowerCase();
      const uemail = (u.email || '').toLowerCase();
      const prefix = uemail.split('@')[0];
      const match  = (uname === q || uemail === q || prefix === q);
      return match && u.password === password;
    });
  }

  // ── checkAuth ─────────────────────────────────────────────────────────────
  window.checkAuth = function () {
    const loginScreen  = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');

    if (window.user) {
      if (loginScreen)  loginScreen.style.display  = 'none';
      if (appContainer) appContainer.style.display = 'flex';
      applyRoleUI();
      if (typeof window.loadHistory === 'function') window.loadHistory();
      if (typeof window.switchAppScreen === 'function') window.switchAppScreen('screen-home');
    } else {
      if (loginScreen)  loginScreen.style.display  = 'flex';
      if (appContainer) appContainer.style.display = 'none';
    }
  };

  // ── applyRoleUI ───────────────────────────────────────────────────────────
  function applyRoleUI() {
    if (!window.user) return;
    const role  = (window.user.role || '').toUpperCase();
    const label = ROLE_LABEL[role]  || role;
    const color = ROLE_COLOR[role]  || '#94a3b8';

    const avatar = document.getElementById('home-user-avatar');
    if (avatar && window.user.name) avatar.textContent = window.user.name.charAt(0).toUpperCase();

    const nameEl = document.getElementById('home-user-name');
    if (nameEl) nameEl.textContent = window.user.name;

    const roleEl = document.getElementById('home-user-role');
    if (roleEl) { roleEl.textContent = label; roleEl.style.color = color; }

    const badge = document.getElementById('user-role-badge');
    if (badge) { badge.textContent = label; badge.style.color = color; }

    const canDraw = role === 'SUPERADMIN' || role === 'ADMIN';
    ['sector-picker-toggle', 'toggle-sectors-btn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = canDraw ? 'flex' : 'none';
    });

    // Toggle home action buttons visibility based on permissions
    const canRegister = window.userCan('register');
    const spacesBtn = document.getElementById('btn-home-spaces');
    const incidBtn = document.getElementById('btn-home-incidencia');
    if (spacesBtn) spacesBtn.style.display = canRegister ? 'flex' : 'none';
    if (incidBtn) incidBtn.style.display = canRegister ? 'flex' : 'none';

    renderBottomNav(role);
  }

  // ── renderBottomNav ───────────────────────────────────────────────────────
  function renderBottomNav(role) {
    const nav = document.getElementById('bottom-nav');
    if (!nav) return;

    const btn = (screen, icon, label) =>
      `<button class="nav-btn" data-screen="${screen}"><i class="fa-solid fa-${icon}"></i><span>${label}</span></button>`;

    let html = btn('screen-home','home','Inicio');

    if (role === 'SUPERADMIN' || role === 'ADMIN') {
      html += btn('admin-dash','chart-pie','Dashboard')
            + btn('screen-map','map-location-dot','Mapa')
            + btn('admin-records','list-check','Registros')
            + btn('admin-users','users','Personal');
    } else if (role === 'COORDINADOR') {
      html += btn('screen-map','map-location-dot','Mapa')
            + btn('admin-records','list-check','Registros');
    } else if (role === 'CAMPAÑA') {
      html += btn('screen-map','map-location-dot','Mapa')
            + btn('admin-records','list-check','Registros');
    } else {
      html += btn('admin-records','list-check','Registros')
            + btn('screen-map','map-location-dot','Mapa');
    }

    nav.innerHTML = html;
    if (typeof window.initNav === 'function') window.initNav();
  }

  // ── Initialization ────────────────────────────────────────────────────────
  function initAuth() {
    const loginForm   = document.getElementById('login-form');
    const errorBanner = document.getElementById('error-banner');
    const logoutBtn   = document.getElementById('btn-logout');

    const togglePassBtn = document.getElementById('toggle-password-visibility');
    if (togglePassBtn) {
      togglePassBtn.addEventListener('click', () => {
        const passInput = document.getElementById('password');
        const eyeIcon = document.getElementById('password-eye-icon');
        if (passInput && eyeIcon) {
          if (passInput.type === 'password') {
            passInput.type = 'text';
            eyeIcon.classList.remove('fa-eye');
            eyeIcon.classList.add('fa-eye-slash');
          } else {
            passInput.type = 'password';
            eyeIcon.classList.remove('fa-eye-slash');
            eyeIcon.classList.add('fa-eye');
          }
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input    = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;
        if (errorBanner) errorBanner.style.display = 'none';

        const loadingOverlay = document.getElementById('login-loading-overlay');
        if (loadingOverlay) loadingOverlay.style.display = 'flex';

        try {
          // Save server URL if provided
          const serverUrlInput = document.getElementById('login-server-url');
          if (serverUrlInput && serverUrlInput.value.trim()) {
            let v = serverUrlInput.value.trim();
            if (v.endsWith('/')) v = v.slice(0, -1);
            localStorage.setItem('geolima_api_url', v);
          }

          let loginSuccess = false;
          let userData     = null;

          // 1. Try online Express API (only if configured and not Google Sheets)
          const defaultGoogleScript = 'https://script.google.com/macros/s/AKfycbzhu9H82syghwJmbJ5zLIXvB4ERBpLxpIHG0QCrFbz8FNV0LbO-Gyajm37xYq3sUUKxSg/exec';
          let apiBase = localStorage.getItem('geolima_api_url');
          const isCapacitor = typeof window.Capacitor !== 'undefined' || window.location.origin.includes('capacitor') || window.location.origin.includes('file:');
          
          if (!apiBase || apiBase.includes(':5173') || apiBase.includes('localhost:5173')) {
            apiBase = defaultGoogleScript;
          }

          if (apiBase && !apiBase.includes('script.google.com') && !apiBase.includes('localhost') && !apiBase.includes('127.0.0.1')) {
            try {
              const ctrl = new AbortController();
              const tid  = setTimeout(() => ctrl.abort(), 4000);
              const res  = await fetch(`${apiBase}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: input, password }),
                signal: ctrl.signal
              });
              clearTimeout(tid);
              if (res.ok) {
                const data = await res.json();
                userData = { id: data.user.id, name: data.user.name, email: data.user.email, role: data.user.role };
                loginSuccess = true;
              }
            } catch (_) { /* network error → fall through to local */ }
          }

          // 1b. Try Google Sheets API to download latest users (if online)
          if (!loginSuccess) {
            try {
              const sheetApi = (apiBase && apiBase.includes('script.google.com')) ? apiBase : defaultGoogleScript;
              
              const ctrl = new AbortController();
              const tid  = setTimeout(() => ctrl.abort(), 6000);
              const res  = await fetch(`${sheetApi}?action=GET_USERS`, { signal: ctrl.signal });
              clearTimeout(tid);
              
              if (res.ok) {
                const text = await res.text();
                if (!text.trim().startsWith('<') && !text.trim().toLowerCase().startsWith('<!doctype')) {
                  const freshUsersRaw = JSON.parse(text);
                  if (Array.isArray(freshUsersRaw) && freshUsersRaw.length > 0) {
                    const freshUsers = freshUsersRaw.map(u => {
                      const cleaned = {};
                      for (const key in u) {
                        cleaned[key.trim()] = u[key];
                      }
                      return cleaned;
                    });

                    const localUsers = JSON.parse(localStorage.getItem('geolima_users') || '[]');
                    const localMap = new Map(localUsers.map(u => [String(u.id), u]));
                    
                    freshUsers.forEach(rem => {
                      const remId = String(rem["ID"] || rem["id"]);
                      if (!remId || remId === 'undefined') return;
                      
                      const name = rem["Nombre"] || rem["name"] || '';
                      const username = rem["Usuario"] || rem["username"] || rem["Email"] || rem["email"] || '';
                      const password = rem["Contraseña"] || rem["password"] || '';
                      const role = rem["Rol"] || rem["role"] || 'CAMPAÑA';

                      if (localMap.has(remId)) {
                        const existing = localMap.get(remId);
                        if (existing.username === 'superadmin' || remId === 'u1') {
                          return;
                        }
                        existing.name = name || existing.name;
                        existing.username = username || existing.username;
                        existing.email = username || existing.email;
                        existing.password = password || existing.password;
                        existing.role = role || existing.role;
                      } else {
                        localUsers.push({
                          id: remId,
                          name: name,
                          username: username,
                          email: username,
                          password: password,
                          role: role
                        });
                      }
                    });
                    
                    localStorage.setItem('geolima_users', JSON.stringify(localUsers));
                    window.LOCAL_USERS = localUsers;
                  }
                }
              }
            } catch (_) { /* network error → fall back to offline check */ }
          }

          // 2. LOCAL_USERS (from data.js → localStorage geolima_users)
          if (!loginSuccess) {
            const found = findUser(input, password);
            if (found) {
              userData = { id: found.id, name: found.name, email: found.email, username: found.username || found.email, role: found.role };
              loginSuccess = true;
            }
          }

          if (!loginSuccess) {
            if (errorBanner) {
              errorBanner.textContent = 'Usuario o contraseña incorrectos.';
              errorBanner.style.display = 'block';
            }
            return;
          }

          // Success
          window.user = userData;
          localStorage.setItem('gs_user', JSON.stringify(userData));
          localStorage.setItem('gs_password', password);
          window.checkAuth();
          if (typeof window.showToast === 'function')
            window.showToast('¡Bienvenido, ' + userData.name + '!');
          setTimeout(() => {
            if (typeof window.doSincronizacion === 'function') window.doSincronizacion(true);
          }, 1000);
        } catch (err) {
          console.error("Login submit error:", err);
          if (errorBanner) {
            errorBanner.textContent = 'Error al verificar credenciales.';
            errorBanner.style.display = 'block';
          }
        } finally {
          if (loadingOverlay) loadingOverlay.style.display = 'none';
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        window.user = null;
        localStorage.removeItem('gs_user');
        localStorage.removeItem('gs_password');
        window.checkAuth();
      });
    }

    window.checkAuth();
  }

  if (document.readyState !== 'loading') {
    initAuth();
  } else {
    document.addEventListener('DOMContentLoaded', initAuth);
  }
})();
