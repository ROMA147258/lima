// Role Profile: SUPERADMIN
(function() {
  window.ROLE_SUPERADMIN = { 
    id: 'u1', 
    name: 'Superadministrador', 
    username: 'superadmin', 
    email: 'superadmin@geolima.pe', 
    password: 'super123',  
    role: 'SUPERADMIN'  
  };

  window.PERMISSIONS_SUPERADMIN = { 
    createAdmin: true,  
    createUser: true,  
    editRecord: true,  
    deleteRecord: true,  
    viewDashboard: true,  
    scheduleAgenda: true,  
    viewAgenda: true,  
    register: true  
  };
})();
