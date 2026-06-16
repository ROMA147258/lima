// Role Profile: ADMIN
(function() {
  window.ROLE_ADMIN = { 
    id: 'u2', 
    name: 'Administrador',   
    username: 'admin',      
    email: 'admin@geolima.pe',      
    password: 'admin123',  
    role: 'ADMIN'       
  };

  window.PERMISSIONS_ADMIN = { 
    createAdmin: false, 
    createUser: true,  
    editRecord: true,  
    deleteRecord: true,  
    viewDashboard: true,  
    scheduleAgenda: true,  
    viewAgenda: true,  
    register: true  
  };
})();
