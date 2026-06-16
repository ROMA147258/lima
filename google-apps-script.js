// Google Apps Script para GeoLima - Sincronización Unificada con Control de Cambios y Hojas por Formulario

function doGet(e) {
  var action = e.parameter.action;
  
  if (action === "GET_EVENTS") {
    return getSheetDataAsJson("Agenda");
  } else if (action === "GET_USERS") {
    return getSheetDataAsJson("Cuentas");
  } else {
    return getFormSheetsCombinedData();
  }
}

function doPost(e) {
  try {
    var requestData = JSON.parse(e.postData.contents);
    var action = requestData.action;
    var payload = requestData.payload;
    var user = requestData.user || "Desconocido";
    
    if (action === "CREATE") {
      var sheetName = "Incidencias de Campo"; // Fallback default
      var headers = ['ID', 'Nombre', 'Sector', 'Zona', 'Dirección', 'Problema', 'Categoría', 'Gravedad', 'Fuente', 'Evidencia', 'Propuesta Inicial', 'Observación', 'Latitud', 'Longitud', 'Polígono', 'Titular Casa', 'Residentes Casa', 'Nro Habitantes Casa', 'Estado Casa', 'Usuario Registrador', 'Fecha Creación', 'Fecha Actualización'];
      var rowData = [];

      var category = payload.form_category || 'Incidencia de Campo';

      if (category === "Identificación de actores vecinales") {
        sheetName = "Actores Vecinales";
        headers = ['ID', 'Nombre', 'Sector', 'Zona', 'Alcance', 'Celular', 'Dirección', 'Organización', 'Detalles', 'Latitud', 'Longitud', 'Usuario Registrador', 'Fecha Creación', 'Fecha Actualización'];
        rowData = [
          payload.id,
          payload.name || '',
          payload.sector || '',
          payload.zona || '',
          payload.alcance || '',
          payload.celular || '',
          payload.address || '',
          payload.organizacion || '',
          payload.description || '',
          payload.latitude || '',
          payload.longitude || '',
          payload.registered_by_name || user || 'Desconocido',
          payload.created_at ? new Date(payload.created_at) : new Date(),
          new Date()
        ];
      } else if (category === "Lugares estratégicos") {
        sheetName = "Lugares Estratégicos";
        headers = ['ID', 'Nombre', 'Sector', 'Zona', 'Dirección', 'Lugar', 'Descripción', 'Contacto', 'Observación', 'Latitud', 'Longitud', 'Usuario Registrador', 'Fecha Creación', 'Fecha Actualización'];
        rowData = [
          payload.id,
          payload.name || '',
          payload.sector || '',
          payload.zona || '',
          payload.address || '',
          payload.lugar || '',
          payload.description || '',
          payload.contacto || '',
          payload.observacion || '',
          payload.latitude || '',
          payload.longitude || '',
          payload.registered_by_name || user || 'Desconocido',
          payload.created_at ? new Date(payload.created_at) : new Date(),
          new Date()
        ];
      } else if (category === "Lonche de cafecito" || category === "Lonche de Cafecito") {
        sheetName = "Lonche de cafecito";
        headers = ['ID', 'Sector', 'Zona', 'Dirección', 'Problema', 'Categoría', 'Gravedad', 'Fuente', 'Evidencia', 'Propuesta Inicial', 'Observación', 'Latitud', 'Longitud', 'Usuario Registrador', 'Fecha Creación', 'Fecha Actualización'];
        rowData = [
          payload.id,
          payload.sector || '',
          payload.zona || '',
          payload.address || '',
          payload.description || '', // Problema
          payload.type || '',        // Categoría
          payload.gravedad || '',
          payload.fuente || '',
          payload.photos_count || 0, // Evidencia
          payload.propuesta_inicial || '',
          payload.observacion || '',
          payload.latitude || '',
          payload.longitude || '',
          payload.registered_by_name || user || 'Desconocido',
          payload.created_at ? new Date(payload.created_at) : new Date(),
          new Date()
        ];
      } else {
        // Incidencia de Campo
        sheetName = "Incidencias de Campo";
        rowData = [
          payload.id,
          payload.name || '',
          payload.sector || '',
          payload.zona || '',
          payload.address || '',
          payload.description || '',
          payload.type || '',
          payload.gravedad || '',
          payload.fuente || '',
          payload.photos_count || 0,
          payload.propuesta_inicial || '',
          payload.observacion || '',
          payload.latitude || '',
          payload.longitude || '',
          payload.polygon || '',
          payload.casa_titular || '',
          payload.casa_residents || '',
          payload.casa_count || 0,
          payload.casa_status || '',
          payload.registered_by_name || user || 'Desconocido',
          payload.created_at ? new Date(payload.created_at) : new Date(),
          new Date()
        ];
      }

      var result = saveOrUpdateRow(sheetName, payload.id, rowData, headers, user);
      return jsonResponse({ status: "success", message: "Registro guardado", id: result.id });
    }
    
    else if (action === "DELETE") {
      markRowAsDeleted("Incidencias de Campo", payload.id, user);
      markRowAsDeleted("Actores Vecinales", payload.id, user);
      markRowAsDeleted("Lugares Estratégicos", payload.id, user);
      markRowAsDeleted("Lonche de cafecito", payload.id, user);
      return jsonResponse({ status: "success", message: "Registro eliminado" });
    }
    
    else if (action === "CREATE_EVENT") {
      var result = saveOrUpdateRow("Agenda", payload.id, [
        payload.id,
        payload.title,
        payload.date,
        payload.startTime,
        payload.endTime,
        payload.responsible,
        payload.location,
        payload.description,
        payload.involucrados,
        payload.registered_by_name,
        payload.created_at
      ], ['ID', 'Título', 'Fecha', 'Hora Inicio', 'Hora Fin', 'Responsable', 'Lugar', 'Descripción', 'Involucrados', 'Registrado Por', 'Fecha Creación'], user);
      
      return jsonResponse({ status: "success", message: "Evento guardado", id: result.id });
    }
    
    else if (action === "DELETE_EVENT") {
      markRowAsDeleted("Agenda", payload.id, user);
      return jsonResponse({ status: "success", message: "Evento eliminado" });
    }
    
    else if (action === "CREATE_USER") {
      var result = saveOrUpdateRow("Cuentas", payload.id, [
        payload.id,
        payload.name,
        payload.username,
        payload.password,
        payload.role,
        payload.created_at
      ], ['ID', 'Nombre', 'Usuario', 'Contraseña', 'Rol', 'Fecha Creación'], user);
      
      return jsonResponse({ status: "success", message: "Usuario guardado", id: result.id });
    }
    
    else if (action === "DELETE_USER") {
      markRowAsDeleted("Cuentas", payload.id, user);
      return jsonResponse({ status: "success", message: "Usuario eliminado" });
    }
    
    return jsonResponse({ status: "error", message: "Acción no reconocida" });
  } catch(error) {
    return jsonResponse({ status: "error", message: error.toString() });
  }
}

// --- FUNCIONES AUXILIARES ---

function getActiveSpreadsheet() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss) return ss;
  } catch(e) {}
  try {
    var id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
    if (id) return SpreadsheetApp.openById(id);
  } catch(e) {}
  try {
    var filesIter = DriveApp.getFilesByType(MimeType.GOOGLE_SHEETS);
    if (filesIter.hasNext()) {
      return SpreadsheetApp.openById(filesIter.next().getId());
    }
  } catch(e) {}
  return null;
}

function getFormSheetsCombinedData() {
  var data1 = getSheetDataAsJsonRaw("Incidencias de Campo", "Incidencia de Campo");
  var data2 = getSheetDataAsJsonRaw("Actores Vecinales", "Identificación de actores vecinales");
  var data3 = getSheetDataAsJsonRaw("Lugares Estratégicos", "Lugares estratégicos");
  var data4 = getSheetDataAsJsonRaw("Lonche de cafecito", "Lonche de cafecito");
  return jsonResponse(data1.concat(data2).concat(data3).concat(data4));
}

function getSheetDataAsJsonRaw(sheetName, formCategory) {
  var ss = getActiveSpreadsheet();
  if (!ss) return [];
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var data = [];
  
  for (var i = 1; i < lastRow; i++) {
    var rowIndex = i + 1;
    // Ignorar si el color de la primera celda es rojo suave (#f4c7c3) -> Fila Eliminada
    var bg = sheet.getRange(rowIndex, 1).getBackground();
    if (bg === "#f4c7c3") {
      continue;
    }
    
    var row = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
    var record = {};
    for (var j = 0; j < headers.length; j++) {
      if (headers[j]) {
        record[headers[j]] = row[j];
      }
    }
    // Inyectar form_category dinámicamente para que el cliente identifique de qué formulario proviene
    record["form_category"] = formCategory;
    data.push(record);
  }
  return data;
}

function getSheetDataAsJson(sheetName) {
  var ss = getActiveSpreadsheet();
  if (!ss) return jsonResponse({ status: "error", message: "No se encontró hoja de cálculo activa. Vincula el script a un Google Sheet o define SPREADSHEET_ID en propiedades." });
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return jsonResponse([]);
  
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonResponse([]);
  
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var data = [];
  
  for (var i = 1; i < lastRow; i++) {
    var rowIndex = i + 1;
    // Ignorar si el color de la primera celda es rojo suave (#f4c7c3) -> Fila Eliminada
    var bg = sheet.getRange(rowIndex, 1).getBackground();
    if (bg === "#f4c7c3") {
      continue;
    }
    
    var row = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
    var record = {};
    for (var j = 0; j < headers.length; j++) {
      if (headers[j]) {
        record[headers[j]] = row[j];
      }
    }
    data.push(record);
  }
  
  return jsonResponse(data);
}

function getNextId(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var maxId = 0;
  for (var i = 0; i < ids.length; i++) {
    var val = parseInt(ids[i][0]);
    if (!isNaN(val) && val > maxId) {
      maxId = val;
    }
  }
  return maxId + 1;
}

function saveOrUpdateRow(sheetName, id, rowData, defaultHeaders, user) {
  var ss = getActiveSpreadsheet();
  if (!ss) throw new Error("No se encontró hoja de cálculo activa.");
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  
  // Si la hoja está vacía, insertar encabezados
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(defaultHeaders);
    var headerRange = sheet.getRange(1, 1, 1, defaultHeaders.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#3b82f6");
    headerRange.setFontColor("#ffffff");
  } else {
    var existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (existingHeaders.length < defaultHeaders.length) {
      sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
      var headerRange = sheet.getRange(1, 1, 1, defaultHeaders.length);
      headerRange.setFontWeight("bold");
      headerRange.setBackground("#3b82f6");
      headerRange.setFontColor("#ffffff");
    }
  }
  
  var lastRow = sheet.getLastRow();
  var rowIndex = -1;
  var isNew = true;
  var targetId = id;
  
  // Determinar si es un ID temporal creado por el cliente (p. ej. loc_..., evt_..., u_...)
  var isTempId = typeof id === 'string' && (id.indexOf('loc_') === 0 || id.indexOf('evt_') === 0 || id.indexOf('u_') === 0);
  
  if (!isTempId && lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (ids[i][0].toString() === id.toString()) {
        rowIndex = i + 2;
        isNew = false;
        break;
      }
    }
  }
  
  if (isNew) {
    targetId = getNextId(sheet);
    rowData[0] = targetId; // Asignar el ID numérico secuencial
    sheet.appendRow(rowData);
  } else {
    rowData[0] = targetId;
    updateRowWithTracking(sheet, rowIndex, rowData, user);
  }
  
  return { id: targetId };
}

function updateRowWithTracking(sheet, rowIndex, newRowValues, user) {
  var lastColumn = sheet.getLastColumn();
  var oldValues = sheet.getRange(rowIndex, 1, 1, lastColumn).getValues()[0];
  
  for (var c = 0; c < newRowValues.length; c++) {
    var oldVal = oldValues[c] !== undefined && oldValues[c] !== null ? oldValues[c] : "";
    var newVal = newRowValues[c] !== undefined && newRowValues[c] !== null ? newRowValues[c] : "";
    
    // El ID no lo modificamos ni lo marcamos como editado
    if (c === 0) continue;
    
    if (oldVal.toString() !== newVal.toString()) {
      var cell = sheet.getRange(rowIndex, c + 1);
      cell.setValue(newVal);
      cell.setBackground("#fff2cc"); // Amarillo suave para modificaciones
      cell.setNote("Modificado por " + user + " el " + new Date().toLocaleString() + "\nValor anterior: " + oldVal);
    }
  }
  
  // Resetear cualquier color de borrado si se estaba reutilizando la fila
  var firstCell = sheet.getRange(rowIndex, 1);
  if (firstCell.getBackground() === "#f4c7c3") {
    var range = sheet.getRange(rowIndex, 1, 1, lastColumn);
    range.setBackground("#ffffff");
    range.setFontLine("none");
    range.setFontStyle("normal");
  }
}

function markRowAsDeleted(sheetName, id, user) {
  var ss = getActiveSpreadsheet();
  if (!ss) return;
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  
  var values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (values[i][0].toString() === id.toString()) {
      var rowIndex = i + 2;
      var range = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn());
      range.setFontLine("line-through");
      range.setFontStyle("italic");
      range.setBackground("#f4c7c3"); // Rojo suave para eliminaciones
      
      var idCell = sheet.getRange(rowIndex, 1);
      idCell.setNote("ELIMINADO por " + user + " el " + new Date().toLocaleString());
      break;
    }
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
