// Screen navigation, transitions and listeners module
(function() {
  window.switchAppScreen = function(screenId) {
    document.querySelectorAll('.app-screen').forEach(scr => scr.classList.remove('active'));
    const targetEl = document.getElementById(screenId);
    if (targetEl) {
      targetEl.classList.add('active');
    }
    
    // Update active nav button if exists
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const navBtn = document.querySelector(`.nav-btn[data-screen="${screenId}"]`);
    if (navBtn) {
      navBtn.classList.add('active');
    }

    // Trigger map invalidation or initialization if needed
    if (screenId === 'screen-map') {
      setTimeout(() => {
        if (window.mobileMap) {
          window.mobileMap.invalidateSize();
        } else if (typeof window.initMobileMap === 'function') {
          window.initMobileMap();
        }
      }, 150);
    }
    if (screenId === 'screen-register') {
      setTimeout(() => {
        if (window.mobileRegisterMap) {
          window.mobileRegisterMap.invalidateSize();
          if (typeof window.refreshSubMapExistingRecords === 'function') {
            window.refreshSubMapExistingRecords(window.mobileRegisterMap);
          }
        } else if (typeof window.initMobileRegisterMap === 'function') {
          window.initMobileRegisterMap();
        }
      }, 150);
    }
    if (screenId === 'screen-incidencia') {
      setTimeout(() => {
        if (window.incidenciaMap) {
          window.incidenciaMap.invalidateSize();
          if (typeof window.refreshSubMapExistingRecords === 'function') {
            window.refreshSubMapExistingRecords(window.incidenciaMap);
          }
        } else if (typeof window.initIncidenciaMap === 'function') {
          window.initIncidenciaMap();
        }
      }, 150);
    }
    if (screenId === 'screen-estrategicos') {
      setTimeout(() => {
        if (window.estrategicosMap) {
          window.estrategicosMap.invalidateSize();
          if (typeof window.refreshSubMapExistingRecords === 'function') {
            window.refreshSubMapExistingRecords(window.estrategicosMap);
          }
        } else if (typeof window.initEstrategicosMap === 'function') {
          window.initEstrategicosMap();
        }
      }, 150);
    }
    if (screenId === 'screen-cafecito') {
      setTimeout(() => {
        if (window.cafecitoMap) {
          window.cafecitoMap.invalidateSize();
          if (typeof window.refreshSubMapExistingRecords === 'function') {
            window.refreshSubMapExistingRecords(window.cafecitoMap);
          }
        } else if (typeof window.initCafecitoMap === 'function') {
          window.initCafecitoMap();
        }
      }, 150);
    }
    if (screenId === 'screen-agenda') {
      // Refresh agenda list if it has a render function
      if (typeof window.renderAgendaList === 'function') {
        window.renderAgendaList();
      }
    }
  };

  window.initNav = function() {
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
      // Clear listeners by replacing button node with its clone
      const newBtn = btn.cloneNode(true);
      btn.parentNode.replaceChild(newBtn, btn);

      newBtn.addEventListener('click', () => {
        const targetScreen = newBtn.getAttribute('data-screen');
        window.switchAppScreen(targetScreen);

        if (targetScreen === 'screen-history' && typeof window.loadHistory === 'function') {
          window.loadHistory();
        }
        if (targetScreen === 'admin-dash' && typeof window.loadAdminDashboard === 'function') {
          setTimeout(() => {
            window.loadAdminDashboard();
          }, 120);
        }
        if (targetScreen === 'admin-records' && typeof window.renderAdminRecordsList === 'function') {
          window.renderAdminRecordsList();
        }
        if (targetScreen === 'admin-users' && typeof window.renderAdminUsersList === 'function') {
          window.renderAdminUsersList();
        }
      });
    });
  };

  // Helper handles for screen redirection from home links
  window.handleWelcomeSpacesClick = function() {
    if (typeof window.userCan === 'function' && !window.userCan('register')) {
      if (typeof window.showToast === 'function') window.showToast('⚠️ Tu rol no permite registrar incidencias de campo.', 'rose');
      return;
    }
    window.switchAppScreen('screen-register');
  };

  window.handleWelcomeIncidenciaClick = function() {
    if (typeof window.userCan === 'function' && !window.userCan('register')) {
      if (typeof window.showToast === 'function') window.showToast('⚠️ Tu rol no permite registrar actores vecinales.', 'rose');
      return;
    }
    window.switchAppScreen('screen-incidencia');
  };

  window.handleWelcomeEstrategicosClick = function() {
    if (typeof window.userCan === 'function' && !window.userCan('register')) {
      if (typeof window.showToast === 'function') window.showToast('⚠️ Tu rol no permite registrar lugares estratégicos.', 'rose');
      return;
    }
    window.switchAppScreen('screen-estrategicos');
  };

  window.handleWelcomeCafecitoClick = function() {
    if (typeof window.userCan === 'function' && !window.userCan('register')) {
      if (typeof window.showToast === 'function') window.showToast('⚠️ Tu rol no permite registrar lonches de cafecito.', 'rose');
      return;
    }
    window.switchAppScreen('screen-cafecito');
  };

  window.handleWelcomeAgendaClick = function() {
    if (typeof window.userCan === 'function' && !window.userCan('viewAgenda')) {
      if (typeof window.showToast === 'function') window.showToast('⚠️ Tu rol no permite ver la agenda.', 'rose');
      return;
    }
    window.switchAppScreen('screen-agenda');
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.initNav();
  });
})();
