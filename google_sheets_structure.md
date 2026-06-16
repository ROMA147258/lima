# Estructura de Google Sheets - GeoLima

Este documento contiene la lista exacta de hojas que debe tener tu archivo de Google Sheets y los encabezados en el orden exacto que requiere el sistema de sincronización automática.

---

## 1. Hoja: `Incidencias de Campo`
Esta hoja almacena los datos provenientes del formulario de **Incidencias de Campo**.

| Columna | Nombre de Encabezado | Descripción / Notas |
| :--- | :--- | :--- |
| **A** | `ID` | Identificador único numérico (incremental automático). |
| **B** | `Nombre` | Nombre del reporte. |
| **C** | `Sector` | Sector geográfico autodetectado. |
| **D** | `Zona` | Zona administrativa. |
| **E** | `Dirección` | Dirección postal obtenida automáticamente. |
| **F** | `Problema` | Descripción detallada de la incidencia. |
| **G** | `Categoría` | Tipo de lugar (p. ej. Iglesia, Otros, etc.). |
| **H** | `Gravedad` | Gravedad de la incidencia (Baja, Media, Alta). |
| **I** | `Fuente` | Origen de la información. |
| **J** | `Evidencia` | Cantidad de fotos o evidencias multimedia adjuntas. |
| **K** | `Propuesta Inicial` | Propuesta inicial de solución sugerida. |
| **L** | `Observación` | Observaciones adicionales del registro. |
| **M** | `Latitud` | Coordenada GPS latitud. |
| **N** | `Longitud` | Coordenada GPS longitud. |
| **O** | `Polígono` | Coordenadas del área poligonal (si aplica). |
| **P** | `Titular Casa` | Nombre del titular (solo si la categoría es Casa). |
| **Q** | `Residentes Casa` | Nombres de residentes (solo si la categoría es Casa). |
| **R** | `Nro Habitantes Casa` | Cantidad de habitantes (solo si la categoría es Casa). |
| **S** | `Estado Casa` | Estado de la vivienda (solo si la categoría es Casa). |
| **T** | `Usuario Registrador` | Formato: `Nombre de Usuario (usuario)` de quien registró la incidencia. |
| **U** | `Fecha Creación` | Fecha y hora original de creación del registro. |
| **V** | `Fecha Actualización` | Fecha y hora del último cambio realizado. |

---

## 2. Hoja: `Actores Vecinales`
Esta hoja almacena los datos provenientes del formulario de **Identificación de actores vecinales**.

| Columna | Nombre de Encabezado | Descripción / Notas |
| :--- | :--- | :--- |
| **A** | `ID` | Identificador único numérico (incremental automático). |
| **B** | `Nombre` | Nombre del actor o reporte. |
| **C** | `Sector` | Sector geográfico autodetectado. |
| **D** | `Zona` | Zona administrativa. |
| **E** | `Alcance` | Alcance geográfico o social. |
| **F** | `Celular` | Teléfono celular de contacto. |
| **G** | `Dirección` | Dirección física de contacto. |
| **H** | `Organización` | Nombre de la organización vecinal. |
| **I** | `Detalles` | Detalles descriptivos del actor. |
| **J** | `Latitud` | Coordenada GPS latitud. |
| **K** | `Longitud` | Coordenada GPS longitud. |
| **L** | `Usuario Registrador` | Formato: `Nombre de Usuario (usuario)` de quien registró el actor. |
| **M** | `Fecha Creación` | Fecha y hora original de creación del registro. |
| **N** | `Fecha Actualización` | Fecha y hora del último cambio realizado. |

---

## 3. Hoja: `Lugares Estratégicos`
Esta hoja almacena los datos provenientes del formulario de **Lugares estratégicos**.

| Columna | Nombre de Encabezado | Descripción / Notas |
| :--- | :--- | :--- |
| **A** | `ID` | Identificador único numérico (incremental automático). |
| **B** | `Nombre` | Nombre identificador del lugar estratégico. |
| **C** | `Sector` | Sector geográfico autodetectado. |
| **D** | `Zona` | Zona administrativa. |
| **E** | `Dirección` | Dirección física del lugar. |
| **F** | `Lugar` | Detalles de la ubicación o tipo de establecimiento. |
| **G** | `Descripción` | Descripción detallada de su importancia estratégica. |
| **H** | `Contacto` | Datos del contacto asignado. |
| **I** | `Observación` | Observaciones adicionales del registro. |
| **J** | `Latitud` | Coordenada GPS latitud. |
| **K** | `Longitud` | Coordenada GPS longitud. |
| **L** | `Usuario Registrador` | Formato: `Nombre de Usuario (usuario)` de quien registró el lugar. |
| **M** | `Fecha Creación` | Fecha y hora original de creación del registro. |
| **N** | `Fecha Actualización` | Fecha y hora del último cambio realizado. |

---

## 4. Hoja: `Lonche de cafecito`
Esta hoja almacena los datos provenientes del formulario de **Lonche de cafecito**.

| Columna | Nombre de Encabezado | Descripción / Notas |
| :--- | :--- | :--- |
| **A** | `ID` | Identificador único numérico (incremental automático). |
| **B** | `Sector` | Sector geográfico autodetectado. |
| **C** | `Zona` | Zona administrativa. |
| **D** | `Dirección` | Dirección física obtenida automáticamente. |
| **E** | `Problema` | Descripción detallada del problema. |
| **F** | `Categoría` | Categoría o tipo de lugar. |
| **G** | `Gravedad` | Gravedad de la situación (Baja, Media, Alta, Muy Alta). |
| **H** | `Fuente` | Fuente u origen de la información. |
| **I** | `Evidencia` | Cantidad de fotos o evidencias multimedia adjuntas. |
| **J** | `Propuesta Inicial` | Propuesta de solución inicial. |
| **K** | `Observación` | Observaciones o comentarios adicionales. |
| **L** | `Latitud` | Coordenada GPS latitud. |
| **M** | `Longitud` | Coordenada GPS longitud. |
| **N** | `Usuario Registrador` | Formato: `Nombre de Usuario (usuario)` de quien registró la incidencia. |
| **O** | `Fecha Creación` | Fecha y hora original de creación del registro. |
| **P** | `Fecha Actualización` | Fecha y hora del último cambio realizado. |

---

## 5. Hoja: `Agenda`
Esta hoja almacena los eventos de la agenda (se mantiene intacto según la estructura original).

| Columna | Nombre de Encabezado |
| :--- | :--- |
| **A** | `ID` |
| **B** | `Título` |
| **C** | `Fecha` |
| **D** | `Hora Inicio` |
| **E** | `Hora Fin` |
| **F** | `Responsable` |
| **G** | `Lugar` |
| **H** | `Descripción` |
| **I** | `Involucrados` |
| **J** | `Registrado Por` |
| **K** | `Fecha Creación` |

---

## 6. Hoja: `Cuentas`
Esta hoja almacena las cuentas del sistema (se mantiene intacto según la estructura original).

| Columna | Nombre de Encabezado |
| :--- | :--- |
| **A** | `ID` |
| **B** | `Nombre` |
| **C** | `Usuario` |
| **D** | `Contraseña` |
| **E** | `Rol` |
| **F** | `Fecha Creación` |
