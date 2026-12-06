const CONFIG = {
  SPREADSHEET_ID: '1q5nXDOtpHZ588WoudqPqFSIxqUE6y9l7bdOuH0JyfeY',
  TIMEZONE: 'Asia/Jakarta',
  FORM_URL: 'https://forms.gle/11gDFYxD5HDBCaU9A',
  // Isi dengan URL EDIT Google Form konsultasi yang berbeda dari form reservasi.
  // Contoh: https://docs.google.com/forms/d/FORM_ID/edit
  CONSULTATION_FORM_URL: 'https://docs.google.com/forms/d/13kjG4EAIZ-n5bhVpOOeVfqkIIG85eHBUNbkD9JZdngI/edit#settings',
  // Folder MEDIA yang dipakai bersama oleh upload dan getMedia.
  MEDIA_FOLDER_ID: '1FKMEU6a7aukoWoN90cLJQYwpCAqGMwd9',
  NEWS_FOLDER_ID: '1J2P3hpb7XoRkv_pRw8hhEf-OUtVVFeTS',
  CONSULTATION_RESPONSES_GID: '1998776970',
  ADMIN_EMAIL: 'admin.leressae@gmail.com',

  SHEETS: {
    SERVICE_RESPONSES: 'Form Servis',
    SERVICES: 'SERVICES',
    HISTORY: 'SERVICE_HISTORY',
    USERS: 'TEKNISI DAN ADMIN',
    NEWS: 'NEWS',
    MEDIA: 'MEDIA',
    CONSULTATION_STATUS: 'CONSULTATION_STATUS',
    CONSULTATION_EMAIL_QUEUE: 'CONSULTATION_EMAIL_QUEUE',
    AGENDA: 'AGENDA',
    VISITORS: 'PUBLIC_VISITORS'
  },

  DEFAULT_STATUS: 'Barang Diterima',

  STATUS_OPTIONS: [
    'Barang Diterima',
    'Sedang Diproses',
    'Menunggu Pemeriksaan',
    'Sedang Diperiksa',
    'Menunggu Persetujuan',
    'Sedang Dikerjakan',
    'Menunggu Sparepart',
    'Selesai',
    'Siap Diambil',
    'Sudah Diambil',
    'Dibatalkan'
  ],

  ADMIN_USERNAME: 'ADMIN',
  ADMIN_PASSWORD: 'ADMIN'
};

const ADMIN_DASHBOARD_URL = 'https://sites.google.com/view/leres-sae/leres-sae';

const SERVICE_HEADERS = [
  'ID',
  'created_at',
  'customer_name',
  'phone',
  'service_type',
  'item_name',
  'merk',
  'tipe',
  'keluhan',
  'alamat',
  'estimasi_selesai',
  'status',
  'technician',
  'biaya',
  'notes',
  'admin_update',
  'timestamp_update',
  'tanggal_selesai',
  'bukti_foto',
  'catatan_teknisi',
  'keterangan_selesai',
  'biaya_keterangan',
  'form_row',
  'raw_form_data'
];
const HIDDEN_SERVICE_HEADERS = [
  'merk',
  'tipe',
  'keluhan',
  'estimasi_selesai',
  'status',
  'id_teknisi',
  'admin_cor',
  'admin_completed',
  'admin_completed_at'
];
const SERVICES_SCHEMA_VERSION = '4';

const HISTORY_HEADERS = [
  'history_id',
  'service_id',
  'old_status',
  'new_status',
  'technician',
  'notes',
  'updated_by',
  'timestamp'
];

const CONSULTATION_STATUS_HEADERS = ['consultation_key', 'completed_at', 'completed_by', 'answer', 'answered_by', 'thread', 'customer_email'];
const CONSULTATION_EMAIL_QUEUE_HEADERS = ['notification_id', 'recipient', 'subject', 'body', 'html_body', 'status', 'created_at', 'last_error'];
const AGENDA_HEADERS = ['id', 'date', 'title', 'description', 'created_at', 'updated_at', 'updated_by', 'google_event_id'];

const USER_HEADERS = [
  'USERNAME',
  'PASSWORD_HASH',
  'ROLE',
  'STATUS',
  'USER_ID',
  'NAMA',
  'NO_WHATSAPP',
  'SPESIALISASI',
  'CREATED_AT',
  'UPDATED_AT',
  'LAST_LOGIN'
];
const USERS_SCHEMA_VERSION = '4';

const NEWS_HEADERS = [
  'id',
  'title',
  'category',
  'content',
  'imageUrl',
  'status',
  'createdAt'
];

const MEDIA_HEADERS = [
  'ID_MEDIA',
  'TYPE',
  'JUDUL',
  'DESKRIPSI',
  'FILE_ID',
  'FILE_URL',
  'THUMBNAIL_URL',
  'KETERANGAN',
  'STATUS',
  'CREATED_AT',
  'UPDATED_AT',
  'FILE_NAME',
  'MIME_TYPE'
];

const VISITOR_HEADERS = ['visitor_id', 'visited_at', 'visit_date'];

/* ==========================================================
   WEB APP
   ========================================================== */

function doGet(e) {
  return json_({
    success: true,
    message: 'LERES SAE API aktif',
    version: 'FINAL-1.7-CONSULTATION-NOTIFICATIONS',
    time: new Date().toISOString()
  });
}

function doPost(e) {
  try {
    const body = parseBody_(e);
    const action = String(body.action || 'healthCheck').trim();

    const scriptProperties = PropertiesService.getScriptProperties();
    if (
      scriptProperties.getProperty('PROJECT_SHEETS_READY') !== 'true' ||
      scriptProperties.getProperty('DEPRECATED_SHEETS_REMOVED') !== 'true' ||
      scriptProperties.getProperty('SERVICES_SCHEMA_VERSION') !== SERVICES_SCHEMA_VERSION ||
      scriptProperties.getProperty('USERS_SCHEMA_VERSION') !== USERS_SCHEMA_VERSION
    ) {
      ensureProjectSheets_();
    }

    switch (action) {
      case 'healthCheck':
        return json_({
          success: true,
          message: 'Google Apps Script terhubung.',
          spreadsheetId: CONFIG.SPREADSHEET_ID
        });

      case 'testConsultationEmailNotification':
        requireToken_(body.token, ['admin']);
        return json_(testConsultationEmailNotification(body));

      case 'login':
      case 'loginUser':
        return json_(loginUser_(body.username, body.password));

      case 'loginAdmin':
        return json_(loginAdmin_(body.username, body.password));

      case 'getServices':
        return json_(getServices_(body));

      case 'getMyServices':
        return json_(getMyServices_(body));

      case 'getTechnicians':
        requireToken_(body.token, ['admin']);
        return json_(getTechnicians_());

      case 'getServiceStatus':
        return json_(getServiceStatus_(body.phone));

      case 'getPublicConsultationStatus':
        return json_(getPublicConsultationStatus_(body.phone));

      case 'saveCustomerConsultationMessage':
        return json_(saveCustomerConsultationMessage_(body));

      case 'markConsultationSatisfied':
        return json_(markConsultationSatisfied_(body));

      case 'getPublicVisitorStats':
        return json_(getPublicVisitorStats_(body.visitorId));

      case 'getDashboard':
        return json_(getDashboard_(body));

      case 'getTechnicianDashboard':
        return json_(getTechnicianDashboard_(body));

      case 'syncFormResponses':
        requireToken_(body.token, ['admin', 'teknisi']);
        return json_(syncAllFormResponses_({ force: true }));

      case 'cleanupDuplicateServices':
        requireToken_(body.token, ['admin']);
        return json_(cleanupDuplicateServices());

      case 'assignServiceTechnician':
        requireToken_(body.token, ['admin']);
        return json_(assignServiceTechnician_(body));

      case 'updateServiceStatus':
        requireToken_(body.token, ['admin', 'teknisi']);
        return json_(updateServiceStatus_(body));

      case 'addTechnician':
        requireToken_(body.token, ['admin']);
        return json_(addTechnician_(body));

      case 'saveTechnician':
        requireToken_(body.token, ['admin']);
        return json_(saveTechnician_(body));

      case 'syncTechnicians':
        requireToken_(body.token, ['admin']);
        return json_(syncTechnicians_(body.users));

      case 'getStock':
      case 'getStockHistory':
      case 'stockIn':
      case 'stockOut':
        return jsonError_('Fitur stok sudah dinonaktifkan dan sheet stok telah dihapus.');

      case 'getNews':
        return json_(getNews_());

      case 'getMedia':
        return json_(getMedia_());

      case 'getConsultationAttachment':
        requireToken_(body.token, ['admin', 'teknisi']);
        return json_(getConsultationAttachment_(body.fileId));

      case 'getCompletedConsultations':
        requireToken_(body.token, ['admin', 'teknisi']);
        return json_(getCompletedConsultations_());

      case 'completeConsultation':
        return json_(completeConsultation_(body, requireToken_(body.token, ['admin'])));

      case 'saveConsultationAnswer':
        return json_(saveConsultationAnswer_(body, requireToken_(body.token, ['admin', 'teknisi', 'technician'])));

      case 'diagnoseMediaSync':
        requireToken_(body.token, ['admin']);
        return json_(diagnoseMediaSync_());

      case 'migrateExistingMediaMetadata':
        requireToken_(body.token, ['admin']);
        return json_(migrateExistingMediaMetadata_());

      case 'syncMediaMetadata':
        requireToken_(body.token, ['admin']);
        return json_(syncMediaMetadata_(body.records));

      case 'uploadFileToDrive':
        requireToken_(body.token, ['admin']);
        return json_(uploadFileToDrive_(body));

      case 'addMedia':
        requireToken_(body.token, ['admin']);
        return json_(saveMedia_(body, false));

      case 'updateMedia':
        requireToken_(body.token, ['admin']);
        return json_(saveMedia_(body, true));

      case 'deleteMedia':
        requireToken_(body.token, ['admin']);
        return json_(deleteMedia_(body));

      case 'addNews':
        requireToken_(body.token, ['admin']);
        return json_(addNews_(body));

      case 'updateNews':
        requireToken_(body.token, ['admin']);
        return json_(updateNews_(body));

      case 'deleteNews':
        requireToken_(body.token, ['admin']);
        return json_(deleteNews_(body));

      case 'getAgenda':
        return json_(getAgenda_());

      case 'getAgendaIntegrationStatus':
        requireToken_(body.token, ['admin']);
        return json_(getAgendaIntegrationStatus_());

      case 'syncAgendaCalendar':
        requireToken_(body.token, ['admin']);
        return json_(syncAgendaCalendar_());

      case 'saveAgenda':
        requireToken_(body.token, ['admin']);
        return json_(saveAgenda_(body));

      case 'deleteAgenda':
        requireToken_(body.token, ['admin']);
        return json_(deleteAgenda_(body));

      case 'getLocations':
        return json_(getLocations_());

      default:
        return jsonError_('Action tidak dikenali: ' + action);
    }
  } catch (error) {
    console.error('Apps Script error:', error);
    return jsonError_(error && error.message ? error.message : String(error));
  }
}

/* ==========================================================
   SETUP
   ========================================================== */

function setupSystem() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);

  ensureProjectSheets_();
  ensureDefaultAdmin_();

  try {
    const form = FormApp.openByUrl(CONFIG.FORM_URL);
    try {
      form.setDestination(FormApp.DestinationType.SPREADSHEET, CONFIG.SPREADSHEET_ID);
    } catch (destinationError) {
      console.warn('Destination Form tidak diubah: ' + destinationError.message);
    }
  } catch (formError) {
    console.warn(
      'Form tidak dapat dibuka otomatis. Pastikan akun Apps Script memiliki akses ke Google Form. ' +
      formError.message
    );
  }

  installFormSubmitTrigger_();
  installConsultationFormSubmitTrigger_();

  const syncResult = syncAllFormResponses_({ force: true });
  SpreadsheetApp.flush();

  return {
    success: true,
    message: 'Setup LERES SAE selesai.',
    spreadsheet: 'https://docs.google.com/spreadsheets/d/' + CONFIG.SPREADSHEET_ID + '/edit',
    form: CONFIG.FORM_URL,
    sync: syncResult
  };
}

function setupInitialSheets() {
  ensureProjectSheets_();
  ensureDefaultAdmin_();
  installFormSubmitTrigger_();
  installConsultationFormSubmitTrigger_();

  return {
    success: true,
    message: 'Sheet dan akun admin berhasil disiapkan.'
  };
}

function ensureProjectSheets_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);

  ensureServicesSheet_(ss);
  ensureSheet_(ss, CONFIG.SHEETS.HISTORY, HISTORY_HEADERS);
  ensureUsersSheet_(ss);
  deleteLegacyUsersSheets_(ss);
  ensureSheet_(ss, CONFIG.SHEETS.NEWS, NEWS_HEADERS);
  ensureSheet_(ss, CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);
  ensureSheet_(ss, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
  ensureSheet_(ss, CONFIG.SHEETS.CONSULTATION_EMAIL_QUEUE, CONSULTATION_EMAIL_QUEUE_HEADERS);
  ensureSheet_(ss, CONFIG.SHEETS.AGENDA, AGENDA_HEADERS);
  ensureSheet_(ss, CONFIG.SHEETS.VISITORS, VISITOR_HEADERS);
  ['LOCATIONS', 'SETTINGS', 'STOCK_MASTER', 'STOCK_HISTORY'].forEach(function(name) {
    const deprecatedSheet = ss.getSheetByName(name);
    if (deprecatedSheet) ss.deleteSheet(deprecatedSheet);
  });
  PropertiesService.getScriptProperties().setProperty('PROJECT_SHEETS_READY', 'true');
  PropertiesService.getScriptProperties().setProperty('DEPRECATED_SHEETS_REMOVED', 'true');
  PropertiesService.getScriptProperties().setProperty('SERVICES_SCHEMA_VERSION', SERVICES_SCHEMA_VERSION);
  PropertiesService.getScriptProperties().setProperty('USERS_SCHEMA_VERSION', USERS_SCHEMA_VERSION);
}

function removeUnusedSpreadsheetSheets() {
  const unusedSheetNames = ['LOCATIONS', 'SETTINGS', 'STOCK_MASTER', 'STOCK_HISTORY'];
  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheets = spreadsheet.getSheets();
  const sheetsToRemove = sheets.filter(function(sheet) {
    return unusedSheetNames.indexOf(sheet.getName()) >= 0;
  });

  if (sheetsToRemove.length >= sheets.length) {
    throw new Error('Penghapusan dibatalkan karena akan menghapus semua sheet.');
  }

  sheetsToRemove.forEach(function(sheet) {
    spreadsheet.deleteSheet(sheet);
  });

  return {
    success: true,
    deletedSheets: sheetsToRemove.map(function(sheet) { return sheet.getName(); }),
    message: sheetsToRemove.length
      ? 'Tab yang tidak digunakan aplikasi berhasil dihapus.'
      : 'Tidak ada tab lama yang perlu dihapus.'
  };
}

function ensureServicesSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.SHEETS.SERVICES);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEETS.SERVICES);

  const values = sheet.getDataRange().getValues();
  if (!values.length || values[0].every(function(value) { return String(value || '').trim() === ''; })) {
    sheet.getRange(1, 1, 1, SERVICE_HEADERS.length).setValues([SERVICE_HEADERS]);
    sheet.setFrozenRows(1);
    hideServiceColumns_(sheet);
    return sheet;
  }

  const oldHeaders = values[0].map(function(value) { return String(value || '').trim(); });
  const normalizedHeader = function(value) {
    return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  };
  const canonicalByKey = {};
  SERVICE_HEADERS.forEach(function(header) {
    canonicalByKey[normalizedHeader(header)] = header;
  });

  const newHeaders = SERVICE_HEADERS.slice();
  const sourceTargets = oldHeaders.map(function(header, columnIndex) {
    const canonical = canonicalByKey[normalizedHeader(header)];
    if (canonical) return canonical;
    if (!header) {
      const hasData = values.slice(1).some(function(row) {
        return row[columnIndex] !== '' && row[columnIndex] !== null && row[columnIndex] !== undefined;
      });
      if (!hasData) return '';
    }

    let candidate = header || 'legacy_column_' + (columnIndex + 1);
    let suffix = 2;
    while (newHeaders.some(function(existing) {
      return normalizedHeader(existing) === normalizedHeader(candidate);
    })) {
      candidate = header + '__' + suffix++;
    }
    newHeaders.push(candidate);
    return candidate;
  });

  const headersAlreadyCanonical = oldHeaders.length === newHeaders.length &&
    oldHeaders.every(function(header, index) {
      return header === newHeaders[index];
    });
  if (headersAlreadyCanonical) {
    sheet.setFrozenRows(1);
    hideServiceColumns_(sheet);
    return sheet;
  }

  const migrated = [newHeaders];
  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    const row = new Array(newHeaders.length).fill('');
    oldHeaders.forEach(function(header, columnIndex) {
      const target = sourceTargets[columnIndex];
      if (!target) return;

      const targetIndex = newHeaders.indexOf(target);
      const value = values[rowIndex][columnIndex];
      if (row[targetIndex] === '' || row[targetIndex] === null) {
        row[targetIndex] = value;
      } else if (value !== '' && value !== null && value !== undefined) {
        let duplicateHeader = target + '__legacy';
        let suffix = 2;
        while (newHeaders.indexOf(duplicateHeader) >= 0) {
          duplicateHeader = target + '__legacy' + suffix++;
        }
        newHeaders.push(duplicateHeader);
        migrated[0].push(duplicateHeader);
        migrated.forEach(function(existingRow, existingIndex) {
          if (existingIndex > 0) existingRow.push('');
        });
        row.push(value);
      }
    });
    migrated.push(row);
  }

  sheet.clearContents();
  sheet.getRange(1, 1, migrated.length, newHeaders.length).setValues(migrated);
  sheet.setFrozenRows(1);
  hideServiceColumns_(sheet);
  return sheet;
}

function hideServiceColumns_(sheet) {
  const lastColumn = sheet.getLastColumn();
  if (!lastColumn) return;

  const hiddenHeaders = HIDDEN_SERVICE_HEADERS.map(function(header) {
    return String(header).toLowerCase().replace(/[^a-z0-9]/g, '');
  });
  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  const columnsToHide = [];

  headers.forEach(function(header, index) {
    const normalized = String(header || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (hiddenHeaders.indexOf(normalized) >= 0) columnsToHide.push(index + 1);
  });

  let rangeStart = 0;
  let rangeLength = 0;
  columnsToHide.sort(function(a, b) { return a - b; }).forEach(function(column) {
    if (rangeLength && column === rangeStart + rangeLength) {
      rangeLength++;
      return;
    }

    if (rangeLength) sheet.hideColumns(rangeStart, rangeLength);
    rangeStart = column;
    rangeLength = 1;
  });

  if (rangeLength) sheet.hideColumns(rangeStart, rangeLength);
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const firstRow = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  const existing = firstRow.map(function(v) {
    return String(v || '').trim();
  });

  const hasAnyHeader = existing.some(function(v) {
    return v !== '';
  });

  if (!hasAnyHeader) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const missing = headers.filter(function(header) {
      return !existing.some(function(current) {
        return current.toLowerCase() === String(header).toLowerCase();
      });
    });

    if (missing.length > 0) {
      const startColumn = Math.max(sheet.getLastColumn(), 0) + 1;
      sheet.getRange(1, startColumn, 1, missing.length).setValues([missing]);
    }
  }

  sheet.setFrozenRows(1);
  return sheet;
}

function ensureUsersSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.SHEETS.USERS);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEETS.USERS);

  const values = sheet.getDataRange().getValues();
  if (!values.length || values[0].every(function(value) {
    return String(value || '').trim() === '';
  })) {
    sheet.getRange(1, 1, 1, USER_HEADERS.length).setValues([USER_HEADERS]);
    sheet.setFrozenRows(1);
    return sheet;
  }

  const normalizeHeader = function(value) {
    return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  };
  const canonicalByKey = {};
  USER_HEADERS.forEach(function(header) {
    canonicalByKey[normalizeHeader(header)] = header;
  });

  const oldHeaders = values[0].map(function(value) { return String(value || '').trim(); });
  const newHeaders = USER_HEADERS.slice();
  const sourceTargets = oldHeaders.map(function(header, columnIndex) {
    const canonical = canonicalByKey[normalizeHeader(header)];
    if (canonical) return canonical;

    if (!header) {
      const hasData = values.slice(1).some(function(row) {
        return row[columnIndex] !== '' && row[columnIndex] !== null && row[columnIndex] !== undefined;
      });
      if (!hasData) return '';
    }

    const base = header || 'legacy_column_' + (columnIndex + 1);
    let candidate = base;
    let suffix = 2;
    while (newHeaders.some(function(existing) {
      return normalizeHeader(existing) === normalizeHeader(candidate);
    })) {
      candidate = base + '__' + suffix++;
    }
    newHeaders.push(candidate);
    return candidate;
  });

  const usernameIndex = USER_HEADERS.indexOf('USERNAME');
  const createdAtIndex = USER_HEADERS.indexOf('CREATED_AT');
  const migratedByUsername = Object.create(null);
  const migratedRows = [];

  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    const row = new Array(newHeaders.length).fill('');
    oldHeaders.forEach(function(header, columnIndex) {
      const target = sourceTargets[columnIndex];
      if (!target) return;
      const targetIndex = newHeaders.indexOf(target);
      const value = values[rowIndex][columnIndex];
      if (value !== '' && value !== null && value !== undefined) row[targetIndex] = value;
    });

    const username = String(row[usernameIndex] || '').trim().toLowerCase();
    if (!username) {
      migratedRows.push(row);
      continue;
    }

    const existingIndex = migratedByUsername[username];
    if (existingIndex === undefined) {
      migratedByUsername[username] = migratedRows.length;
      migratedRows.push(row);
      continue;
    }

    const existingRow = migratedRows[existingIndex];
    row.forEach(function(value, columnIndex) {
      if (value === '' || value === null || value === undefined) return;
      if (columnIndex === createdAtIndex &&
          existingRow[columnIndex] !== '' &&
          existingRow[columnIndex] !== null &&
          existingRow[columnIndex] !== undefined) return;
      existingRow[columnIndex] = value;
    });
  }

  const migrated = [newHeaders].concat(migratedRows);
  sheet.clearContents();
  sheet.getRange(1, 1, migrated.length, newHeaders.length).setValues(migrated);
  sheet.setFrozenRows(1);
  return sheet;
}

function deleteLegacyUsersSheets_(ss) {
  const canonicalSheet = ss.getSheetByName(CONFIG.SHEETS.USERS);
  const legacySheets = ss.getSheets().filter(function(sheet) {
    return String(sheet.getName() || '').trim().toUpperCase() === 'USERS' &&
      (!canonicalSheet || sheet.getSheetId() !== canonicalSheet.getSheetId());
  });
  if (!legacySheets.length) return [];

  if (ss.getSheets().length - legacySheets.length < 1) {
    throw new Error('Tab USERS tidak dihapus karena akan menghapus semua sheet.');
  }

  legacySheets.forEach(function(sheet) {
    ss.deleteSheet(sheet);
  });
  console.log('Tab USERS lama dihapus; data akun utama tetap menggunakan TEKNISI DAN ADMIN.');
  return legacySheets.map(function(sheet) { return sheet.getName(); });
}

function ensureDefaultAdmin_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.USERS);

  if (!sheet) {
    throw new Error('Sheet USERS tidak ditemukan.');
  }

  const values = sheet.getDataRange().getValues();
  const headers = values.length ? values[0].map(String) : USER_HEADERS;

  const usernameCol = findHeaderIndex_(headers, ['USERNAME', 'username', 'user']);
  const roleCol = findHeaderIndex_(headers, ['ROLE', 'role']);

  for (let i = 1; i < values.length; i++) {
    const username = usernameCol >= 0 ? String(values[i][usernameCol] || '').trim() : '';
    if (username.toUpperCase() === CONFIG.ADMIN_USERNAME) {
      return;
    }
  }

  const row = new Array(headers.length).fill('');
  const passCol = findHeaderIndex_(headers, ['PASSWORD_HASH', 'password', 'PASSWORD']);
  const statusCol = findHeaderIndex_(headers, ['STATUS', 'status']);

  if (usernameCol < 0 || passCol < 0 || roleCol < 0 || statusCol < 0) {
    sheet.appendRow([
      CONFIG.ADMIN_USERNAME,
      hashPassword_(CONFIG.ADMIN_PASSWORD),
      'admin',
      'AKTIF'
    ]);
    return;
  }

  row[usernameCol] = CONFIG.ADMIN_USERNAME;
  row[passCol] = hashPassword_(CONFIG.ADMIN_PASSWORD);
  row[roleCol] = 'admin';
  row[statusCol] = 'AKTIF';

  const namaCol = findHeaderIndex_(headers, ['nama', 'NAMA']);
  const waCol = findHeaderIndex_(headers, ['no_whatsapp', 'NO_WHATSAPP', 'whatsapp']);

  if (namaCol >= 0) row[namaCol] = 'Administrator';
  if (waCol >= 0) row[waCol] = '081200000001';

  const createdCol = findHeaderIndex_(headers, ['created_at', 'CREATED_AT']);
  if (createdCol >= 0) row[createdCol] = new Date().toISOString();

  sheet.appendRow(row);
}

/* ==========================================================
   FORM TRIGGER
   ========================================================== */

/**
 * Memasang trigger terpisah untuk Google Form konsultasi.
 * Trigger ini TIDAK mengubah trigger reservasi/onFormSubmit.
 * Isi CONFIG.CONSULTATION_FORM_URL terlebih dahulu.
 */
function installConsultationFormSubmitTrigger_() {
  const formUrl = String(CONFIG.CONSULTATION_FORM_URL || '').trim();

  if (!formUrl) {
    console.log('Trigger konsultasi dilewati: CONFIG.CONSULTATION_FORM_URL belum diisi.');
    return false;
  }

  const form = FormApp.openByUrl(formUrl);

  // Hapus hanya trigger konsultasi agar tidak mengganggu trigger reservasi.
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'onConsultationFormSubmit') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('onConsultationFormSubmit')
    .forForm(form)
    .onFormSubmit()
    .create();

  console.log('Trigger email konsultasi berhasil dipasang untuk: ' + form.getTitle());
  return true;
}

/**
 * Jalankan fungsi ini sekali secara manual setelah URL Form konsultasi diisi.
 * Fungsi hanya memasang trigger email admin untuk form konsultasi.
 */
function setupConsultationEmailTrigger() {
  setupConsultationEmailQueueTrigger();
  const installed = installConsultationFormSubmitTrigger_();
  if (!installed) {
    throw new Error('Isi CONFIG.CONSULTATION_FORM_URL dengan URL edit Google Form konsultasi terlebih dahulu.');
  }
  return 'Trigger email konsultasi berhasil dipasang.';
}

function isNotificationAttachmentField_(label) {
  return /lampiran|file|upload|foto|gambar|dokumen|bukti|attachment/i.test(String(label || ''));
}

function buildAdminNotificationEmail_(title, introduction, rows) {
  const emailRows = (rows || []).map(function(row) {
    const values = Array.isArray(row.value) ? row.value : [row.value];
    const visibleValues = values.length ? values : [''];
    const textValue = visibleValues.map(function(value) {
      return value === null || value === undefined || String(value).trim() === ''
        ? '-'
        : String(value);
    }).join(', ');
    const htmlValue = visibleValues.map(function(value, index) {
      const text = value === null || value === undefined ? '' : String(value).trim();
      if (!text) return '-';

      if (/^https?:\/\/\S+$/i.test(text)) {
        return '<a href="' + escapeHtml_(text) + '" style="color:#1d4ed8;overflow-wrap:anywhere;">'
          + escapeHtml_(text) + '</a>';
      }
      if (row.attachment && /^[A-Za-z0-9_-]{20,}$/.test(text)) {
        const url = 'https://drive.google.com/open?id=' + encodeURIComponent(text);
        return '<a href="' + escapeHtml_(url) + '" style="color:#1d4ed8;">Buka lampiran '
          + (index + 1) + '</a>';
      }
      return escapeHtml_(text);
    }).join('<br>');
    return {
      label: String(row.label || '-'),
      text: textValue || '-',
      html: htmlValue || '-'
    };
  });

  const plainBody = [
    introduction,
    '',
    emailRows.map(function(row) { return row.label + ': ' + row.text; }).join('\n'),
    '',
    'Silakan buka dashboard LERES SAE untuk menindaklanjuti permohonan.',
    'Buka Dashboard Admin: ' + ADMIN_DASHBOARD_URL
  ].join('\n');
  const htmlBody =
    '<div style="margin:0;padding:24px 12px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">' +
      '<div style="width:100%;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5eaf1;border-radius:12px;overflow:hidden;">' +
        '<div style="padding:20px 24px;background:#123b5d;color:#ffffff;">' +
          '<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;">LERES SAE</div>' +
          '<h2 style="margin:6px 0 0;font-size:20px;line-height:1.35;">' + escapeHtml_(title) + '</h2>' +
        '</div>' +
        '<div style="padding:20px 24px;">' +
          '<p style="margin:0 0 18px;line-height:1.6;">' + escapeHtml_(introduction) + '</p>' +
          '<table role="presentation" style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;line-height:1.5;">' +
            emailRows.map(function(row, index) {
              return '<tr style="background:' + (index % 2 ? '#f8fafc' : '#ffffff') + ';">' +
                '<td style="width:35%;padding:10px 12px;border-bottom:1px solid #e5eaf1;color:#64748b;font-weight:600;vertical-align:top;overflow-wrap:anywhere;">' +
                  escapeHtml_(row.label) +
                '</td>' +
                '<td style="width:65%;padding:10px 12px;border-bottom:1px solid #e5eaf1;color:#1f2937;vertical-align:top;overflow-wrap:anywhere;word-break:break-word;">' +
                  row.html +
                '</td>' +
              '</tr>';
            }).join('') +
          '</table>' +
          '<p style="margin:22px 0 12px;line-height:1.6;">Silakan buka dashboard LERES SAE untuk menindaklanjuti permohonan.</p>' +
          '<a href="' + ADMIN_DASHBOARD_URL + '" style="display:inline-block;padding:11px 16px;background:#2563eb;border-radius:6px;color:#ffffff;text-decoration:none;font-weight:600;">Buka Dashboard Admin</a>' +
        '</div>' +
      '</div>' +
    '</div>';

  return { body: plainBody, htmlBody: htmlBody };
}

/**
 * Dipanggil ketika ada respons baru pada Google Form konsultasi yang terpisah.
 * Mengirim email notifikasi kepada admin dan tidak mengubah data servis.
 */
function onConsultationFormSubmit(e) {
  if (!e || !e.response) {
    throw new Error('Event respons Google Form konsultasi tidak tersedia.');
  }

  const response = e.response;
  const itemResponses = response.getItemResponses();
  const timestamp = response.getTimestamp();
  const respondentEmail = typeof response.getRespondentEmail === 'function'
    ? String(response.getRespondentEmail() || '').trim()
    : '';
  const formValues = {};
  itemResponses.forEach(function(itemResponse) {
    const question = String(itemResponse.getItem().getTitle() || '').trim();
    const answer = itemResponse.getResponse();
    formValues[question.toLowerCase()] = Array.isArray(answer) ? answer.join(', ') : String(answer == null ? '' : answer).trim();
  });
  const pickFormValue = function(aliases) {
    const keys = Object.keys(formValues);
    for (let i = 0; i < aliases.length; i++) {
      const exact = keys.find(function(key) { return key === aliases[i]; });
      if (exact) return formValues[exact];
    }
    for (let i = 0; i < keys.length; i++) {
      if (aliases.some(function(alias) { return keys[i].indexOf(alias) >= 0; })) {
        return formValues[keys[i]];
      }
    }
    return '';
  };
  const email = respondentEmail || pickFormValue([
    'email', 'e-mail', 'alamat email', 'email address', 'alamat surel'
  ]);

  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    try {
      const name = pickFormValue(['nama', 'name']);
      const phone = pickFormValue(['no whatsapp', 'nomor whatsapp', 'whatsapp', 'no. whatsapp', 'nomor wa']);
      const topic = pickFormValue(['topik konsultasi', 'topik']);
      const description = pickFormValue([
        'deskripsi permasalahan', 'deskripsi kerusakan', 'deskripsi kerusakan mesin',
        'deskripsi kerusakan yang dialami', 'deskripsi masalah', 'keluhan'
      ]);
      const matches = normalizePhone_(phone)
        ? getPublicConsultationStatus_(phone).data || []
        : [];
      const match = matches.find(function(item) {
        return (!topic || item.topic === topic)
          && (!description || item.description === description);
      });
      if (!match) throw new Error('Konsultasi baru belum ditemukan pada Spreadsheet respons.');
      const key = match.key;

      const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
      const values = sheet.getDataRange().getValues();
      const headers = values[0].map(String);
      const keyColumn = findHeaderIndex_(headers, ['consultation_key']);
      let emailColumn = findHeaderIndex_(headers, ['customer_email']);
      if (emailColumn < 0) {
        emailColumn = sheet.getLastColumn();
        sheet.getRange(1, emailColumn + 1).setValue('customer_email');
      }
      let targetRow = -1;
      for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
        if (String(values[rowIndex][keyColumn] || '') === key) {
          targetRow = rowIndex + 1;
          break;
        }
      }
      if (targetRow < 0) targetRow = sheet.getLastRow() + 1;
      sheet.getRange(targetRow, keyColumn + 1).setValue(key);
      sheet.getRange(targetRow, emailColumn + 1).setValue(email);
    } catch (error) {
      console.error('Gagal menyimpan email IKM dari Google Form:', error && error.message ? error.message : String(error));
    }
  }
  const notificationRows = [{
    label: 'Waktu pengiriman',
    value: timestamp ? timestamp.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-'
  }].concat(itemResponses.map(function(itemResponse) {
    const item = itemResponse.getItem();
    const question = String(item.getTitle() || '').trim();
    return {
      label: question,
      value: itemResponse.getResponse(),
      attachment: String(item.getType()) === 'FILE_UPLOAD' || isNotificationAttachmentField_(question)
    };
  }));
  const notification = buildAdminNotificationEmail_(
    'Permohonan Konsultasi Baru',
    'Terdapat permohonan konsultasi baru pada LERES SAE.',
    notificationRows
  );

  MailApp.sendEmail({
    to: CONFIG.ADMIN_EMAIL,
    subject: '🔔 LERES SAE - Permohonan Konsultasi Baru',
    body: notification.body,
    htmlBody: notification.htmlBody,
    name: 'LERES SAE'
  });

  console.log('Email notifikasi konsultasi berhasil dikirim ke admin.');
  return { success: true, message: 'Notifikasi konsultasi dikirim.' };
}

function installFormSubmitTrigger_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);

  // Hapus semua trigger onFormSubmit milik project ini agar tidak ada trigger ganda.
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'onFormSubmit') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('onFormSubmit')
    .forSpreadsheet(ss)
    .onFormSubmit()
    .create();

  return true;
}

/**
 * SATU-SATUNYA writer utama Google Form -> SERVICES.
 * Setiap response Form memiliki source key berupa nomor baris Form Responses.
 */
function onFormSubmit(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    return processServiceFormResponse_(e);
  } finally {
    lock.releaseLock();
  }
}

function processServiceFormResponse_(e) {
  try {
    if (!e) throw new Error('Event Form Submit tidak tersedia.');

    const named = e.namedValues || {};
    const values = e.values || [];
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ensureServicesSheet_(ss);
    const responseSheet = getServiceResponseSheet_(ss);

    if (e.range && e.range.getSheet().getSheetId() !== responseSheet.getSheetId()) {
      return {
        success: true,
        skipped: true,
        message: 'Respons bukan berasal dari tab Form Servis.'
      };
    }

    let formRow = e.range ? e.range.getRow() : 0;

    const eventTimestamp =
      firstValue_(named, ['Timestamp', 'timestamp']) ||
      (values.length ? values[0] : new Date());

    // Event lama/manual yang tidak punya range tetap dicari ke Form Responses.
    if (!formRow && responseSheet) {
      formRow = findResponseRowByEvent_(responseSheet, eventTimestamp, named, values);
    }

    // Jangan pernah membuat ID acak jika source row tidak diketahui.
    // Ini penting agar sync tidak membuat record baru yang double.
    if (!formRow) {
      throw new Error(
        'Nomor baris respons Google Form tidak dapat ditentukan. ' +
        'Data tidak ditambahkan untuk mencegah duplikasi.'
      );
    }

    const responseHeaders = responseSheet && responseSheet.getLastColumn()
      ? responseSheet.getRange(1, 1, 1, responseSheet.getLastColumn())
        .getValues()[0]
        .map(function(value) { return String(value || '').trim(); })
      : [];
    const timestampCol = findHeaderIndex_(responseHeaders, ['Timestamp', 'timestamp']);
    const responseTimestamp = responseSheet && timestampCol >= 0
      ? responseSheet.getRange(formRow, timestampCol + 1).getValue()
      : '';
    const timestamp = responseTimestamp instanceof Date
      ? responseTimestamp
      : eventTimestamp;

    const stableId = createFormServiceId_(formRow);
    const existingId = findServiceIdByFormRow_(sheet, formRow);

    const record = {
      ID: existingId || stableId,
      created_at: toIsoOrText_(timestamp),
      customer_name: pickAnswer_(named, [
        'nama', 'nama lengkap', 'nama pelanggan', 'nama pemohon', 'customer'
      ]),
      phone: pickAnswer_(named, [
        'whatsapp', 'no whatsapp', 'nomor whatsapp', 'nomor wa',
        'no wa', 'telepon', 'no telepon', 'nomor telepon', 'phone'
      ]),
      service_type: pickAnswer_(named, [
        'jenis layanan', 'jenis servis', 'jenis layanan ',
        'layanan', 'service', 'service type'
      ]),
      item_name: pickServiceItemName_(named),
      merk: pickAnswer_(named, ['merk', 'merek', 'brand']),
      tipe: pickAnswer_(named, ['tipe', 'type', 'model']),
      keluhan: pickAnswer_(named, [
        'keluhan', 'kerusakan yang dialami',
        'konsultasi kerusakan keluhan', 'masalah',
        'kerusakan', 'kendala', 'deskripsi masalah'
      ]),
      alamat: pickServiceAddress_(named),
      estimasi_selesai: pickAnswer_(named, [
        'estimasi selesai', 'tanggal estimasi',
        'jadwal', 'tanggal layanan'
      ]),
      status: CONFIG.DEFAULT_STATUS,
      technician: '',
      biaya: '',
      notes: 'Pengajuan baru dari Google Form.',
      admin_update: 'SYSTEM_FORM',
      timestamp_update: new Date().toISOString(),
      tanggal_selesai: '',
      form_row: formRow,
      raw_form_data: JSON.stringify(named)
    };

    // Data operasional tidak boleh tertimpa saat response Form diproses ulang.
    if (existingId) {
      const old = getServiceById_(existingId);
      record.status = old.status || record.status;
      record.technician = old.technician || '';
      record.biaya = old.biaya || '';
      record.notes = old.notes || record.notes;
      record.admin_update = old.admin_update || record.admin_update;
      record.timestamp_update = old.timestamp_update || record.timestamp_update;
      record.tanggal_selesai = old.tanggal_selesai || '';
    }

    upsertService_(record);

    if (!existingId && !e.suppressEmail) {
      const notificationRows = Object.keys(named).map(function(question) {
        return {
          label: question,
          value: named[question],
          attachment: isNotificationAttachmentField_(question)
        };
      });
      const notification = buildAdminNotificationEmail_(
        'Permohonan Layanan Baru',
        'Terdapat permohonan layanan baru yang perlu ditindaklanjuti.',
        notificationRows
      );

      MailApp.sendEmail({
        to: CONFIG.ADMIN_EMAIL,
        subject: '🔔 LERES SAE - Permohonan Layanan Baru',
        body: notification.body,
        htmlBody: notification.htmlBody,
        name: 'LERES SAE'
      });
    }

    return {
      success: true,
      id: record.ID,
      formRow: formRow,
      updated: !!existingId
    };

  } catch (error) {
    console.error('onFormSubmit error: ' + error.message);
    throw error;
  }
}

function repairServiceItemNames() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const services = ss.getSheetByName(CONFIG.SHEETS.SERVICES);
    if (!services) throw new Error('Sheet SERVICES tidak ditemukan.');

    const data = services.getDataRange().getValues();
    if (data.length < 2) {
      return { success: true, repaired: 0, message: 'Tidak ada data servis untuk diperbaiki.' };
    }
    const headers = data[0].map(function(value) { return String(value || '').trim(); });
    const itemColumn = findHeaderIndex_(headers, ['item_name']);
    const rawColumn = findHeaderIndex_(headers, ['raw_form_data']);
    const formRowColumn = findHeaderIndex_(headers, ['form_row']);
    if (itemColumn < 0) throw new Error('Kolom item_name tidak ditemukan di sheet SERVICES.');

    const responseSheet = getServiceResponseSheet_(ss);
    const responseData = responseSheet && responseSheet.getLastRow() > 0
      ? responseSheet.getDataRange().getDisplayValues()
      : [];
    const responseHeaders = responseData.length
      ? responseData[0].map(function(value) { return String(value || '').trim(); })
      : [];
    const updates = [];

    for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
      let formData = {};
      const rawValue = rawColumn >= 0 ? data[rowIndex][rawColumn] : '';
      if (rawValue) {
        try {
          formData = typeof rawValue === 'string' ? JSON.parse(rawValue) : rawValue;
        } catch (error) {
          throw new Error('raw_form_data tidak valid pada baris ' + (rowIndex + 1) + '. Tidak ada perubahan dilakukan.');
        }
      }

      let itemName = pickServiceItemName_(formData);
      if (!itemName && formRowColumn >= 0 && responseHeaders.length) {
        const sourceRow = Number(data[rowIndex][formRowColumn]);
        if (Number.isInteger(sourceRow) && sourceRow > 1 && sourceRow <= responseData.length) {
          const sourceAnswers = {};
          responseHeaders.forEach(function(header, columnIndex) {
            sourceAnswers[header] = [responseData[sourceRow - 1][columnIndex]];
          });
          itemName = pickServiceItemName_(sourceAnswers);
        }
      }

      if (itemName && String(data[rowIndex][itemColumn] || '').trim() !== itemName) {
        updates.push({ row: rowIndex + 1, value: itemName });
      }
    }

    updates.forEach(function(update) {
      services.getRange(update.row, itemColumn + 1).setValue(update.value);
    });
    return {
      success: true,
      repaired: updates.length,
      message: updates.length
        ? 'Nama barang servis berhasil diperbaiki pada ' + updates.length + ' data.'
        : 'Tidak ada item_name yang perlu diperbaiki.'
    };
  } finally {
    lock.releaseLock();
  }
}

function findResponseRowByEvent_(responseSheet, timestamp, named, values) {
  if (!responseSheet || responseSheet.getLastRow() < 2) return 0;

  const data = responseSheet.getDataRange().getValues();
  const headers = data[0].map(function(v) { return String(v || '').trim(); });

  const targetTimestamp = normalizeTimestampKey_(timestamp);
  const targetPhone = normalizePhone_(pickAnswer_(named, [
    'whatsapp', 'no whatsapp', 'nomor whatsapp', 'nomor wa',
    'no wa', 'telepon', 'no telepon', 'nomor telepon', 'phone'
  ]));
  const targetName = normalizeText_(pickAnswer_(named, [
    'nama', 'nama lengkap', 'nama pelanggan', 'nama pemohon', 'customer'
  ]));

  const timestampCol = findHeaderIndex_(headers, ['Timestamp', 'timestamp']);
  const phoneCol = findHeaderIndex_(headers, [
    'whatsapp', 'no whatsapp', 'nomor whatsapp', 'nomor wa',
    'no wa', 'telepon', 'no telepon', 'nomor telepon', 'phone'
  ]);
  const nameCol = findHeaderIndex_(headers, [
    'nama', 'nama lengkap', 'nama pelanggan', 'nama pemohon', 'customer'
  ]);

  for (let r = data.length - 1; r >= 1; r--) {
    if (timestampCol < 0) break;

    const rowTimestamp = normalizeTimestampKey_(data[r][timestampCol]);

    if (rowTimestamp === targetTimestamp) {
      if (targetPhone && phoneCol >= 0) {
        if (normalizePhone_(data[r][phoneCol]) === targetPhone) {
          return r + 1;
        }
      }

      if (targetName && nameCol >= 0) {
        if (normalizeText_(data[r][nameCol]) === targetName) {
          return r + 1;
        }
      }

      return r + 1;
    }
  }

  // Fallback memakai e.values[0].
  if (values && values.length && timestampCol >= 0) {
    const valueTimestamp = normalizeTimestampKey_(values[0]);

    for (let r = data.length - 1; r >= 1; r--) {
      if (normalizeTimestampKey_(data[r][timestampCol]) === valueTimestamp) {
        return r + 1;
      }
    }
  }

  return 0;
}

function normalizeTimestampKey_(value) {
  if (value instanceof Date) return String(value.getTime());

  const text = String(value || '').trim();
  if (!text) return '';

  const date = new Date(text);
  if (!Number.isNaN(date.getTime())) {
    return String(date.getTime());
  }

  const m = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+)(\d{1,2}):(\d{2})(?::(\d{2}))?$/
  );

  if (m) {
    const timezone = CONFIG.TIMEZONE || Session.getScriptTimeZone() || 'Asia/Jakarta';
    const normalized =
      m[1] + '/' + m[2] + '/' + m[3] + ' ' +
      m[4] + ':' + m[5] + ':' + (m[6] || '00');

    try {
      return String(
        Utilities.parseDate(
          normalized,
          timezone,
          'd/M/yyyy H:mm:ss'
        ).getTime()
      );
    } catch (error) {}
  }

  return text.toLowerCase();
}

/**
 * Manual sync aman: memproses response Form dengan source row yang stabil.
 */
function syncFormResponsesNow() {
  return syncAllFormResponses_({ force: true });
}

function syncAllFormResponses_(options) {
  const opts = options || {};
  const force = !!opts.force;

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const scriptProperties = PropertiesService.getScriptProperties();
    const now = Date.now();
    const lastSync = Number(
      scriptProperties.getProperty('LAST_FORM_SYNC_TS') || '0'
    );

    if (!force && lastSync && now - lastSync < 30000) {
      return {
        success: true,
        skipped: true,
        message: 'Sinkronisasi Form dibatalkan karena cooldown aktif.',
        count: 0
      };
    }

    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const responseSheet = getServiceResponseSheet_(ss);
    const services = ss.getSheetByName(CONFIG.SHEETS.SERVICES);
    if (!services) throw new Error('Sheet SERVICES tidak ditemukan.');
    const data = responseSheet.getDataRange().getValues();
    reconcileServiceRowsWithResponses_(services, data);

    if (data.length < 2) {
      scriptProperties.setProperty('LAST_FORM_SYNC_TS', String(now));
      return {
        success: true,
        message: 'Belum ada respons pada tab Form Servis.',
        data: [],
        count: 0
      };
    }

    const headers = data[0].map(function(value) {
      return String(value || '').trim();
    });

    let count = 0;
    let inserted = 0;
    let updated = 0;
    const results = [];

    for (let r = 1; r < data.length; r++) {
      if (data[r].every(function(v) {
        return String(v || '').trim() === '';
      })) continue;

      const formRow = r + 1;
      const named = {};

      headers.forEach(function(header, c) {
        if (header) named[header] = [data[r][c]];
      });

      const existingId = findServiceIdByFormRow_(services, formRow);

      try {
        const result = processServiceFormResponse_({
          namedValues: named,
          values: data[r],
          suppressEmail: true,
          range: responseSheet.getRange(
            formRow, 1, 1, data[r].length
          )
        });

        count++;
        if (result.updated) updated++;
        else if (!existingId) inserted++;

        results.push(result);

      } catch (err) {
        results.push({
          success: false,
          row: formRow,
          error: err.message
        });
        console.error(
          'Gagal sinkron row ' + formRow + ': ' + err.message
        );
      }
    }

    SpreadsheetApp.flush();
    const hasFailures = results.some(function(result) { return result.success === false; });
    scriptProperties.setProperty('LAST_FORM_SYNC_TS', hasFailures ? '0' : String(Date.now()));

    return {
      success: !hasFailures,
      message: hasFailures
        ? 'Sinkronisasi Form Servis selesai dengan baris yang gagal. Periksa detail hasil.'
        : 'Sinkronisasi Form Servis selesai tanpa membuat duplikasi.',
      count: count,
      inserted: inserted,
      updated: updated,
      results: results
    };

  } finally {
    lock.releaseLock();
  }
}

/**
 * Jalankan SEKALI setelah mengganti kode untuk membersihkan
 * data SERVICES yang sudah terlanjur double.
 */
function cleanupDuplicateServices() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const services = ss.getSheetByName(CONFIG.SHEETS.SERVICES);
    const responseSheet = getServiceResponseSheet_(ss);

    if (!services) throw new Error('Sheet SERVICES tidak ditemukan.');

    const responseData = responseSheet.getDataRange().getValues();
    const mapped = reconcileServiceRowsWithResponses_(services, responseData);
    let data = services.getDataRange().getValues();
    if (data.length < 2) {
      return {
        success: true,
        removed: 0,
        message: 'SERVICES belum memiliki data.'
      };
    }

    const headers = data[0].map(String);
    const formRowCol = findHeaderIndex_(headers, ['form_row', 'FORM_ROW']);

    SpreadsheetApp.flush();

    // Baca ulang dan hapus duplicate berdasarkan form_row.
    data = services.getDataRange().getValues();

    const seen = {};
    const deleteRows = [];

    for (let r = 1; r < data.length; r++) {
      const rowNumber = r + 1;
      const formRow =
        formRowCol >= 0 ? String(data[r][formRowCol] || '').trim() : '';

      if (!formRow) continue;

      if (!seen[formRow]) {
        seen[formRow] = rowNumber;
      } else {
        deleteRows.push(rowNumber);
      }
    }

    deleteRows.sort(function(a, b) { return b - a; });

    deleteRows.forEach(function(rowNumber) {
      services.deleteRow(rowNumber);
    });

    SpreadsheetApp.flush();

    return {
      success: true,
      mapped: mapped,
      removed: deleteRows.length,
      message:
        deleteRows.length +
        ' data duplikat lama berhasil dibersihkan.'
    };

  } finally {
    lock.releaseLock();
  }
}

function getServiceResponseSheet_(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.SERVICE_RESPONSES);
  if (!sheet) {
    throw new Error('Tab sumber "' + CONFIG.SHEETS.SERVICE_RESPONSES + '" tidak ditemukan.');
  }
  return sheet;
}

function reconcileServiceRowsWithResponses_(services, responseData) {
  const serviceData = services.getDataRange().getValues();
  if (serviceData.length < 2) return 0;

  const serviceHeaders = serviceData[0].map(String);
  const formRowColumn = findHeaderIndex_(serviceHeaders, ['form_row', 'FORM_ROW']);
  const rawColumn = findHeaderIndex_(serviceHeaders, ['raw_form_data']);
  const timestampColumn = findHeaderIndex_(serviceHeaders, ['created_at', 'timestamp']);
  const nameColumn = findHeaderIndex_(serviceHeaders, ['customer_name', 'nama']);
  const phoneColumn = findHeaderIndex_(serviceHeaders, ['phone', 'no whatsapp', 'whatsapp']);
  if (formRowColumn < 0) throw new Error('Kolom form_row tidak ditemukan di sheet SERVICES.');

  const responseHeaders = responseData.length ? responseData[0].map(String) : [];
  const responseTimestampColumn = findHeaderIndex_(responseHeaders, ['Timestamp', 'timestamp']);
  if (responseData.length && responseTimestampColumn < 0) {
    throw new Error('Kolom Timestamp tidak ditemukan pada tab Form Servis.');
  }

  const responsesByTimestamp = {};
  for (let rowIndex = 1; rowIndex < responseData.length; rowIndex++) {
    const row = responseData[rowIndex];
    if (row.every(function(value) { return String(value || '').trim() === ''; })) continue;

    const named = {};
    responseHeaders.forEach(function(header, columnIndex) {
      if (header) named[header] = [row[columnIndex]];
    });
    const timestampKey = normalizeTimestampKey_(row[responseTimestampColumn]);
    if (!timestampKey) continue;
    if (!responsesByTimestamp[timestampKey]) responsesByTimestamp[timestampKey] = [];
    responsesByTimestamp[timestampKey].push({
      row: rowIndex + 1,
      name: normalizeText_(pickAnswer_(named, ['nama', 'nama lengkap', 'nama pelanggan'])),
      phone: normalizePhone_(pickAnswer_(named, ['whatsapp', 'no whatsapp', 'nomor whatsapp', 'nomor wa', 'no wa']))
    });
  }

  const assignments = [];
  const claimedRows = {};
  let mapped = 0;
  for (let rowIndex = 1; rowIndex < serviceData.length; rowIndex++) {
    let raw = {};
    const rawValue = rawColumn >= 0 ? serviceData[rowIndex][rawColumn] : '';
    if (rawValue) {
      try {
        raw = typeof rawValue === 'string' ? JSON.parse(rawValue) : rawValue;
      } catch (error) {
        throw new Error('raw_form_data tidak valid pada baris ' + (rowIndex + 1) + '. Tidak ada perubahan dilakukan.');
      }
    }

    const sourceTimestamp = pickAnswer_(raw, ['Timestamp', 'timestamp'])
      || (timestampColumn >= 0 ? serviceData[rowIndex][timestampColumn] : '');
    const candidates = responsesByTimestamp[normalizeTimestampKey_(sourceTimestamp)] || [];
    const sourceName = normalizeText_(pickAnswer_(raw, ['nama', 'nama lengkap', 'nama pelanggan'])
      || (nameColumn >= 0 ? serviceData[rowIndex][nameColumn] : ''));
    const sourcePhone = normalizePhone_(pickAnswer_(raw, ['whatsapp', 'no whatsapp', 'nomor whatsapp', 'nomor wa', 'no wa'])
      || (phoneColumn >= 0 ? serviceData[rowIndex][phoneColumn] : ''));

    let matches = candidates.filter(function(candidate) {
      return !claimedRows[candidate.row]
        && (!sourceName || candidate.name === sourceName)
        && (!sourcePhone || candidate.phone === sourcePhone);
    });
    if (matches.length !== 1) {
      matches = candidates.filter(function(candidate) {
        return !claimedRows[candidate.row]
          && ((sourcePhone && candidate.phone === sourcePhone)
            || (sourceName && candidate.name === sourceName));
      });
    }

    const match = matches.length === 1 ? matches[0] : null;
    assignments.push([match ? match.row : '']);
    if (match) {
      claimedRows[match.row] = true;
      mapped++;
    }
  }

  services.getRange(2, formRowColumn + 1, assignments.length, 1).setValues(assignments);
  return mapped;
}

/* ==========================================================
   SERVICES
   ========================================================== */

function getServices_() {
  // Reads must not trigger a full form resync or contend with spreadsheet writers.
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.SERVICES);

  if (!sheet || sheet.getLastRow() < 2) {
    return { success: true, data: [] };
  }

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);

  const rows = values
    .slice(1)
    .filter(function(row) {
      return row.some(function(value) {
        return value !== '' && value !== null && value !== undefined;
      });
    })
    .map(function(row) {
      const item = objectFromRow_(headers, row);
      if (!item.phone) item.phone = getServicePhone_(item);
      return item;
    });

  return { success: true, data: rows };
}

function getMyServices_(body) {
  const session = requireToken_(body && body.token, ['admin', 'teknisi']);
  const role = String(session.role || '').trim().toLowerCase();
  const requestedUsername = String(body && body.username || '').trim();
  const username = role === 'teknisi'
    ? String(session.username || '').trim()
    : requestedUsername || String(session.username || '').trim();

  const records = role === 'teknisi'
    ? getVisibleServicesForUser_(username, role)
    : getServices_().data || [];
  return { success: true, data: records };
}

function getServiceStatus_(phone) {
  const clean = normalizePhone_(phone);
  if (!clean) return { success: true, data: [] };

  const all = getServices_().data || [];
  const rows = all.filter(function(item) {
    return normalizePhone_(getServicePhone_(item)) === clean;
  });

  return { success: true, data: rows };
}

function getServicePhone_(item) {
  const record = item || {};
  const storedPhone = record.phone || record.PHONE || record.no_whatsapp
    || record.NO_WHATSAPP || record.nomor_whatsapp || record.whatsapp;
  if (storedPhone) return storedPhone;

  const rawValue = record.raw_form_data || record.RAW_FORM_DATA;
  if (!rawValue) return '';

  let raw = rawValue;
  if (typeof rawValue === 'string') {
    try {
      raw = JSON.parse(rawValue);
    } catch (error) {
      console.error('raw_form_data tidak dapat dibaca untuk servis ' + (record.id || record.ID || '-') + ': ' + error.message);
      return '';
    }
  }
  return pickAnswer_(raw, [
    'whatsapp', 'no whatsapp', 'nomor whatsapp', 'nomor wa',
    'no wa', 'telepon', 'no telepon', 'nomor telepon', 'phone', 'no hp'
  ]);
}

function getPublicConsultationStatus_(phone) {
  const cleanPhone = normalizePhone_(phone);
  if (!cleanPhone) return { success: true, data: [] };

  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = spreadsheet.getSheets().find(function(item) {
    return String(item.getSheetId()) === String(CONFIG.CONSULTATION_RESPONSES_GID);
  });
  if (!sheet || sheet.getLastRow() < 2) {
    throw new Error('Tab respons konsultasi tidak ditemukan atau belum memiliki data.');
  }

  const values = sheet.getDataRange().getDisplayValues();
  const normalizeHeader = function(value) {
    return String(value || '').replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ');
  };
  const headerIndex = values.findIndex(function(row) {
    const headers = row.map(normalizeHeader);
    return headers.indexOf('timestamp') >= 0
      && headers.indexOf('nama') >= 0
      && headers.indexOf('no whatsapp') >= 0
      && headers.indexOf('topik konsultasi') >= 0
      && headers.some(function(header) {
        return ['deskripsi permasalahan', 'deskripsi kerusakan', 'deskripsi kerusakan mesin',
          'deskripsi kerusakan yang dialami', 'deskripsi masalah', 'keluhan'].indexOf(header) >= 0;
      });
  });
  if (headerIndex < 0) {
    throw new Error('Kolom konsultasi pada Spreadsheet tidak ditemukan atau berubah.');
  }

  const headers = values[headerIndex].map(normalizeHeader);
  const findColumnByAliases = function(aliases) {
    const exactMatch = aliases.map(function(alias) {
      return headers.indexOf(alias);
    }).find(function(index) {
      return index >= 0;
    });
    if (exactMatch !== undefined) return exactMatch;
    return headers.findIndex(function(header) {
      return aliases.some(function(alias) {
        return header.indexOf(alias) >= 0;
      });
    });
  };
  const columns = {
    timestamp: headers.indexOf('timestamp'),
    name: headers.indexOf('nama'),
    phone: headers.indexOf('no whatsapp'),
    address: headers.findIndex(function(header) {
      return header === 'alamat' || header.indexOf('alamat ') === 0
        || header === 'address' || header.indexOf('address ') === 0;
    }),
    brand: findColumnByAliases(['merk mesin', 'merek mesin', 'merk', 'merek', 'brand']),
    machineSpecification: findColumnByAliases(['spesifikasi mesin', 'spesifikasi alat', 'spesifikasi', 'tipe mesin']),
    topic: headers.indexOf('topik konsultasi'),
    description: findColumnByAliases([
      'deskripsi permasalahan', 'deskripsi kerusakan', 'deskripsi kerusakan mesin',
      'deskripsi kerusakan yang dialami', 'deskripsi masalah', 'keluhan'
    ]),
    email: findColumnByAliases(['email', 'e-mail', 'alamat email', 'email address', 'alamat surel', 'surel', 'username'])
  };
  const consultationStatuses = getConsultationStatuses_();
  const matches = [];

  values.slice(headerIndex + 1).forEach(function(row) {
    if (normalizePhone_(row[columns.phone]) !== cleanPhone) return;
    const identity = JSON.stringify([
      String(row[columns.timestamp] || '').trim(),
      String(row[columns.name] || '').trim(),
      String(row[columns.phone] || '').trim(),
      String(row[columns.topic] || '').trim(),
      String(row[columns.description] || '').trim()
    ]);
    const digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      identity,
      Utilities.Charset.UTF_8
    );
    const key = digest.map(function(byte) {
      return ('0' + ((byte < 0 ? byte + 256 : byte).toString(16))).slice(-2);
    }).join('');
    const savedCustomerEmail = consultationStatuses.customerEmails[key] || '';
    const sheetEmail = columns.email >= 0 ? String(row[columns.email] || '').trim() : '';
    const effectiveEmail = savedCustomerEmail || sheetEmail;
    matches.push({
      key: key,
      name: String(row[columns.name] || '').trim(),
      phone: String(row[columns.phone] || '').trim(),
      email: effectiveEmail,
      timestamp: String(row[columns.timestamp] || '').trim(),
      address: columns.address < 0 ? '' : String(row[columns.address] || '').trim(),
      brand: columns.brand < 0 ? '' : String(row[columns.brand] || '').trim(),
      machineSpecification: columns.machineSpecification < 0 ? '' : String(row[columns.machineSpecification] || '').trim(),
      topic: String(row[columns.topic] || '').trim(),
      description: String(row[columns.description] || '').trim(),
      completed: consultationStatuses.completedKeys.has(key),
      satisfied: consultationStatuses.satisfiedKeys.has(key),
      answer: consultationStatuses.answers[key] || '',
      thread: consultationStatuses.threads[key] || []
    });
  });

  return { success: true, data: matches };
}

function getDashboard_(body) {
  const session = requireToken_(body && body.token, ['admin']);
  const records = getServices_().data || [];

  const waitingStatuses = ['Barang Diterima', 'Menunggu Pemeriksaan', 'Menunggu Persetujuan'];
  const progressStatuses = ['Sedang Diperiksa', 'Sedang Dikerjakan', 'Menunggu Sparepart'];
  const completedStatuses = ['Selesai', 'Siap Diambil', 'Sudah Diambil'];
  const cancelledStatuses = ['Dibatalkan'];

  const totalBiaya = records.reduce(function(sum, item) {
    return sum + parseMoney_(item.biaya);
  }, 0);

  return {
    success: true,
    data: {
      total: records.length,
      waiting: records.filter(function(x) { return waitingStatuses.indexOf(x.status) >= 0; }).length,
      progress: records.filter(function(x) { return progressStatuses.indexOf(x.status) >= 0; }).length,
      done: records.filter(function(x) { return completedStatuses.indexOf(x.status) >= 0; }).length,
      cancelled: records.filter(function(x) { return cancelledStatuses.indexOf(x.status) >= 0; }).length,
      totalBiaya: totalBiaya,
      records: records
    }
  };
}

function getTechnicianDashboard_(body) {
  const session = requireToken_(body && body.token, ['teknisi']);
  const username = String(session.username || '').trim();
  const records = getVisibleServicesForUser_(username, 'teknisi');

  return {
    success: true,
    data: {
      total: records.length,
      assigned: records.length,
      unassigned: 0,
      records: records
    }
  };
}

function assignServiceTechnician_(body) {
  const session = requireToken_(body && body.token, ['admin']);
  const serviceId = String(body && (body.serviceId || body.id) || '').trim();
  const technicianUsername = String(body && body.technician || '').trim();
  if (!serviceId) throw new Error('serviceId wajib diisi.');
  if (!technicianUsername) throw new Error('Teknisi wajib dipilih.');

  const technicians = getTechnicians_().data || [];
  const technician = technicians.find(function(item) {
    return String(item.USERNAME || '').trim().toLowerCase() === technicianUsername.toLowerCase()
      && String(item.STATUS || '').trim().toUpperCase() === 'AKTIF';
  });
  if (!technician) throw new Error('Teknisi tidak ditemukan atau tidak aktif.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.SERVICES);
    if (!sheet) throw new Error('Sheet SERVICES tidak ditemukan.');

    const values = sheet.getDataRange().getValues();
    if (values.length < 2) throw new Error('Data servis kosong.');

    const headers = values[0].map(String);
    const idCol = findHeaderIndex_(headers, ['ID', 'id', 'service_id']);
    const technicianCol = findHeaderIndex_(headers, ['technician', 'teknisi']);
    if (idCol < 0) throw new Error('Kolom ID tidak ditemukan.');
    if (technicianCol < 0) throw new Error('Kolom teknisi tidak ditemukan.');

    let rowNumber = -1;
    let oldRecord = null;
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idCol] || '').trim() === serviceId) {
        rowNumber = r + 1;
        oldRecord = objectFromRow_(headers, values[r]);
        break;
      }
    }
    if (rowNumber < 0) throw new Error('Data servis dengan ID ' + serviceId + ' tidak ditemukan.');

    const terminalStatuses = ['selesai', 'siap diambil', 'sudah diambil', 'dibatalkan'];
    if (terminalStatuses.indexOf(normalizeText_(oldRecord.status)) >= 0) {
      throw new Error('Servis yang sudah selesai atau dibatalkan tidak dapat ditugaskan.');
    }

    const now = new Date().toISOString();
    const updated = Object.assign({}, oldRecord, {
      technician: String(technician.USERNAME || '').trim(),
      timestamp_update: now,
      admin_update: String(session.username || 'ADMIN')
    });
    sheet.getRange(rowNumber, technicianCol + 1).setValue(updated.technician);

    const updatedCol = findHeaderIndex_(headers, ['timestamp_update', 'updated_at']);
    if (updatedCol >= 0) sheet.getRange(rowNumber, updatedCol + 1).setValue(now);
    const adminCol = findHeaderIndex_(headers, ['admin_update', 'updated_by']);
    if (adminCol >= 0) sheet.getRange(rowNumber, adminCol + 1).setValue(updated.admin_update);

    return {
      success: true,
      message: 'Teknisi berhasil ditugaskan.',
      data: updated
    };
  } finally {
    lock.releaseLock();
  }
}

function updateServiceStatus_(body) {
  const serviceId = String(body.serviceId || body.id || '').trim();
  if (!serviceId) throw new Error('serviceId wajib diisi.');

  const token = String(body.token || '').trim();
  const session = requireToken_(token, ['admin', 'teknisi']);

  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  ensureServicesSheet_(spreadsheet);
  const sheet = spreadsheet.getSheetByName(CONFIG.SHEETS.SERVICES);
  if (!sheet) throw new Error('Sheet SERVICES tidak ditemukan.');

  const values = sheet.getDataRange().getValues();
  if (values.length < 2) throw new Error('Data servis kosong.');

  const headers = values[0].map(String);
  const idCol = findHeaderIndex_(headers, ['ID', 'id', 'service_id']);
  if (idCol < 0) throw new Error('Kolom ID tidak ditemukan.');

  let rowNumber = -1;
  let oldRecord = null;

  for (let r = 1; r < values.length; r++) {
    const currentId = String(values[r][idCol] || '');
    if (currentId === serviceId) {
      rowNumber = r + 1;
      oldRecord = objectFromRow_(headers, values[r]);
      break;
    }
  }

  if (rowNumber < 0) throw new Error('Data servis dengan ID ' + serviceId + ' tidak ditemukan.');

  const data = body.data || body;
  const newStatus = String(data.status || '').trim();
  if (CONFIG.STATUS_OPTIONS.indexOf(newStatus) < 0) {
    throw new Error('Status tidak valid: ' + newStatus);
  }

  if (String(session.role || '').trim().toLowerCase() !== 'admin') {
    const technician = (getTechnicians_().data || []).find(function(item) {
      return String(item.USERNAME || '').trim().toLowerCase() === String(session.username || '').trim().toLowerCase();
    });
    const technicianName = String(technician && technician.NAMA || '').trim();
    if (!isTechnicianAssigned_(oldRecord.technician, session.username, technicianName)) {
      throw new Error('Anda tidak memiliki akses untuk mengubah servis ini.');
    }
  }

  const now = new Date().toISOString();
  const costType = String(data.biaya_tipe || data.BIAYA_TIPE || body.biaya_tipe || '').trim();
  const rawCost = data.biaya_nominal !== undefined ? data.biaya_nominal
    : (data.BIAYA_NOMINAL !== undefined ? data.BIAYA_NOMINAL : body.biaya_nominal);
  let serviceCost = String(data.biaya !== undefined ? data.biaya : oldRecord.biaya || '');
  if (costType.toLowerCase() === 'gratis') {
    serviceCost = 'Gratis';
  } else if (costType.toLowerCase() === 'custom' && rawCost !== undefined && rawCost !== null && rawCost !== '') {
    const amount = Number(String(rawCost).replace(/[^0-9.-]/g, ''));
    if (!isFinite(amount) || amount < 0) throw new Error('Nominal biaya tidak valid.');
    serviceCost = 'Rp ' + Math.round(amount).toLocaleString('id-ID');
  }
  const submittedProof = getServiceProofValue_(data) || getServiceProofValue_(body);
  let proofUrl = String(submittedProof || getServiceProofValue_(oldRecord) || '').trim();
  if (/^data:/i.test(proofUrl)) {
    const image = proofUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,[\s\S]+$/i);
    if (!image) throw new Error('Bukti foto harus berupa gambar JPG, PNG, atau WebP yang valid.');
    const upload = uploadFileToDrive_({
      purpose: 'BUKTI_SERVICE',
      mediaType: 'FOTO',
      fileName: 'bukti-servis-' + serviceId + '-' + Date.now() + (image[1].toLowerCase() === 'image/png' ? '.png' : image[1].toLowerCase() === 'image/webp' ? '.webp' : '.jpg'),
      mimeType: image[1].toLowerCase(),
      dataUrl: proofUrl
    });
    proofUrl = String(upload.data && (upload.data.thumbnailUrl || upload.data.fileUrl) || '').trim();
    if (!proofUrl) throw new Error('Foto berhasil diunggah, tetapi URL foto tidak diterima.');
  }
  const submittedWorkNote = data.catatan_teknisi !== undefined ? data.catatan_teknisi
    : data.keterangan_selesai !== undefined ? data.keterangan_selesai
      : data.notes !== undefined ? data.notes
        : body.catatan_teknisi !== undefined ? body.catatan_teknisi
          : body.keterangan_selesai !== undefined ? body.keterangan_selesai
            : body.notes;
  const workNote = String(submittedWorkNote !== undefined
    ? submittedWorkNote
    : oldRecord.catatan_teknisi || oldRecord.notes || '').trim();
  const finishNote = newStatus === 'Selesai'
    ? String(data.keterangan_selesai !== undefined ? data.keterangan_selesai
      : (body.keterangan_selesai !== undefined ? body.keterangan_selesai : workNote)).trim()
    : String(oldRecord.keterangan_selesai || '');
  const costNote = String(data.biaya_keterangan !== undefined ? data.biaya_keterangan
    : (body.biaya_keterangan !== undefined ? body.biaya_keterangan : oldRecord.biaya_keterangan || '')).trim();
  const updated = Object.assign({}, oldRecord, {
    status: newStatus,
    technician: String(session.role || '').trim().toLowerCase() === 'teknisi'
      ? session.username
      : String(data.technician || oldRecord.technician || ''),
    // Teknisi mengirim biaya_tipe/biaya_nominal. Simpan hasilnya ke kolom
    // biaya yang sudah digunakan panel Admin dan kompatibel dengan sheet lama.
    biaya: serviceCost,
    notes: workNote,
    catatan_teknisi: workNote,
    keterangan_selesai: finishNote,
    biaya_keterangan: costNote,
    admin_update: String(data.admin_update || data.updated_by || session.username || 'ADMIN_1'),
    timestamp_update: now,
    tanggal_selesai: (newStatus === 'Selesai' || newStatus === 'Sudah Diambil')
      ? (oldRecord.tanggal_selesai || Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd'))
      : (oldRecord.tanggal_selesai || ''),
    bukti_foto: proofUrl
  });

  writeObjectToRow_(sheet, rowNumber, headers, updated);
  appendHistory_(serviceId, oldRecord.status || '', newStatus, updated.technician, updated.notes, updated.admin_update, now);

  return {
    success: true,
    message: 'Status servis berhasil diperbarui.',
    data: updated
  };
}

function upsertService_(record) {
  const sheet = ensureServicesSheet_(SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID));
  if (!sheet) throw new Error('Sheet SERVICES tidak ditemukan.');

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idCol = findHeaderIndex_(headers, ['ID', 'id', 'service_id']);
  const formRowCol = findHeaderIndex_(headers, ['form_row', 'FORM_ROW']);

  let existingRow = -1;
  if (idCol >= 0) {
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idCol] || '') === String(record.ID)) {
        existingRow = r + 1;
        break;
      }
    }
  }

  // Match by source form row as a second idempotency key. The caller holds
  // the script lock while processing form submissions.
  if (existingRow < 0 && formRowCol >= 0 && record.form_row !== '' && record.form_row !== null && record.form_row !== undefined) {
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][formRowCol] || '') === String(record.form_row)) {
        existingRow = r + 1;
        break;
      }
    }
  }

  if (existingRow > 0) {
    const existingRecord = objectFromRow_(
      headers,
      sheet.getRange(existingRow, 1, 1, headers.length).getValues()[0]
    );
    const updatedRecord = Object.assign({}, record);
    if (updatedRecord.bukti_foto === undefined) {
      updatedRecord.bukti_foto = existingRecord.bukti_foto || existingRecord.BUKTI_FOTO || '';
    }
    writeObjectToRow_(sheet, existingRow, headers, updatedRecord);
  } else {
    const refreshed = sheet.getDataRange().getValues();
    const refreshedHeaders = refreshed[0].map(String);
    const row = refreshedHeaders.map(function(header) {
      const value = getObjectField_(record, header);
      return value === undefined ? '' : value;
    });
    sheet.appendRow(row);
  }
}

function appendHistory_(serviceId, oldStatus, newStatus, technician, notes, updatedBy, timestamp) {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.HISTORY);
  if (!sheet) throw new Error('Sheet SERVICE_HISTORY tidak ditemukan.');

  sheet.appendRow([
    'HIS-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
    serviceId,
    oldStatus,
    newStatus,
    technician || '',
    notes || '',
    updatedBy || 'ADMIN_1',
    timestamp || new Date().toISOString()
  ]);
}

function addTechnician_(body) {
  const username = String(body.USERNAME || '').trim();
  const password = String(body.password || '');
  const name = String(body.NAMA || '').trim();
  const status = String(body.STATUS || 'AKTIF').trim().toUpperCase();

  if (!username || !password || !name) {
    throw new Error('Nama, username, dan password wajib diisi.');
  }

  if (!['AKTIF', 'NONAKTIF'].includes(status)) {
    throw new Error('Status teknisi tidak valid.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.USERS);
    if (!sheet) throw new Error('Sheet USERS tidak ditemukan.');

    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    const usernameCol = findHeaderIndex_(headers, ['USERNAME', 'username', 'user']);

    if (usernameCol < 0) {
      throw new Error('Kolom USERNAME tidak ditemukan di sheet USERS.');
    }

    for (let r = 1; r < values.length; r++) {
      const savedUsername = String(values[r][usernameCol] || '').trim();
      if (savedUsername.toLowerCase() === username.toLowerCase()) {
        throw new Error('Username sudah digunakan.');
      }
    }

    const now = new Date().toISOString();
    const user = {
      USER_ID: String(body.USER_ID || 'USR-TECH-' + Utilities.getUuid().slice(0, 8).toUpperCase()),
      USERNAME: username,
      PASSWORD_HASH: hashPassword_(password),
      ROLE: 'TEKNISI',
      STATUS: status,
      NAMA: name,
      NO_WHATSAPP: String(body.NO_WHATSAPP || ''),
      SPESIALISASI: String(body.SPESIALISASI || ''),
      CREATED_AT: now,
      UPDATED_AT: now,
      LAST_LOGIN: ''
    };

    const row = headers.map(function(header) {
      const key = String(header).trim().toUpperCase();
      return Object.prototype.hasOwnProperty.call(user, key) ? user[key] : '';
    });

    sheet.appendRow(row);

    return {
      success: true,
      message: 'Teknisi berhasil ditambahkan ke USERS.',
      data: {
        USER_ID: user.USER_ID,
        USERNAME: user.USERNAME,
        NAMA: user.NAMA,
        ROLE: user.ROLE,
        STATUS: user.STATUS
      }
    };
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================
   LOGIN ADMIN / TEKNISI
   ========================================================== */

function loginAdmin_(username, password) {
  return loginUser_(username, password, 'admin');
}

function loginUser_(username, password, forceRole) {
  const user = String(username || '').trim().toUpperCase();
  const pass = String(password || '');

  if (!user || !pass) {
    return { success: false, message: 'Username dan password wajib diisi.' };
  }

  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.USERS);
  if (!sheet) {
    return { success: false, message: 'Sheet USERS tidak ditemukan.' };
  }

  const values = sheet.getDataRange().getValues();
  if (values.length < 2) {
    return { success: false, message: 'Belum ada akun.' };
  }

  const headers = values[0].map(String);
  const userCol = findHeaderIndex_(headers, ['USERNAME', 'username', 'user']);
  const passCol = findHeaderIndex_(headers, ['PASSWORD_HASH', 'password', 'PASSWORD', 'password_hash']);
  const roleCol = findHeaderIndex_(headers, ['ROLE', 'role']);
  const statusCol = findHeaderIndex_(headers, ['STATUS', 'status']);
  const nameCol = findHeaderIndex_(headers, ['NAMA', 'nama', 'name']);

  for (let r = 1; r < values.length; r++) {
    const rowUser = userCol >= 0 ? String(values[r][userCol] || '').trim().toUpperCase() : '';
    const stored = passCol >= 0 ? String(values[r][passCol] || '').trim() : '';
    const role = roleCol >= 0 ? String(values[r][roleCol] || '').trim().toLowerCase() : '';
    const status = statusCol >= 0 ? String(values[r][statusCol] || '').trim().toUpperCase() : '';

    const allowedRole = forceRole ? role === forceRole.toLowerCase() : (role === 'admin' || role === 'teknisi');

    if (rowUser === user && allowedRole && status === 'AKTIF' && passwordMatches_(pass, stored)) {
      const token = Utilities.getUuid() + '.' + Utilities.getUuid();
      const payload = {
        username: user,
        role: role,
        name: nameCol >= 0 ? String(values[r][nameCol] || user) : user,
        expiresAt: Date.now() + (8 * 60 * 60 * 1000)
      };

      PropertiesService.getScriptProperties().setProperty('TOKEN_' + token, JSON.stringify(payload));

      return {
        success: true,
        message: 'Login berhasil.',
        data: {
          username: user,
          role: role,
          name: payload.name,
          token: token
        }
      };
    }
  }

  return { success: false, message: 'Username atau password salah.' };
}

function passwordMatches_(password, stored) {
  if (!stored) return false;

  if (/^[a-f0-9]{64}$/i.test(stored)) {
    return hashPassword_(password) === stored.toLowerCase();
  }

  return password === stored;
}

function requireToken_(token, allowedRoles) {
  const value = String(token || '').trim();
  if (!value) {
    throw new Error('Token admin tidak ditemukan. Silakan login admin.');
  }

  const raw = PropertiesService.getScriptProperties().getProperty('TOKEN_' + value);
  if (!raw) {
    throw new Error('Token admin tidak valid.');
  }

  let session;
  try {
    session = JSON.parse(raw);
  } catch (error) {
    throw new Error('Token admin rusak.');
  }

  if (!session.expiresAt || Date.now() > Number(session.expiresAt)) {
    PropertiesService.getScriptProperties().deleteProperty('TOKEN_' + value);
    throw new Error('Session admin sudah berakhir. Silakan login kembali.');
  }

  if (allowedRoles && allowedRoles.length) {
    const roles = allowedRoles.map(function(r) { return String(r || '').trim().toLowerCase(); });
    const userRole = String(session.role || '').trim().toLowerCase();
    if (roles.indexOf(userRole) < 0) {
      throw new Error('Akses ditolak untuk role ini.');
    }
  }

  return session;
}

/* ==========================================================
   PUBLIC VISITOR STATISTICS
   ========================================================== */

function getPublicVisitorStats_(visitorId) {
  const id = String(visitorId || '').trim();
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(id)) {
    throw new Error('ID pengunjung tidak valid.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const timezone = CONFIG.TIMEZONE || Session.getScriptTimeZone() || 'Asia/Jakarta';
    const now = new Date();
    const today = Utilities.formatDate(now, timezone, 'yyyy-MM-dd');
    const weekStart = Utilities.formatDate(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000), timezone, 'yyyy-MM-dd');
    const sheet = ensureSheet_(
      SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID),
      CONFIG.SHEETS.VISITORS,
      VISITOR_HEADERS
    );
    const rows = sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, VISITOR_HEADERS.length).getValues()
      : [];
    const hasVisitedToday = rows.some(function(row) {
      return String(row[0] || '') === id && visitorDateString_(row[2], timezone) === today;
    });

    if (!hasVisitedToday) {
      sheet.appendRow([id, now, today]);
      rows.push([id, now, today]);
    }

    const totalVisitors = Object.create(null);
    const todayVisitors = Object.create(null);
    const weeklyVisitors = Object.create(null);
    rows.forEach(function(row) {
      const visitor = String(row[0] || '');
      const visitDate = visitorDateString_(row[2], timezone);
      if (!visitor || !visitDate) return;
      totalVisitors[visitor] = true;
      if (visitDate === today) todayVisitors[visitor] = true;
      if (visitDate >= weekStart && visitDate <= today) weeklyVisitors[visitor] = true;
    });

    return {
      success: true,
      data: {
        today: Object.keys(todayVisitors).length,
        weekly: Object.keys(weeklyVisitors).length,
        total: Object.keys(totalVisitors).length
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function visitorDateString_(value, timezone) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, timezone, 'yyyy-MM-dd');
  }
  return String(value || '').trim().slice(0, 10);
}

/* ==========================================================
   NEWS
   ========================================================== */

function getNews_() {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.NEWS);
  if (!sheet || sheet.getLastRow() < 2) return { success: true, data: [] };

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);

  return {
    success: true,
    data: values.slice(1)
      .filter(function(row) {
        return row.some(function(cell) {
          return String(cell || '').trim() !== '';
        });
      })
      .map(function(row) {
        return normalizeNewsRecord_(objectFromRow_(headers, row));
      })
  };
}

function normalizeNewsRecord_(record) {
  const field = function(aliases) {
    const names = aliases.map(function(name) {
      return String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
    });
    const key = Object.keys(record).find(function(name) {
      return names.indexOf(String(name).toLowerCase().replace(/[^a-z0-9]/g, '')) >= 0;
    });
    return key === undefined ? '' : record[key];
  };
  const statusValue = String(field(['status', 'news_status']) || 'PUBLISHED').trim().toUpperCase();
  const status = ['AKTIF', 'ACTIVE', 'PUBLISH', 'PUBLISHED', 'TERBIT'].indexOf(statusValue) >= 0
    ? 'PUBLISHED'
    : (['DRAFT', 'NONAKTIF', 'INACTIVE'].indexOf(statusValue) >= 0 ? 'DRAFT' : statusValue);

  return Object.assign({}, record, {
    id: String(field(['id', 'news_id']) || ''),
    title: String(field(['title', 'news_title']) || ''),
    category: String(field(['category', 'news_category']) || ''),
    content: String(field(['content', 'news_content', 'body']) || ''),
    imageUrl: String(field(['imageUrl', 'image_url', 'image', 'fileUrl', 'file_url', 'url']) || ''),
    imageFileId: String(field(['imageFileId', 'image_file_id', 'fileId', 'file_id']) || ''),
    status: status,
    createdAt: field(['createdAt', 'created_at', 'date', 'tanggal', 'publishedAt', 'published_at']) || ''
  });
}

function addNews_(payload) {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.NEWS);
  const data = {
    id: payload.id || 'NEWS-' + Date.now(),
    title: payload.title || '',
    category: payload.category || 'Info',
    content: payload.content || '',
    imageUrl: payload.imageUrl || '',
    status: payload.status || 'DRAFT',
    createdAt: new Date().toISOString()
  };

  const headers = sheet.getDataRange().getValues()[0].map(String);
  sheet.appendRow(headers.map(function(header) {
    return getObjectField_(data, header) || '';
  }));

  return { success: true, message: 'Berita berhasil ditambah.', data: data };
}

function updateNews_(payload) {
  const id = String(payload.id || '').trim();
  if (!id) return jsonError_('ID berita wajib diisi.');

  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.NEWS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idCol = findHeaderIndex_(headers, ['id', 'ID']);

  let rowNumber = -1;
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idCol] || '') === id) {
      rowNumber = r + 1;
      break;
    }
  }

  if (rowNumber < 0) return jsonError_('Berita tidak ditemukan.');

  const old = objectFromRow_(headers, values[rowNumber - 1]);
  const updated = Object.assign({}, old, {
    id: id,
    title: payload.title !== undefined ? payload.title : old.title || '',
    category: payload.category !== undefined ? payload.category : old.category || 'Info',
    content: payload.content !== undefined ? payload.content : old.content || '',
    imageUrl: payload.imageUrl !== undefined ? payload.imageUrl : old.imageUrl || '',
    status: payload.status !== undefined ? payload.status : old.status || 'DRAFT'
  });

  writeObjectToRow_(sheet, rowNumber, headers, updated);
  return { success: true, message: 'Berita berhasil diupdate.', data: updated };
}

function deleteNews_(payload) {
  const id = String(payload.id || '').trim();
  if (!id) return jsonError_('ID berita wajib diisi.');

  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.NEWS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idCol = findHeaderIndex_(headers, ['id', 'ID']);

  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idCol] || '') === id) {
      sheet.deleteRow(r + 1);
      return { success: true, message: 'Berita berhasil dihapus.', data: { id: id } };
    }
  }

  return jsonError_('Berita tidak ditemukan.');
}

/* ==========================================================
   GOOGLE DRIVE MEDIA
   ========================================================== */

function getMedia_() {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'media_records_v2';
  const cached = cache.get(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (error) {
      cache.remove(cacheKey);
    }
  }

  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.MEDIA);
  if (!sheet) throw new Error('Sheet MEDIA tidak ditemukan.');

  const rowsByFileId = {};
  const externalRecords = [];
  let headers = MEDIA_HEADERS;

  if (sheet.getLastRow() >= 1) {
    const values = sheet.getDataRange().getValues();
    headers = values[0].map(String);

    // Pastikan kolom metadata baru tersedia walaupun sheet MEDIA dibuat dari versi lama.
    ensureSheet_(SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);

    const refreshedValues = sheet.getDataRange().getValues();
    headers = refreshedValues[0].map(String);

    const fileIdCol = findHeaderIndex_(headers, ['FILE_ID', 'file_id', 'DRIVE_FILE_ID', 'ID_FILE']);
    refreshedValues.slice(1).forEach(function(row) {
      const item = objectFromRow_(headers, row);
      const fileId = fileIdCol >= 0 ? String(row[fileIdCol] || '').trim() : '';
      if (fileId) {
        rowsByFileId[fileId] = item;
        return;
      }

      const fileUrl = String(item.FILE_URL || item.file_url || item.URL || item.url || item.LINK || item.link || '').trim();
      const mimeType = String(item.MIME_TYPE || item.mime_type || item.MIMETYPE || '').trim();
      const type = String(item.TYPE || item.type || item.MEDIA_TYPE || item.media_type || item.JENIS_MEDIA || '').trim().toUpperCase();
      if (!fileUrl || (type !== 'VIDEO' && mimeType !== 'video/youtube')) return;

      const legacyMeta = decodeLegacyMediaMetadata_(item.KETERANGAN || item.DESKRIPSI || '');
      const fileName = String(item.FILE_NAME || item.file_name || '').trim();
      const judul = String(item.JUDUL || item.judul || item.TITLE || item.title || legacyMeta.judul || fileName).trim();
      const deskripsi = String(item.DESKRIPSI || item.deskripsi || item.DESCRIPTION || item.description || legacyMeta.deskripsi || item.KETERANGAN || '').trim();
      externalRecords.push({
        ID_MEDIA: item.ID_MEDIA || item.id_media || '',
        TYPE: type || 'VIDEO',
        JUDUL: judul,
        DESKRIPSI: deskripsi,
        TITLE: judul,
        DESCRIPTION: deskripsi,
        FILE_ID: '',
        FILE_URL: fileUrl,
        THUMBNAIL_URL: item.THUMBNAIL_URL || item.thumbnail_url || fileUrl,
        KETERANGAN: deskripsi,
        STATUS: String(item.STATUS || item.status || 'AKTIF').toUpperCase(),
        CREATED_AT: item.CREATED_AT || item.created_at || '',
        UPDATED_AT: item.UPDATED_AT || item.updated_at || '',
        FILE_NAME: fileName,
        MIME_TYPE: mimeType || 'video/youtube'
      });
    });
  } else {
    ensureSheet_(SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID), CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);
    headers = sheet.getDataRange().getValues()[0].map(String);
  }

  const indexedRecords = Object.keys(rowsByFileId).map(function(fileId) {
    const saved = rowsByFileId[fileId];
    const mimeType = String(saved.MIME_TYPE || saved.mime_type || saved.MIMETYPE || '').trim();
    let type = String(saved.TYPE || saved.type || saved.MEDIA_TYPE || saved.media_type || saved.JENIS_MEDIA || '').trim().toUpperCase();
    if (type !== 'FOTO' && type !== 'VIDEO') {
      type = mimeType.indexOf('video/') === 0 ? 'VIDEO' : (mimeType.indexOf('image/') === 0 ? 'FOTO' : '');
    }
    if (!type) return null;

    const fileName = String(saved.FILE_NAME || saved.file_name || saved.FILENAME || '').trim();
    const legacyMeta = decodeLegacyMediaMetadata_(saved.KETERANGAN || saved.DESKRIPSI || '');
    const judul = String(saved.JUDUL || saved.judul || saved.TITLE || saved.title || legacyMeta.judul || fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') || fileId).trim();
    const deskripsi = String(saved.DESKRIPSI || saved.deskripsi || saved.DESCRIPTION || saved.description || legacyMeta.deskripsi || saved.KETERANGAN || '').trim();

    return {
      ID_MEDIA: saved.ID_MEDIA || saved.id_media || fileId,
      TYPE: type,
      JUDUL: judul,
      DESKRIPSI: deskripsi,
      TITLE: judul,
      DESCRIPTION: deskripsi,
      FILE_ID: fileId,
      FILE_URL: saved.FILE_URL || saved.file_url || saved.URL || saved.url || driveDirectUrl_(fileId),
      THUMBNAIL_URL: saved.THUMBNAIL_URL || saved.thumbnail_url || saved.THUMBNAIL || 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(fileId) + '&sz=w1200',
      KETERANGAN: deskripsi,
      STATUS: String(saved.STATUS || saved.status || 'AKTIF').toUpperCase(),
      CREATED_AT: saved.CREATED_AT || saved.created_at || '',
      UPDATED_AT: saved.UPDATED_AT || saved.updated_at || '',
      FILE_NAME: fileName,
      MIME_TYPE: mimeType
    };
  }).filter(Boolean);

  const sheetRecords = indexedRecords.concat(externalRecords);
  const records = sheetRecords.slice();
  const indexedFileIds = new Set(indexedRecords.map(function(item) {
    return String(item.FILE_ID || '');
  }));
  const folder = DriveApp.getFolderById(CONFIG.MEDIA_FOLDER_ID);
  const files = folder.getFiles();

  while (files.hasNext()) {
    const file = files.next();
    if (file.isTrashed()) continue;
    if (indexedFileIds.has(file.getId())) continue;

    const mimeType = file.getMimeType();
    const type = mimeType.indexOf('video/') === 0
      ? 'VIDEO'
      : (mimeType.indexOf('image/') === 0 ? 'FOTO' : '');
    if (!type) continue;

    const saved = rowsByFileId[file.getId()] || {};
    const fileDescription = String(file.getDescription() || '').trim();
    const legacyMeta = decodeLegacyMediaMetadata_(
      saved.KETERANGAN || saved.DESKRIPSI || fileDescription || ''
    );

    let judul = String(
      saved.JUDUL ||
      saved.judul ||
      saved.TITLE ||
      saved.title ||
      legacyMeta.judul ||
      ''
    ).trim();

    let deskripsi = String(
      saved.DESKRIPSI ||
      saved.deskripsi ||
      saved.DESCRIPTION ||
      saved.description ||
      legacyMeta.deskripsi ||
      saved.KETERANGAN ||
      fileDescription ||
      ''
    ).trim();

    // Jika sheet lama belum memiliki JUDUL, gunakan nama file sebagai
    // fallback yang stabil, bukan "Judul belum diisi".
    if (!judul) {
      judul = String(file.getName() || '')
        .replace(/\\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();
    }

    const record = {
      ID_MEDIA: saved.ID_MEDIA || file.getId(),
      TYPE: saved.TYPE || type,

      // Field canonical yang dipakai frontend.
      JUDUL: judul,
      DESKRIPSI: deskripsi,

      // Alias untuk kompatibilitas frontend/backend lama.
      TITLE: judul,
      DESCRIPTION: deskripsi,

      FILE_ID: file.getId(),
      FILE_URL: driveDirectUrl_(file.getId()),
      THUMBNAIL_URL: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(file.getId()) + '&sz=w1200',

      // KETERANGAN tetap menjadi deskripsi.
      KETERANGAN: deskripsi,

      STATUS: String(saved.STATUS || 'AKTIF').toUpperCase(),
      CREATED_AT: saved.CREATED_AT || file.getDateCreated().toISOString(),
      UPDATED_AT: saved.UPDATED_AT || file.getLastUpdated().toISOString(),
      FILE_NAME: file.getName(),
      MIME_TYPE: mimeType
    };

    records.push(record);
    indexedFileIds.add(file.getId());

    // Register existing Drive files so Admin can edit/remove them.
    // Kolom JUDUL/DESKRIPSI tetap ada karena headers sudah dipastikan terbaru.
    if (!saved.FILE_ID && !saved.file_id && !saved.DRIVE_FILE_ID && !saved.ID_FILE) {
      sheet.appendRow(headers.map(function(header) {
        const value = getObjectField_(record, header);
        return value === undefined ? '' : value;
      }));
    }
  }

  records.sort(function(a, b) {
    return String(b.CREATED_AT).localeCompare(String(a.CREATED_AT));
  });

  return cacheMediaResult_({ success: true, data: records });
}

function cacheMediaResult_(result) {
  try {
    CacheService.getScriptCache().put('media_records_v2', JSON.stringify(result), 180);
  } catch (error) {
    console.warn('Cache media tidak dapat disimpan:', error);
  }
  return result;
}

function clearMediaCache_() {
  try {
    CacheService.getScriptCache().remove('media_records_v1');
    CacheService.getScriptCache().remove('media_records_v2');
  } catch (error) {
    console.warn('Cache media tidak dapat dibersihkan:', error);
  }
}

function decodeLegacyMediaMetadata_(value) {
  const text = String(value || '');
  const marker = '[[LERESSAE_MEDIA_V2]]';
  const index = text.indexOf(marker);
  if (index < 0) {
    return { judul: '', deskripsi: '' };
  }

  try {
    const parsed = JSON.parse(text.slice(index + marker.length));
    return {
      judul: String(parsed && parsed.judul || '').trim(),
      deskripsi: String(parsed && parsed.deskripsi || '').trim()
    };
  } catch (error) {
    return { judul: '', deskripsi: '' };
  }
}

function uploadFileToDrive_(payload) {
  const dataUrl = String(payload.dataUrl || '');
  const match = dataUrl.match(/^data:([^;,]+);base64,([\s\S]+)$/);
  if (!match) throw new Error('Format file upload tidak valid.');

  const mimeType = String(payload.mimeType || match[1] || 'application/octet-stream');
  const mediaType = String(payload.mediaType || '').toUpperCase();
  const purpose = String(payload.purpose || 'MEDIA').toUpperCase();
  if (purpose === 'MEDIA' && mediaType === 'FOTO' && mimeType.indexOf('image/') !== 0) {
    throw new Error('File foto harus berformat gambar.');
  }
  if (purpose === 'MEDIA' && mediaType === 'VIDEO' && mimeType.indexOf('video/') !== 0) {
    throw new Error('File video harus berformat video.');
  }

  const rootId = String(payload.rootFolderId || CONFIG.MEDIA_FOLDER_ID).trim();
  let folder;
  if (purpose === 'BERITA') {
    folder = DriveApp.getFolderById(CONFIG.NEWS_FOLDER_ID);
  } else {
    folder = DriveApp.getFolderById(rootId);
    if (purpose !== 'MEDIA') folder = getOrCreateDriveSubfolder_(folder, purpose);
  }

  const bytes = Utilities.base64Decode(match[2]);
  const fileName = String(payload.fileName || ('leressae-' + Date.now())).replace(/[\\/:*?"<>|]/g, '_');
  const blob = Utilities.newBlob(bytes, mimeType, fileName);
  const file = folder.createFile(blob);
  const folderAccess = folder.getSharingAccess();
  const inheritsPublicAccess = folderAccess === DriveApp.Access.ANYONE
    || folderAccess === DriveApp.Access.ANYONE_WITH_LINK;
  if (!inheritsPublicAccess) {
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (sharingError) {
      file.setTrashed(true);
      throw new Error('File tersimpan, tetapi akses publik Drive tidak dapat diaktifkan. Periksa kebijakan berbagi Google Workspace: ' + sharingError.message);
    }
  }

  if (purpose === 'MEDIA') {
    const uploadJudul = String(payload.JUDUL || payload.judul || '').trim();
    const uploadDeskripsi = String(
      payload.DESKRIPSI || payload.deskripsi || payload.keterangan || ''
    ).trim();

    if (uploadJudul || uploadDeskripsi) {
      file.setDescription(
        '[[LERESSAE_MEDIA_V2]]' +
        JSON.stringify({
          judul: uploadJudul,
          deskripsi: uploadDeskripsi
        })
      );
    }
    clearMediaCache_();
  }
  return {
    success: true,
    message: 'File berhasil diunggah ke Google Drive.',
    data: {
      fileId: file.getId(),
      fileName: file.getName(),
      fileUrl: driveDirectUrl_(file.getId()),
      thumbnailUrl: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(file.getId()) + '&sz=w1200',
      webViewUrl: file.getUrl(),
      mimeType: file.getMimeType(),
      folderId: folder.getId()
    }
  };
}

function saveMedia_(payload, isUpdate) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.MEDIA);
  if (!sheet) throw new Error('Sheet MEDIA tidak ditemukan.');

  // Menjamin sheet versi lama otomatis memperoleh JUDUL + DESKRIPSI.
  ensureSheet_(ss, CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);

  const mediaId = String(payload.ID_MEDIA || payload.id || '').trim();
  const fileId = String(payload.FILE_ID || payload.fileId || '').trim();
  const externalUrl = String(payload.FILE_URL || payload.fileUrl || '').trim();
  const isYoutubeVideo = String(payload.TYPE || payload.type || '').toUpperCase() === 'VIDEO' &&
    /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(externalUrl);

  if (!isUpdate && !fileId && !isYoutubeVideo) throw new Error('File Drive atau link YouTube belum diisi.');
  if (isUpdate && !mediaId) throw new Error('ID media wajib diisi.');

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idCol = findHeaderIndex_(headers, ['ID_MEDIA', 'id_media']);

  let rowNumber = -1;
  let existing = {};

  if (idCol >= 0) {
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][idCol] || '').trim() === mediaId) {
        rowNumber = r + 1;
        existing = objectFromRow_(headers, values[r]);
        break;
      }
    }
  }

  if (isUpdate && rowNumber < 0) {
    throw new Error('Media tidak ditemukan. Muat ulang daftar media lalu coba lagi.');
  }

  const effectiveFileId = fileId || String(existing.FILE_ID || existing.file_id || '').trim();
  const isExternal = isYoutubeVideo || (!effectiveFileId && externalUrl);
  const file = isExternal ? null : DriveApp.getFileById(effectiveFileId);

  if (file) {
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (sharingError) {
      throw new Error('Akses publik file Drive gagal diatur: ' + sharingError.message);
    }
  }

  const now = new Date().toISOString();

  // Metadata baru disimpan di kolom terpisah.
  // KETERANGAN tetap diisi sebagai deskripsi untuk kompatibilitas versi lama.
  const existingLegacy = decodeLegacyMediaMetadata_(existing.KETERANGAN || existing.DESKRIPSI || (file ? file.getDescription() : '') || '');

  const judul = String(
    payload.JUDUL !== undefined ? payload.JUDUL :
    (payload.TITLE !== undefined
      ? payload.TITLE
      : (existing.JUDUL || existing.TITLE || existingLegacy.judul || ''))
  ).trim();

  const deskripsi = String(
    payload.DESKRIPSI !== undefined ? payload.DESKRIPSI :
    (payload.DESCRIPTION !== undefined
      ? payload.DESCRIPTION
      : (existing.DESKRIPSI || existing.DESCRIPTION || existingLegacy.deskripsi || ''))
  ).trim();

  const record = {
    ID_MEDIA: mediaId || 'MEDIA-' + Utilities.getUuid().slice(0, 12).toUpperCase(),
    TYPE: String(
      payload.TYPE || payload.type || existing.TYPE ||
      (file.getMimeType().indexOf('video/') === 0 ? 'VIDEO' : 'FOTO')
    ).toUpperCase(),

    JUDUL: judul,
    DESKRIPSI: deskripsi,

    FILE_ID: isExternal ? '' : effectiveFileId,
    FILE_URL: isExternal ? externalUrl : driveDirectUrl_(effectiveFileId),
    THUMBNAIL_URL: isExternal ? externalUrl : 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(effectiveFileId) + '&sz=w1200',

    KETERANGAN: deskripsi,

    STATUS: String(payload.STATUS || payload.status || existing.STATUS || 'AKTIF').toUpperCase(),
    CREATED_AT: existing.CREATED_AT || now,
    UPDATED_AT: now,
    FILE_NAME: isExternal ? judul : file.getName(),
    MIME_TYPE: isExternal ? 'video/youtube' : file.getMimeType()
  };

  // Simpan metadata juga di Drive sebagai cadangan. Ini berguna bila
  // sheet pernah dibuat dari versi lama atau metadata perlu dipulihkan.
  if (file) file.setDescription(
    '[[LERESSAE_MEDIA_V2]]' +
    JSON.stringify({
      judul: judul,
      deskripsi: deskripsi
    })
  );

  const row = headers.map(function(header) {
    const value = getObjectField_(record, header);
    return value === undefined ? '' : value;
  });

  if (rowNumber > 0) {
    sheet.getRange(rowNumber, 1, 1, headers.length).setValues([row]);

    if (fileId && existing.FILE_ID && String(existing.FILE_ID) !== fileId) {
      try {
        DriveApp.getFileById(String(existing.FILE_ID)).setTrashed(true);
      } catch (ignored) {}
    }
  } else {
    sheet.appendRow(row);
  }

  SpreadsheetApp.flush();
  clearMediaCache_();

  return {
    success: true,
    message: isUpdate ? 'Media berhasil diperbarui.' : 'Media berhasil ditambahkan.',
    data: record
  };
}


function migrateExistingMediaMetadata_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.MEDIA);
  if (!sheet) throw new Error('Sheet MEDIA tidak ditemukan.');

  ensureSheet_(ss, CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const fileIdCol = findHeaderIndex_(headers, ['FILE_ID', 'file_id']);
  const titleCol = findHeaderIndex_(headers, ['JUDUL', 'judul', 'TITLE', 'title']);
  const descCol = findHeaderIndex_(headers, ['DESKRIPSI', 'deskripsi', 'DESCRIPTION', 'description']);
  const ketCol = findHeaderIndex_(headers, ['KETERANGAN', 'keterangan']);

  let updated = 0;
  for (let r = 1; r < values.length; r++) {
    const fileId = fileIdCol >= 0 ? String(values[r][fileIdCol] || '').trim() : '';
    if (!fileId) continue;

    let file;
    try { file = DriveApp.getFileById(fileId); } catch (e) { continue; }

    const rowObj = objectFromRow_(headers, values[r]);
    const meta = decodeLegacyMediaMetadata_(rowObj.KETERANGAN || rowObj.DESKRIPSI || file.getDescription() || '');
    const title = String(rowObj.JUDUL || rowObj.TITLE || meta.judul || '').trim();
    const description = String(rowObj.DESKRIPSI || rowObj.DESCRIPTION || meta.deskripsi || '').trim();

    if (titleCol >= 0) sheet.getRange(r + 1, titleCol + 1).setValue(title);
    if (descCol >= 0) sheet.getRange(r + 1, descCol + 1).setValue(description);
    if (ketCol >= 0) sheet.getRange(r + 1, ketCol + 1).setValue(description);

    try {
      file.setDescription('[[LERESSAE_MEDIA_V2]]' + JSON.stringify({ judul: title, deskripsi: description }));
    } catch (e) {}
    updated++;
  }

  SpreadsheetApp.flush();
  clearMediaCache_();
  return { success: true, updated: updated, message: updated + ' media berhasil dimigrasikan.' };
}

function diagnoseMediaSync_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.MEDIA);
  if (!sheet) throw new Error('Sheet MEDIA tidak ditemukan.');

  ensureSheet_(ss, CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);

  const idCol = findHeaderIndex_(headers, ['ID_MEDIA', 'id_media']);
  const titleCol = findHeaderIndex_(headers, ['JUDUL', 'judul', 'TITLE', 'title']);
  const descCol = findHeaderIndex_(headers, ['DESKRIPSI', 'deskripsi', 'DESCRIPTION', 'description']);
  const fileIdCol = findHeaderIndex_(headers, ['FILE_ID', 'file_id']);

  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const fileId = fileIdCol >= 0 ? String(values[r][fileIdCol] || '').trim() : '';
    if (!fileId) continue;

    rows.push({
      ID_MEDIA: idCol >= 0 ? String(values[r][idCol] || '').trim() : '',
      JUDUL: titleCol >= 0 ? String(values[r][titleCol] || '').trim() : '',
      DESKRIPSI: descCol >= 0 ? String(values[r][descCol] || '').trim() : '',
      FILE_ID: fileId
    });
  }

  return {
    success: true,
    version: 'MEDIA-SYNC-TITLE-DESCRIPTION-FINAL',
    spreadsheetId: CONFIG.SPREADSHEET_ID,
    mediaFolderId: CONFIG.MEDIA_FOLDER_ID,
    sheetName: CONFIG.SHEETS.MEDIA,
    headers: headers,
    count: rows.length,
    rows: rows
  };
}

function syncMediaMetadata_(records) {
  if (!Array.isArray(records)) {
    throw new Error('Data metadata media tidak valid.');
  }

  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.MEDIA);
  if (!sheet) throw new Error('Sheet MEDIA tidak ditemukan.');

  ensureSheet_(ss, CONFIG.SHEETS.MEDIA, MEDIA_HEADERS);

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);

  const idCol = findHeaderIndex_(headers, ['ID_MEDIA', 'id_media']);
  const fileIdCol = findHeaderIndex_(headers, ['FILE_ID', 'file_id']);
  const titleCol = findHeaderIndex_(headers, ['JUDUL', 'judul', 'TITLE', 'title']);
  const descCol = findHeaderIndex_(headers, ['DESKRIPSI', 'deskripsi', 'DESCRIPTION', 'description']);
  const ketCol = findHeaderIndex_(headers, ['KETERANGAN', 'keterangan']);

  if (idCol < 0 && fileIdCol < 0) {
    throw new Error('Kolom ID_MEDIA atau FILE_ID tidak ditemukan.');
  }

  let updated = 0;

  records.forEach(function(item) {
    const id = String(item.ID_MEDIA || item.id_media || item.id || '').trim();
    const fileId = String(item.FILE_ID || item.fileId || item.file_id || '').trim();
    const judul = String(item.JUDUL || item.judul || item.TITLE || item.title || '').trim();
    const deskripsi = String(item.DESKRIPSI || item.deskripsi || item.DESCRIPTION || item.description || item.KETERANGAN || '').trim();

    if (!id && !fileId) return;

    for (let r = 1; r < values.length; r++) {
      const rowId = idCol >= 0 ? String(values[r][idCol] || '').trim() : '';
      const rowFileId = fileIdCol >= 0 ? String(values[r][fileIdCol] || '').trim() : '';

      if ((id && rowId === id) || (fileId && rowFileId === fileId)) {
        if (titleCol >= 0) sheet.getRange(r + 1, titleCol + 1).setValue(judul);
        if (descCol >= 0) sheet.getRange(r + 1, descCol + 1).setValue(deskripsi);
        if (ketCol >= 0) sheet.getRange(r + 1, ketCol + 1).setValue(deskripsi);

        if (fileId) {
          try {
            const driveFile = DriveApp.getFileById(fileId);
            driveFile.setDescription('[[LERESSAE_MEDIA_V2]]' + JSON.stringify({
              judul: judul,
              deskripsi: deskripsi
            }));
          } catch (driveError) {
            console.warn('Metadata Drive tidak dapat diperbarui untuk ' + fileId + ': ' + driveError.message);
          }
        }

        updated++;
        break;
      }
    }
  });

  SpreadsheetApp.flush();
  clearMediaCache_();

  return {
    success: true,
    message: updated + ' metadata media berhasil disinkronkan.',
    updated: updated
  };
}

function deleteMedia_(payload) {
  const mediaId = String(payload.ID_MEDIA || payload.id || '').trim();
  if (!mediaId) throw new Error('ID media wajib diisi.');
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.MEDIA);
  if (!sheet || sheet.getLastRow() < 2) throw new Error('Media tidak ditemukan.');
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idCol = findHeaderIndex_(headers, ['ID_MEDIA', 'id_media']);
  const fileIdCol = findHeaderIndex_(headers, ['FILE_ID', 'file_id']);
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idCol] || '') !== mediaId) continue;
    const fileId = fileIdCol >= 0 ? String(values[r][fileIdCol] || '') : '';
    if (fileId) DriveApp.getFileById(fileId).setTrashed(true);
    sheet.deleteRow(r + 1);
    clearMediaCache_();
    return { success: true, message: 'Media dan file Drive berhasil dihapus.', data: { ID_MEDIA: mediaId } };
  }
  throw new Error('Media tidak ditemukan.');
}

function getOrCreateDriveSubfolder_(parent, name) {
  const folders = parent.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parent.createFolder(name);
}

function driveDirectUrl_(fileId) {
  return 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(fileId);
}

function getCompletedConsultations_() {
  const statuses = getConsultationStatuses_();
  return {
    success: true,
    data: {
      completedKeys: Array.from(statuses.completedKeys),
      satisfiedKeys: Array.from(statuses.satisfiedKeys),
      answers: statuses.answers,
      threads: statuses.threads,
      customerEmails: statuses.customerEmails
    }
  };
}

function getConsultationRecordByKey_(key) {
  let savedEmail = '';
  try {
    const statusSheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID)
      .getSheetByName(CONFIG.SHEETS.CONSULTATION_STATUS);
    if (statusSheet && statusSheet.getLastRow() > 1) {
      const statusValues = statusSheet.getDataRange().getValues();
      const statusHeaders = statusValues[0].map(String);
      const statusKeyColumn = findHeaderIndex_(statusHeaders, ['consultation_key']);
      const statusEmailColumn = findHeaderIndex_(statusHeaders, ['customer_email']);
      if (statusKeyColumn >= 0 && statusEmailColumn >= 0) {
        const statusRow = statusValues.slice(1).find(function(row) {
          return String(row[statusKeyColumn] || '') === key;
        });
        if (statusRow) savedEmail = String(statusRow[statusEmailColumn] || '').trim();
      }
    }
  } catch (error) {}

  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = spreadsheet.getSheets().find(function(item) {
    return String(item.getSheetId()) === String(CONFIG.CONSULTATION_RESPONSES_GID);
  });
  if (!sheet || sheet.getLastRow() < 2) return null;

  const values = sheet.getDataRange().getDisplayValues();
  const normalizeHeader = function(value) {
    return String(value || '').replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ');
  };
  const headerIndex = values.findIndex(function(row) {
    const headers = row.map(normalizeHeader);
    return headers.indexOf('timestamp') >= 0
      && headers.indexOf('nama') >= 0
      && headers.indexOf('no whatsapp') >= 0
      && headers.indexOf('topik konsultasi') >= 0;
  });
  if (headerIndex < 0) return null;

  const headers = values[headerIndex].map(normalizeHeader);
  const findColumn = function(aliases) {
    for (let i = 0; i < aliases.length; i++) {
      const index = headers.indexOf(aliases[i]);
      if (index >= 0) return index;
    }
    for (let i = 0; i < headers.length; i++) {
      if (aliases.some(function(alias) {
        return headers[i].indexOf(alias) >= 0;
      })) return i;
    }
    return -1;
  };
  const columns = {
    timestamp: headers.indexOf('timestamp'),
    name: headers.indexOf('nama'),
    phone: headers.indexOf('no whatsapp'),
    topic: headers.indexOf('topik konsultasi'),
    description: findColumn([
      'deskripsi permasalahan', 'deskripsi kerusakan', 'deskripsi kerusakan mesin',
      'deskripsi kerusakan yang dialami', 'deskripsi masalah', 'keluhan'
    ]),
    email: findColumn(['email', 'e-mail', 'alamat email', 'email address', 'alamat surel'])
  };

  for (let rowIndex = headerIndex + 1; rowIndex < values.length; rowIndex++) {
    const row = values[rowIndex];
    const identity = JSON.stringify([
      String(row[columns.timestamp] || '').trim(),
      String(row[columns.name] || '').trim(),
      String(row[columns.phone] || '').trim(),
      String(row[columns.topic] || '').trim(),
      columns.description >= 0 ? String(row[columns.description] || '').trim() : ''
    ]);
    const digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      identity,
      Utilities.Charset.UTF_8
    );
    const rowKey = digest.map(function(byte) {
      return ('0' + ((byte < 0 ? byte + 256 : byte).toString(16))).slice(-2);
    }).join('');
    if (rowKey === key) {
      return {
        name: String(row[columns.name] || '').trim(),
        phone: String(row[columns.phone] || '').trim(),
        topic: String(row[columns.topic] || '').trim(),
        email: savedEmail || (columns.email >= 0 ? String(row[columns.email] || '').trim() : '')
      };
    }
  }
  return null;
}

function escapeHtml_(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sendConsultationEmail_(to, subject, body, htmlBody) {
  const recipient = String(to || '').trim();
  if (!recipient || recipient.indexOf('@') < 0) return false;
  if (typeof MailApp === 'undefined') throw new Error('MailApp tidak tersedia. Aktifkan izin Gmail pada Apps Script.');
  const options = {
    to: recipient,
    subject: subject,
    body: body,
    name: 'LERES SAE'
  };
  if (htmlBody) {
    options.htmlBody = htmlBody;
  }
  MailApp.sendEmail(options);
  return true;
}

function enqueueConsultationEmail_(notificationId, to, subject, body, htmlBody) {
  const id = String(notificationId || '').trim();
  const recipient = String(to || '').trim();
  if (!id || id.length > 128) throw new Error('Identitas notifikasi konsultasi tidak valid.');
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return { queued: false, sent: false, error: 'Alamat email penerima tidak valid atau belum tersedia.' };
  }

  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_EMAIL_QUEUE, CONSULTATION_EMAIL_QUEUE_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idColumn = findHeaderIndex_(headers, ['notification_id']);
  const recipientColumn = findHeaderIndex_(headers, ['recipient']);
  const subjectColumn = findHeaderIndex_(headers, ['subject']);
  const bodyColumn = findHeaderIndex_(headers, ['body']);
  const htmlBodyColumn = findHeaderIndex_(headers, ['html_body']);
  const statusColumn = findHeaderIndex_(headers, ['status']);
  const createdAtColumn = findHeaderIndex_(headers, ['created_at']);
  const errorColumn = findHeaderIndex_(headers, ['last_error']);
  if ([idColumn, recipientColumn, subjectColumn, bodyColumn, htmlBodyColumn, statusColumn, createdAtColumn, errorColumn].some(function(column) { return column < 0; })) {
    throw new Error('Kolom antrean email konsultasi tidak lengkap.');
  }

  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    if (String(values[rowIndex][idColumn] || '') !== id) continue;
    const status = String(values[rowIndex][statusColumn] || '').trim();
    if (status === 'SENT') return { queued: false, sent: true, error: '' };
    if (status === 'FAILED') {
      return {
        queued: false,
        sent: false,
        error: String(values[rowIndex][errorColumn] || 'Notifikasi sebelumnya gagal dikirim.')
      };
    }
    if (status === 'PENDING') {
      try {
        ensureConsultationEmailQueueTrigger_();
      } catch (error) {
        console.error('Gagal menjadwalkan email konsultasi:', error);
        return { queued: false, sent: false, error: error && error.message ? error.message : String(error) };
      }
    }
    return { queued: true, sent: false, error: '' };
  }

  const row = [];
  row[idColumn] = id;
  row[recipientColumn] = recipient;
  row[subjectColumn] = String(subject || '');
  row[bodyColumn] = String(body || '');
  row[htmlBodyColumn] = String(htmlBody || '');
  row[statusColumn] = 'PENDING';
  row[createdAtColumn] = new Date().toISOString();
  row[errorColumn] = '';
  const rowValues = Array(headers.length).fill('');
  Object.keys(row).forEach(function(column) {
    rowValues[Number(column)] = row[column];
  });
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, rowValues.length).setValues([rowValues]);

  try {
    ensureConsultationEmailQueueTrigger_();
  } catch (error) {
    console.error('Gagal menjadwalkan email konsultasi:', error);
    return { queued: false, sent: false, error: error && error.message ? error.message : String(error) };
  }
  return { queued: true, sent: false, error: '' };
}

function ensureConsultationEmailQueueTrigger_() {
  const handler = 'processConsultationEmailQueue_';
  const existing = ScriptApp.getProjectTriggers().some(function(trigger) {
    return trigger.getHandlerFunction() === handler;
  });
  if (!existing) {
    ScriptApp.newTrigger(handler).timeBased().after(1000).create();
  }
}

/**
 * Jalankan fungsi ini sekali dari Apps Script untuk membuat pemicu antrean
 * email konsultasi berbasis waktu. Fungsi ini aman dijalankan berulang kali.
 */
function setupConsultationEmailQueueTrigger() {
  const handler = 'processConsultationEmailQueue_';
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === handler) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  ScriptApp.newTrigger(handler)
    .timeBased()
    .everyMinutes(5)
    .create();
  return 'Pemicu antrean email konsultasi berhasil dipasang setiap 5 menit.';
}

function processConsultationEmailQueue_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let queueItems = [];
  let sheet;
  let columns;
  try {
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_EMAIL_QUEUE, CONSULTATION_EMAIL_QUEUE_HEADERS);
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    columns = {
      recipient: findHeaderIndex_(headers, ['recipient']),
      subject: findHeaderIndex_(headers, ['subject']),
      body: findHeaderIndex_(headers, ['body']),
      htmlBody: findHeaderIndex_(headers, ['html_body']),
      status: findHeaderIndex_(headers, ['status']),
      error: findHeaderIndex_(headers, ['last_error'])
    };
    if (Object.keys(columns).some(function(key) { return columns[key] < 0; })) {
      throw new Error('Kolom antrean email konsultasi tidak lengkap.');
    }

    ScriptApp.getProjectTriggers().forEach(function(trigger) {
      if (trigger.getHandlerFunction() === 'processConsultationEmailQueue_') {
        ScriptApp.deleteTrigger(trigger);
      }
    });

    values.slice(1).some(function(row, rowIndex) {
      if (queueItems.length >= 10) return true;
      if (String(row[columns.status] || '').trim() !== 'PENDING') return false;
      const sheetRow = rowIndex + 2;
      sheet.getRange(sheetRow, columns.status + 1).setValue('PROCESSING');
      queueItems.push({
        row: sheetRow,
        recipient: String(row[columns.recipient] || ''),
        subject: String(row[columns.subject] || ''),
        body: String(row[columns.body] || ''),
        htmlBody: String(row[columns.htmlBody] || '')
      });
      return false;
    });
  } finally {
    lock.releaseLock();
  }

  const outcomes = queueItems.map(function(item) {
    try {
      const sent = sendConsultationEmail_(item.recipient, item.subject, item.body, item.htmlBody);
      return {
        row: item.row,
        status: sent ? 'SENT' : 'FAILED',
        error: sent ? '' : 'Alamat email penerima tidak valid atau MailApp tidak tersedia.'
      };
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      console.error('Gagal mengirim email konsultasi ke ' + item.recipient + ':', message);
      return { row: item.row, status: 'FAILED', error: message };
    }
  });

  lock.waitLock(10000);
  try {
    outcomes.forEach(function(outcome) {
      sheet.getRange(outcome.row, columns.status + 1).setValue(outcome.status);
      sheet.getRange(outcome.row, columns.error + 1).setValue(outcome.error);
    });
    const values = sheet.getDataRange().getValues();
    const hasPending = values.slice(1).some(function(row) {
      return String(row[columns.status] || '').trim() === 'PENDING';
    });
    if (hasPending) ensureConsultationEmailQueueTrigger_();
  } finally {
    lock.releaseLock();
  }
}

function testConsultationEmailNotification(body) {
  const targetEmail = (body && body.email) ? String(body.email).trim() : CONFIG.ADMIN_EMAIL;
  const sent = sendConsultationEmail_(
    targetEmail,
    'LERES SAE - Uji Notifikasi Konsultasi',
    'Ini adalah email uji notifikasi konsultasi LERES SAE. Jika email ini diterima, fungsi MailApp dan notifikasi email chat konsultasi berfungsi dengan baik.',
    '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">' +
    '  <div style="background-color: #1e3a8a; padding: 16px; border-radius: 6px; text-align: center; color: white;">' +
    '    <h2 style="margin: 0; font-size: 20px;">LERES SAE</h2>' +
    '    <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Uji Coba Sistem Notifikasi Email</p>' +
    '  </div>' +
    '  <div style="padding: 20px 0;">' +
    '    <p style="font-size: 15px; color: #334155;">Halo,</p>' +
    '    <p style="font-size: 14px; color: #334155;">Ini adalah email uji coba untuk memastikan sistem notifikasi email chat konsultasi LERES SAE berfungsi.</p>' +
    '    <div style="background-color: #ecfdf5; border-left: 4px solid #10b981; padding: 12px 16px; margin: 16px 0; border-radius: 0 6px 6px 0;">' +
    '      <p style="margin: 0; font-size: 14px; color: #065f46; font-weight: bold;">Layanan email dan MailApp aktif serta dapat mengirim email.</p>' +
    '    </div>' +
    '  </div>' +
    '</div>'
  );
  return { success: sent, message: sent ? ('Email uji berhasil dikirim ke ' + targetEmail + '.') : 'Alamat email uji tidak valid.' };
}

function getConsultationStatuses_() {
  const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const keyColumn = findHeaderIndex_(headers, ['consultation_key']);
  const completedAtColumn = findHeaderIndex_(headers, ['completed_at']);
  const answerColumn = findHeaderIndex_(headers, ['answer']);
  const threadColumn = findHeaderIndex_(headers, ['thread']);
  const customerEmailColumn = findHeaderIndex_(headers, ['customer_email']);
  if (keyColumn < 0 || completedAtColumn < 0 || answerColumn < 0) throw new Error('Kolom status konsultasi tidak ditemukan.');
  const completedKeys = new Set();
  const satisfiedKeys = new Set();
  const answers = {};
  const threads = {};
  const customerEmails = {};
  values.slice(1).forEach(function(row) {
    const key = String(row[keyColumn] || '');
    if (!key) return;
    const completedAt = String(row[completedAtColumn] || '').trim();
    if (completedAt) completedKeys.add(key);
    const completedByColumn = findHeaderIndex_(headers, ['completed_by']);
    if (completedByColumn >= 0 && String(row[completedByColumn] || '').trim() === 'Pelanggan - Puas') {
      satisfiedKeys.add(key);
    }
    const answer = String(row[answerColumn] || '').trim();
    if (answer) answers[key] = answer;
    if (customerEmailColumn >= 0) {
      const customerEmail = String(row[customerEmailColumn] || '').trim();
      if (customerEmail) customerEmails[key] = customerEmail;
    }
    if (threadColumn >= 0) {
      try {
        const parsed = JSON.parse(String(row[threadColumn] || ''));
        if (Array.isArray(parsed)) threads[key] = parsed;
      } catch (error) {
        threads[key] = [];
      }
    }
  });
  return { completedKeys: completedKeys, satisfiedKeys: satisfiedKeys, answers: answers, threads: threads, customerEmails: customerEmails };
}

function saveConsultationAnswer_(body, session) {
  const key = String(body.consultationKey || '').trim();
  const answer = String(body.answer || '').trim();
  const messageId = String(body.messageId || Utilities.getUuid()).trim();
  const inputCustomerEmail = String(body.customerEmail || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error('Identitas konsultasi tidak valid.');
  if (!answer) throw new Error('Isi jawaban konsultasi terlebih dahulu.');
  if (answer.length > 5000) throw new Error('Jawaban maksimal 5000 karakter.');
  if (!messageId || messageId.length > 128) throw new Error('Identitas pesan konsultasi tidak valid.');
  if (inputCustomerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputCustomerEmail)) {
    throw new Error('Format email IKM tidak valid.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    const keyColumn = findHeaderIndex_(headers, ['consultation_key']);
    const completedAtColumn = findHeaderIndex_(headers, ['completed_at']);
    const completedByColumn = findHeaderIndex_(headers, ['completed_by']);
    const answerColumn = findHeaderIndex_(headers, ['answer']);
    const answeredByColumn = findHeaderIndex_(headers, ['answered_by']);
    let threadColumn = findHeaderIndex_(headers, ['thread']);
    let customerEmailColumn = findHeaderIndex_(headers, ['customer_email']);
    if (threadColumn < 0) {
      threadColumn = sheet.getLastColumn();
      sheet.getRange(1, threadColumn + 1).setValue('thread');
    }
    if (customerEmailColumn < 0) {
      customerEmailColumn = sheet.getLastColumn();
      sheet.getRange(1, customerEmailColumn + 1).setValue('customer_email');
    }
    if ([keyColumn, completedAtColumn, completedByColumn, answerColumn, answeredByColumn].some(function(column) { return column < 0; })) {
      throw new Error('Kolom status konsultasi tidak lengkap.');
    }

    const now = new Date().toISOString();
    let targetRow = -1;
    for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
      if (String(values[rowIndex][keyColumn] || '') === key) {
        targetRow = rowIndex + 1;
        break;
      }
    }
    if (targetRow < 0) {
      targetRow = sheet.getLastRow() + 1;
      sheet.getRange(targetRow, keyColumn + 1).setValue(key);
    }
    sheet.getRange(targetRow, answerColumn + 1).setValue(answer);
    const senderName = String(session.username || 'Petugas');
    sheet.getRange(targetRow, answeredByColumn + 1).setValue(senderName);

    let thread = [];
    const rawThread = String(sheet.getRange(targetRow, threadColumn + 1).getValue() || '');
    if (rawThread) {
      try {
        const parsed = JSON.parse(rawThread);
        if (Array.isArray(parsed)) thread = parsed;
      } catch (error) {}
    }
    const alreadyStored = thread.some(function(item) {
      return String(item && item.messageId || '') === messageId;
    });
    if (!alreadyStored) {
      thread.push({
        sender: 'admin',
        name: senderName,
        message: answer,
        at: now,
        messageId: messageId
      });
      sheet.getRange(targetRow, threadColumn + 1).setValue(JSON.stringify(thread));
    }

    const consultation = getConsultationRecordByKey_(key);
    const savedCustomerEmail = String(sheet.getRange(targetRow, customerEmailColumn + 1).getValue() || '').trim();
    const recipientEmail = savedCustomerEmail || (consultation && consultation.email ? consultation.email : '') || inputCustomerEmail;

    if (recipientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      if (recipientEmail !== savedCustomerEmail) {
        sheet.getRange(targetRow, customerEmailColumn + 1).setValue(recipientEmail);
      }
    }

    let notificationQueued = false;
    let notificationSent = false;
    let notificationError = '';
    if (recipientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      const customerName = (consultation && consultation.name) ? consultation.name : 'Bapak/Ibu';
      const topic = (consultation && consultation.topic) ? consultation.topic : 'Konsultasi';
      const subject = '🔔 LERES SAE - Konsultasi Anda Mendapat Balasan (' + topic + ')';
      const plainBody = [
        'Halo ' + customerName + ',',
        '',
        'Petugas LERES SAE (' + senderName + ') telah membalas pesan konsultasi Anda terkait "' + topic + '":',
        '',
        answer,
        '',
        'Silakan buka halaman Cek Status Konsultasi untuk melihat percakapan lengkap atau membalas pesan:',
        'https://adminleressae.github.io/Leres-Sae/#page-status'
      ].join('\n');

      const htmlBody = [
        '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">',
        '  <div style="background-color: #1e3a8a; padding: 16px; border-radius: 6px; text-align: center; color: white;">',
        '    <h2 style="margin: 0; font-size: 20px;">LERES SAE</h2>',
        '    <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Layanan Responsif Servis Alat dan Mesin</p>',
        '  </div>',
        '  <div style="padding: 20px 0;">',
        '    <p style="font-size: 15px; color: #334155;">Halo <strong>' + escapeHtml_(customerName) + '</strong>,</p>',
        '    <p style="font-size: 14px; color: #334155;">Petugas LERES SAE (<strong>' + escapeHtml_(senderName) + '</strong>) telah membalas permohonan konsultasi Anda terkait <strong>' + escapeHtml_(topic) + '</strong>:</p>',
        '    <div style="background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 14px 16px; margin: 16px 0; border-radius: 0 6px 6px 0;">',
        '      <p style="margin: 0; font-size: 14px; color: #1e293b; white-space: pre-wrap;">' + escapeHtml_(answer) + '</p>',
        '    </div>',
        '    <p style="font-size: 14px; color: #334155;">Silakan buka halaman Cek Status Konsultasi untuk melihat seluruh riwayat percakapan atau membalas chat:</p>',
        '    <div style="text-align: center; margin: 24px 0;">',
        '      <a href="https://adminleressae.github.io/Leres-Sae/#page-status" style="background-color: #2563eb; color: white; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">Buka Chat Konsultasi</a>',
        '    </div>',
        '  </div>',
        '  <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">',
        '  <div style="font-size: 12px; color: #64748b; text-align: center;">',
        '    <p style="margin: 0;">Email ini dikirim secara otomatis oleh sistem konsultasi LERES SAE.</p>',
        '  </div>',
        '</div>'
      ].join('\n');

      try {
        const notification = enqueueConsultationEmail_(messageId, recipientEmail, subject, plainBody, htmlBody);
        notificationQueued = notification.queued;
        notificationSent = notification.sent;
        notificationError = notification.error;
      } catch (error) {
        notificationError = error && error.message ? error.message : String(error);
        console.error('Gagal mengantrekan email balasan konsultasi kepada IKM:', notificationError);
      }
    } else {
      notificationError = 'Alamat email IKM belum tersedia.';
    }

    return {
      success: true,
      data: {
        consultationKey: key,
        answer: answer,
        completedAt: now,
        recipientEmail: recipientEmail,
        notificationQueued: notificationQueued,
        notificationSent: notificationSent,
        notificationError: notificationError,
        messageId: messageId
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function markConsultationSatisfied_(body) {
  const key = String(body.consultationKey || '').trim();
  const phone = String(body.phone || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error('Identitas konsultasi tidak valid.');
  if (!normalizePhone_(phone)) throw new Error('Nomor WhatsApp tidak valid.');

  const publicMatches = getPublicConsultationStatus_(phone);
  const owned = Array.isArray(publicMatches.data) && publicMatches.data.some(function(item) {
    return item.key === key;
  });
  if (!owned) throw new Error('Konsultasi tidak ditemukan untuk nomor WhatsApp tersebut.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    const keyColumn = findHeaderIndex_(headers, ['consultation_key']);
    const completedAtColumn = findHeaderIndex_(headers, ['completed_at']);
    const completedByColumn = findHeaderIndex_(headers, ['completed_by']);
    if (keyColumn < 0 || completedAtColumn < 0 || completedByColumn < 0) {
      throw new Error('Kolom status konsultasi tidak ditemukan.');
    }

    let targetRow = -1;
    for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
      if (String(values[rowIndex][keyColumn] || '') === key) {
        targetRow = rowIndex + 1;
        break;
      }
    }
    if (targetRow < 0) targetRow = sheet.getLastRow() + 1;
    if (targetRow > sheet.getLastRow()) sheet.getRange(targetRow, keyColumn + 1).setValue(key);

    const now = new Date().toISOString();
    sheet.getRange(targetRow, completedAtColumn + 1).setValue(now);
    sheet.getRange(targetRow, completedByColumn + 1).setValue('Pelanggan - Puas');
    return { success: true, data: { consultationKey: key, satisfiedAt: now } };
  } finally {
    lock.releaseLock();
  }
}

function saveCustomerConsultationMessage_(body) {
  const key = String(body.consultationKey || '').trim();
  const phone = String(body.phone || '').trim();
  const message = String(body.message || '').trim();
  const messageId = String(body.messageId || Utilities.getUuid()).trim();
  const email = String(body.email || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error('Identitas konsultasi tidak valid.');
  if (!normalizePhone_(phone)) throw new Error('Nomor WhatsApp tidak valid.');
  if (!message) throw new Error('Tulis pesan chat terlebih dahulu.');
  if (message.length > 5000) throw new Error('Pesan maksimal 5000 karakter.');
  if (!messageId || messageId.length > 128) throw new Error('Identitas pesan konsultasi tidak valid.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Alamat email tidak valid.');
  }

  const publicMatches = getPublicConsultationStatus_(phone);
  const matchedItem = Array.isArray(publicMatches.data) && publicMatches.data.find(function(item) {
    return item.key === key;
  });
  if (!matchedItem) throw new Error('Konsultasi tidak ditemukan untuk nomor WhatsApp tersebut.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    const keyColumn = findHeaderIndex_(headers, ['consultation_key']);
    let threadColumn = findHeaderIndex_(headers, ['thread']);
    const completedAtColumn = findHeaderIndex_(headers, ['completed_at']);
    const completedByColumn = findHeaderIndex_(headers, ['completed_by']);
    let customerEmailColumn = findHeaderIndex_(headers, ['customer_email']);
    if (customerEmailColumn < 0) {
      customerEmailColumn = sheet.getLastColumn();
      sheet.getRange(1, customerEmailColumn + 1).setValue('customer_email');
    }
    if (keyColumn < 0 || completedAtColumn < 0) throw new Error('Kolom status konsultasi tidak ditemukan.');
    if (threadColumn < 0) {
      threadColumn = sheet.getLastColumn();
      sheet.getRange(1, threadColumn + 1).setValue('thread');
    }

    let targetRow = -1;
    for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
      if (String(values[rowIndex][keyColumn] || '') === key) {
        targetRow = rowIndex + 1;
        break;
      }
    }
    if (targetRow < 0) targetRow = sheet.getLastRow() + 1;
    if (targetRow > sheet.getLastRow()) sheet.getRange(targetRow, keyColumn + 1).setValue(key);

    const now = new Date().toISOString();

    const consultation = getConsultationRecordByKey_(key);
    const currentCustomerEmail = String(sheet.getRange(targetRow, customerEmailColumn + 1).getValue() || '').trim();
    const effectiveEmail = email || currentCustomerEmail || (consultation && consultation.email ? consultation.email : '');
    if (effectiveEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(effectiveEmail)) {
      if (effectiveEmail !== currentCustomerEmail) {
        sheet.getRange(targetRow, customerEmailColumn + 1).setValue(effectiveEmail);
      }
    }

    let thread = [];
    const rawThread = String(sheet.getRange(targetRow, threadColumn + 1).getValue() || '');
    if (rawThread) {
      try {
        const parsed = JSON.parse(rawThread);
        if (Array.isArray(parsed)) thread = parsed;
      } catch (error) {}
    }
    const alreadyStored = thread.some(function(item) {
      return String(item && item.messageId || '') === messageId;
    });
    const customerName = (consultation && consultation.name) || matchedItem.name || 'Pelanggan';
    if (!alreadyStored) {
      sheet.getRange(targetRow, completedAtColumn + 1).clearContent();
      if (completedByColumn >= 0) sheet.getRange(targetRow, completedByColumn + 1).clearContent();
      thread.push({
        sender: 'customer',
        name: customerName,
        message: message,
        at: now,
        messageId: messageId
      });
      sheet.getRange(targetRow, threadColumn + 1).setValue(JSON.stringify(thread));
    }

    let notificationQueued = false;
    let notificationSent = false;
    let notificationError = '';
    try {
      const topic = (consultation && consultation.topic) || matchedItem.topic || 'Konsultasi';
      const customerPhone = (consultation && consultation.phone) || phone;
      const plainBody = [
        'Terdapat pesan chat baru dari IKM/Pelanggan pada konsultasi:',
        '',
        'Nama IKM: ' + customerName,
        'No. WhatsApp: ' + customerPhone,
        'Email IKM: ' + (effectiveEmail || '-'),
        'Topik: ' + topic,
        '',
        'Pesan Chat:',
        message,
        '',
        'Silakan buka halaman admin konsultasi LERES SAE untuk membalas:',
        'https://adminleressae.github.io/Leres-Sae/#page-admin'
      ].join('\n');

      const htmlBody = [
        '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">',
        '  <div style="background-color: #1e3a8a; padding: 16px; border-radius: 6px; text-align: center; color: white;">',
        '    <h2 style="margin: 0; font-size: 20px;">LERES SAE</h2>',
        '    <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Notifikasi Chat Konsultasi Masuk</p>',
        '  </div>',
        '  <div style="padding: 20px 0;">',
        '    <p style="font-size: 14px; color: #334155;">Terdapat pesan chat / pertanyaan lanjutan baru dari IKM:</p>',
        '    <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 14px;">',
        '      <tr><td style="padding: 6px 0; color: #64748b; width: 130px;">Nama IKM</td><td style="padding: 6px 0; font-weight: bold; color: #1e293b;">: ' + escapeHtml_(customerName) + '</td></tr>',
        '      <tr><td style="padding: 6px 0; color: #64748b;">WhatsApp</td><td style="padding: 6px 0; color: #1e293b;">: ' + escapeHtml_(customerPhone) + '</td></tr>',
        '      <tr><td style="padding: 6px 0; color: #64748b;">Email IKM</td><td style="padding: 6px 0; color: #1e293b;">: ' + escapeHtml_(effectiveEmail || '-') + '</td></tr>',
        '      <tr><td style="padding: 6px 0; color: #64748b;">Topik</td><td style="padding: 6px 0; color: #1e293b;">: ' + escapeHtml_(topic) + '</td></tr>',
        '    </table>',
        '    <div style="background-color: #f1f5f9; border-left: 4px solid #0284c7; padding: 14px 16px; margin: 16px 0; border-radius: 0 6px 6px 0;">',
        '      <p style="margin: 0 0 6px; font-size: 12px; font-weight: bold; color: #0369a1; text-transform: uppercase;">Pesan Chat:</p>',
        '      <p style="margin: 0; font-size: 14px; color: #1e293b; white-space: pre-wrap;">' + escapeHtml_(message) + '</p>',
        '    </div>',
        '    <div style="text-align: center; margin: 24px 0;">',
        '      <a href="https://adminleressae.github.io/Leres-Sae/#page-admin" style="background-color: #1e3a8a; color: white; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">Buka Halaman Admin Konsultasi</a>',
        '    </div>',
        '  </div>',
        '  <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">',
        '  <div style="font-size: 12px; color: #64748b; text-align: center;">',
        '    <p style="margin: 0;">Email ini dikirim secara otomatis oleh sistem LERES SAE saat pelanggan mengirim chat.</p>',
        '  </div>',
        '</div>'
      ].join('\n');

      const notification = enqueueConsultationEmail_(
        messageId,
        CONFIG.ADMIN_EMAIL,
        '💬 LERES SAE - Chat Baru dari ' + customerName + ' (' + topic + ')',
        plainBody,
        htmlBody
      );
      notificationQueued = notification.queued;
      notificationSent = notification.sent;
      notificationError = notification.error;
    } catch (error) {
      notificationError = error && error.message ? error.message : String(error);
      console.error('Gagal mengantrekan email pertanyaan lanjutan konsultasi kepada admin:', notificationError);
    }

    return {
      success: true,
      data: {
        consultationKey: key,
        message: message,
        at: now,
        messageId: messageId,
        customerEmail: effectiveEmail,
        notificationQueued: notificationQueued,
        notificationSent: notificationSent,
        notificationError: notificationError
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function completeConsultation_(body, session) {
  const key = String(body.consultationKey || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(key)) {
    throw new Error('Identitas konsultasi tidak valid.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ensureSheet_(spreadsheet, CONFIG.SHEETS.CONSULTATION_STATUS, CONSULTATION_STATUS_HEADERS);
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    const keyColumn = findHeaderIndex_(headers, ['consultation_key']);
    const completedAtColumn = findHeaderIndex_(headers, ['completed_at']);
    const completedByColumn = findHeaderIndex_(headers, ['completed_by']);
    if (keyColumn < 0 || completedAtColumn < 0 || completedByColumn < 0) throw new Error('Kolom status konsultasi tidak lengkap.');

    for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
      if (String(values[rowIndex][keyColumn] || '') === key) {
        if (String(values[rowIndex][completedAtColumn] || '').trim()) {
          return { success: true, alreadyCompleted: true };
        }
        const targetRow = rowIndex + 1;
        sheet.getRange(targetRow, completedAtColumn + 1).setValue(new Date().toISOString());
        sheet.getRange(targetRow, completedByColumn + 1).setValue(String(session.username || 'ADMIN'));
        return { success: true, alreadyCompleted: false };
      }
    }

    sheet.appendRow([key, new Date().toISOString(), String(session.username || 'ADMIN'), '', '', '']);
    return { success: true, alreadyCompleted: false };
  } finally {
    lock.releaseLock();
  }
}

/* ==========================================================
   LOCATIONS
   ========================================================== */

function getConsultationAttachment_(fileId) {
  const id = String(fileId || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,}$/.test(id)) {
    throw new Error('ID file lampiran tidak valid.');
  }

  const file = DriveApp.getFileById(id);
  const maxSize = 20 * 1024 * 1024;
  if (file.getSize() > maxSize) {
    throw new Error('Lampiran terlalu besar untuk pratinjau di aplikasi (maksimal 20 MB).');
  }

  const blob = file.getBlob();
  const bytes = blob.getBytes();
  if (bytes.length > maxSize) {
    throw new Error('Lampiran terlalu besar untuk pratinjau di aplikasi (maksimal 20 MB).');
  }

  const mimeType = blob.getContentType() || 'application/octet-stream';
  if (!/^(image\/|video\/|application\/pdf$)/i.test(mimeType)) {
    throw new Error('Jenis file ini belum didukung untuk pratinjau langsung.');
  }

  return {
    success: true,
    data: {
      name: file.getName(),
      mimeType: mimeType,
      dataUrl: 'data:' + mimeType + ';base64,' + Utilities.base64Encode(bytes)
    }
  };
}

function getAgenda_() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  ensureSheet_(ss, CONFIG.SHEETS.AGENDA, AGENDA_HEADERS);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.AGENDA);
  if (!sheet || sheet.getLastRow() < 2) return { success: true, data: [] };
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, AGENDA_HEADERS.length).getDisplayValues();
  return { success: true, data: values.filter(row => row[0] && row[1]).map(row => ({ id: row[0], date: row[1], title: row[2], description: row[3], createdAt: row[4], updatedAt: row[5], updatedBy: row[6], googleEventId: row[7] || '' })) };
}

function getAgendaIntegrationStatus_() {
  const calendarId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CALENDAR_ID');
  if (!calendarId) {
    return {
      success: true,
      data: {
        connected: false,
        message: 'Atur GOOGLE_CALENDAR_ID di Apps Script > Project Settings > Script Properties, lalu izinkan akses Google Calendar.'
      }
    };
  }

  try {
    const calendar = CalendarApp.getCalendarById(calendarId);
    return {
      success: true,
      data: calendar
        ? { connected: true, calendarName: calendar.getName(), message: 'Agenda tersambung ke Google Calendar.' }
        : { connected: false, message: 'Kalender tidak ditemukan. Periksa GOOGLE_CALENDAR_ID dan akses akun Apps Script.' }
    };
  } catch (error) {
    return {
      success: true,
      data: {
        connected: false,
        message: 'Google Calendar tidak dapat diakses: ' + (error && error.message ? error.message : String(error))
      }
    };
  }
}

function getAgendaCalendar_() {
  const calendarId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CALENDAR_ID');
  if (!calendarId) throw new Error('Google Calendar belum diatur. Tambahkan GOOGLE_CALENDAR_ID di Apps Script > Project Settings > Script Properties.');
  const calendar = CalendarApp.getCalendarById(calendarId);
  if (!calendar) throw new Error('Google Calendar tidak ditemukan. Periksa GOOGLE_CALENDAR_ID dan akses akun Apps Script.');
  return calendar;
}

function authorizeAgendaCalendar() {
  const calendar = getAgendaCalendar_();
  return { success: true, calendarName: calendar.getName() };
}

function parseAgendaDate_(date) {
  const value = String(date || '').trim();
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error('Tanggal kegiatan tidak valid.');
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (parsed.getFullYear() !== Number(match[1]) || parsed.getMonth() !== Number(match[2]) - 1 || parsed.getDate() !== Number(match[3])) {
    throw new Error('Tanggal kegiatan tidak valid.');
  }
  return parsed;
}

function syncAgendaEvent_(calendar, agenda, eventId) {
  const event = eventId ? calendar.getEventById(String(eventId)) : null;
  if (event) {
    event.setTitle(agenda.title);
    event.setDescription(agenda.description || '');
    event.setAllDayDate(agenda.date);
    return event.getId();
  }
  return calendar.createAllDayEvent(agenda.title, agenda.date, {
    description: agenda.description || ''
  }).getId();
}

function syncAgendaCalendar_() {
  const calendar = getAgendaCalendar_();
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ensureSheet_(ss, CONFIG.SHEETS.AGENDA, AGENDA_HEADERS);
  const rows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, AGENDA_HEADERS.length).getValues()
    : [];
  let synced = 0;
  rows.forEach(function(row, index) {
    if (!row[0] || !row[1] || !row[2]) return;
    const agenda = { date: parseAgendaDate_(row[1]), title: String(row[2]), description: String(row[3] || '') };
    const eventId = syncAgendaEvent_(calendar, agenda, row[7]);
    sheet.getRange(index + 2, 8).setValue(eventId);
    synced++;
  });
  return { success: true, data: { synced: synced, calendarName: calendar.getName() } };
}

function saveAgenda_(payload) {
  const date = String(payload.date || '').trim();
  const title = String(payload.title || '').trim();
  const description = String(payload.description || '').trim();
  const parsedDate = parseAgendaDate_(date);
  if (!title) throw new Error('Keterangan kegiatan wajib diisi.');
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  ensureSheet_(ss, CONFIG.SHEETS.AGENDA, AGENDA_HEADERS);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.AGENDA);
  const now = new Date();
  const id = String(payload.id || Utilities.getUuid());
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, AGENDA_HEADERS.length).getValues() : [];
  const index = rows.findIndex(row => String(row[0]) === id);
  let googleEventId = index >= 0 ? String(rows[index][7] || '') : '';
  if (PropertiesService.getScriptProperties().getProperty('GOOGLE_CALENDAR_ID')) {
    googleEventId = syncAgendaEvent_(getAgendaCalendar_(), {
      date: parsedDate,
      title: title,
      description: description
    }, googleEventId);
  }
  const row = [id, date, title, description, index >= 0 ? rows[index][4] : now, now, String(payload.updatedBy || 'ADMIN'), googleEventId];
  if (index >= 0) sheet.getRange(index + 2, 1, 1, row.length).setValues([row]);
  else sheet.appendRow(row);
  return { success: true, data: { id: id, date: date, title: title, description: description, googleEventId: googleEventId } };
}

function deleteAgenda_(payload) {
  const id = String(payload.id || '').trim();
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  ensureSheet_(ss, CONFIG.SHEETS.AGENDA, AGENDA_HEADERS);
  const sheet = ss.getSheetByName(CONFIG.SHEETS.AGENDA);
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, AGENDA_HEADERS.length).getValues() : [];
  const index = rows.findIndex(row => String(row[0]) === id);
  if (index < 0) throw new Error('Agenda tidak ditemukan.');
  if (rows[index][7]) {
    const calendar = getAgendaCalendar_();
    const event = calendar.getEventById(String(rows[index][7]));
    if (event) event.deleteEvent();
  }
  sheet.deleteRow(index + 2);
  return { success: true, data: { id: id } };
}

function getLocations_() {
  // Tabel lokasi admin bersumber langsung dari jawaban Google Form.
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = getServiceResponseSheet_(ss);
  if (sheet.getLastRow() < 2) return { success: true, data: [] };

  const values = sheet.getDataRange().getDisplayValues();
  const headers = values[0].map(normalizeText_);
  const getValue = function(row, aliases) {
    for (let i = 0; i < aliases.length; i++) {
      const index = headers.indexOf(normalizeText_(aliases[i]));
      if (index >= 0) return String(row[index] || '').trim();
    }
    return '';
  };

  const data = values.slice(1)
    .filter(function(row) {
      return row.some(function(cell) { return String(cell || '').trim() !== ''; });
    })
    .map(function(row) {
      const damage = getValue(row, ['kerusakan yang dialami', 'konsultasi kerusakan', 'keluhan']);
      const serviceType = getValue(row, ['jenis layanan', 'jenis service', 'service type']);
      return {
        date: getValue(row, ['timestamp', 'tanggal']),
        phone: getValue(row, ['no whatsapp', 'nomor whatsapp', 'nomor wa', 'whatsapp', 'phone']),
        name: getValue(row, ['nama', 'name']),
        address: getValue(row, ['alamat', 'address']),
        mapsUrl: getValue(row, ['alamat di google maps', 'google maps', 'link google maps', 'maps']),
        notes: [damage, serviceType].filter(Boolean).join(' • ')
      };
    });

  return { success: true, data: data };
}

function getTechnicians_() {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.USERS);
  if (!sheet || sheet.getLastRow() < 2) return { success: true, data: [] };
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const rows = values.slice(1).map(function(row) {
    const item = objectFromRow_(headers, row);
    return {
      USER_ID: item.USER_ID || item.user_id || '',
      USERNAME: item.USERNAME || item.username || '',
      ROLE: item.ROLE || item.role || '',
      STATUS: item.STATUS || item.status || '',
      NAMA: item.NAMA || item.nama || '',
      NO_WHATSAPP: item.NO_WHATSAPP || item.no_whatsapp || '',
      SPESIALISASI: item.SPESIALISASI || item.spesialisasi || '',
      CREATED_AT: item.CREATED_AT || item.created_at || '',
      UPDATED_AT: item.UPDATED_AT || item.updated_at || '',
      LAST_LOGIN: item.LAST_LOGIN || item.last_login || ''
    };
  }).filter(function(item) {
    const role = String(item.ROLE || '').trim().toLowerCase();
    return (role === 'teknisi' || role === 'technician') && item.USERNAME;
  });
  return { success: true, data: rows };
}

function saveTechnician_(body) {
  const username = String(body.username || body.USERNAME || '').trim();
  const previousUsername = String(body.previousUsername || username).trim();
  const name = String(body.name || body.NAMA || '').trim();
  const password = String(body.password || '');
  const status = String(body.status || body.STATUS || 'AKTIF').trim().toUpperCase();
  if (!username || !name) throw new Error('Nama dan username teknisi wajib diisi.');
  if (!['AKTIF', 'NONAKTIF'].includes(status)) throw new Error('Status teknisi tidak valid.');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.USERS);
    if (!sheet) throw new Error('Sheet USERS tidak ditemukan.');
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(String);
    const usernameCol = findHeaderIndex_(headers, ['USERNAME', 'username', 'user']);
    const roleCol = findHeaderIndex_(headers, ['ROLE', 'role']);
    if (usernameCol < 0 || roleCol < 0) throw new Error('Kolom USERNAME atau ROLE tidak ditemukan.');

    let rowIndex = -1;
    for (let i = 1; i < values.length; i++) {
      const savedUsername = String(values[i][usernameCol] || '').trim().toLowerCase();
      const savedRole = String(values[i][roleCol] || '').trim().toLowerCase();
      if (savedUsername === username.toLowerCase() && savedUsername !== previousUsername.toLowerCase()) {
        throw new Error('Username teknisi sudah digunakan.');
      }
      if (savedUsername === previousUsername.toLowerCase()) {
        if (savedRole !== 'teknisi' && savedRole !== 'technician') throw new Error('Username sudah dipakai akun non-Teknisi.');
        rowIndex = i;
      }
    }
    if (rowIndex < 0 && !password) throw new Error('Password wajib diisi untuk akun baru.');

    const existing = rowIndex >= 0 ? objectFromRow_(headers, values[rowIndex]) : {};
    const now = new Date().toISOString();
    const user = Object.assign({}, existing, {
      USER_ID: existing.USER_ID || existing.user_id || 'USR-TECH-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
      USERNAME: username,
      ROLE: 'TEKNISI',
      STATUS: status,
      NAMA: name,
      NO_WHATSAPP: String(body.phone || body.NO_WHATSAPP || existing.NO_WHATSAPP || ''),
      SPESIALISASI: String(body.specialization || body.SPESIALISASI || existing.SPESIALISASI || ''),
      CREATED_AT: existing.CREATED_AT || now,
      UPDATED_AT: now,
      LAST_LOGIN: existing.LAST_LOGIN || ''
    });
    if (password) user.PASSWORD_HASH = /^[a-f0-9]{64}$/i.test(password) ? password.toLowerCase() : hashPassword_(password);
    if (!user.PASSWORD_HASH) throw new Error('Password teknisi belum tersedia.');

    const row = headers.map(function(header) {
      const value = getObjectField_(user, header);
      return value === undefined ? '' : value;
    });
    if (rowIndex >= 0) sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([row]);
    else sheet.appendRow(row);

    return { success: true, message: 'Akun Teknisi tersimpan di server.', data: { USERNAME: username, NAMA: name, ROLE: 'TEKNISI', STATUS: status } };
  } finally {
    lock.releaseLock();
  }
}

function syncTechnicians_(users) {
  if (!Array.isArray(users)) throw new Error('Daftar akun Teknisi tidak valid.');
  const results = users.map(function(user) {
    return saveTechnician_(user || {});
  });
  return { success: true, message: 'Akun Teknisi berhasil disinkronkan.', count: results.length, data: results.map(function(result) { return result.data; }) };
}

/* ==========================================================
   HELPERS
   ========================================================== */

function parseBody_(e) {
  if (!e) return {};
  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (error) {}
  }
  return e.parameter || {};
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function jsonError_(message, data) {
  return json_({ success: false, message: message || 'Request gagal.', data: data || {} });
}

function createServiceId_() {
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyyMMdd-HHmmss');
  return 'SRV-' + stamp + '-' + Math.floor(100 + Math.random() * 900);
}

function createFormServiceId_(formRow) {
  return 'SRV-FORM-' + String(formRow).trim();
}

function findServiceIdByFormRow_(sheet, formRow) {
  if (!formRow || !sheet || sheet.getLastRow() < 2) return '';

  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const rowCol = findHeaderIndex_(headers, ['form_row', 'FORM_ROW']);
  const idCol = findHeaderIndex_(headers, ['ID', 'id', 'service_id']);

  if (rowCol < 0 || idCol < 0) return '';

  for (let r = 1; r < values.length; r++) {
    if (String(values[r][rowCol]) === String(formRow)) {
      return String(values[r][idCol] || '');
    }
  }

  return '';
}

function getServiceById_(serviceId) {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEETS.SERVICES);
  if (!sheet || sheet.getLastRow() < 2) return {};
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idColumn = findHeaderIndex_(headers, ['ID', 'id', 'service_id']);
  if (idColumn < 0) throw new Error('Kolom ID tidak ditemukan di sheet SERVICES.');
  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    if (String(values[rowIndex][idColumn] || '') === String(serviceId)) {
      return objectFromRow_(headers, values[rowIndex]);
    }
  }
  return {};
}

function objectFromRow_(headers, row) {
  const obj = {};
  headers.forEach(function(header, index) {
    obj[header] = serializeValue_(row[index]);
  });
  obj.id = obj.ID || obj.id || '';
  obj.bukti_foto = getServiceProofValue_(obj);
  return obj;
}

function getServiceProofValue_(record) {
  const proofKeys = ['buktifoto', 'buktiphoto', 'proofphoto', 'proofurl', 'serviceproof',
    'serviceproofurl', 'fototeknisi', 'fototeknisiurl', 'fotoservice', 'fotoservis',
    'fotoserviceurl', 'fotoservisurl', 'servicephoto', 'buktifotoservice',
    'fotohasilservice', 'fotohasilservis', 'fotohasilperbaikan', 'fotoperbaikan'];
  const keys = Object.keys(record || {}).filter(function(name) {
    return proofKeys.indexOf(String(name).replace(/[^a-z0-9]/gi, '').toLowerCase()) >= 0;
  });
  const canonicalKey = keys.find(function(name) {
    return String(name).replace(/[^a-z0-9]/gi, '').toLowerCase() === 'buktifoto';
  });
  if (canonicalKey && record[canonicalKey] !== null && record[canonicalKey] !== undefined
      && String(record[canonicalKey]).trim() !== '') {
    return record[canonicalKey];
  }
  const populatedKey = keys.find(function(name) {
    return record[name] !== null && record[name] !== undefined && String(record[name]).trim() !== '';
  });
  return populatedKey === undefined ? '' : record[populatedKey];
}

function writeObjectToRow_(sheet, rowNumber, headers, object) {
  const row = headers.map(function(header) {
    const value = getObjectField_(object, header);
    return value === undefined ? '' : value;
  });

  sheet.getRange(rowNumber, 1, 1, headers.length).setValues([row]);
}

function getObjectField_(object, header) {
  if (Object.prototype.hasOwnProperty.call(object, header)) {
    return object[header];
  }

  const lower = String(header).trim().toLowerCase();
  const aliases = {
    id: ['ID', 'id', 'service_id'],
    username: ['USERNAME', 'username', 'user'],
    password_hash: ['PASSWORD_HASH', 'password_hash', 'password', 'PASSWORD'],
    role: ['ROLE', 'role'],
    status: ['STATUS', 'status'],
    name: ['name', 'nama'],
    created_at: ['created_at', 'CREATED_AT']
  };

  const candidates = aliases[lower];
  if (candidates) {
    for (let i = 0; i < candidates.length; i++) {
      if (Object.prototype.hasOwnProperty.call(object, candidates[i])) {
        return object[candidates[i]];
      }
    }
  }

  const key = Object.keys(object).find(function(k) {
    return k.toLowerCase() === lower;
  });

  return key !== undefined ? object[key] : undefined;
}

function findHeaderIndex_(headers, aliases) {
  for (let i = 0; i < headers.length; i++) {
    const current = String(headers[i] || '').trim().toLowerCase();

    for (let j = 0; j < aliases.length; j++) {
      if (current === String(aliases[j]).trim().toLowerCase()) {
        return i;
      }
    }
  }

  return -1;
}

function getValueByAliases_(headers, row, aliases) {
  const index = findHeaderIndex_(headers, aliases);
  return index >= 0 ? row[index] : '';
}

function firstValue_(namedValues, possibleKeys) {
  for (let i = 0; i < possibleKeys.length; i++) {
    const key = possibleKeys[i];
    if (namedValues && namedValues[key] !== undefined) {
      const value = namedValues[key];
      return Array.isArray(value) ? value[0] : value;
    }
  }

  const wanted = possibleKeys.map(normalizeText_);
  const keys = Object.keys(namedValues || {});
  for (let k = 0; k < keys.length; k++) {
    if (wanted.indexOf(normalizeText_(keys[k])) >= 0) {
      const value = namedValues[keys[k]];
      return Array.isArray(value) ? value[0] : value;
    }
  }

  return '';
}

function pickExactAnswer_(namedValues, aliases) {
  const keys = Object.keys(namedValues || {});
  for (let i = 0; i < aliases.length; i++) {
    const wanted = normalizeText_(aliases[i]);
    const key = keys.find(function(candidate) {
      return normalizeText_(candidate) === wanted;
    });
    if (key === undefined) continue;
    const value = firstValue_(namedValues, [key]);
    const answer = String(value === null || value === undefined ? '' : value).trim();
    if (answer) return answer;
  }
  return '';
}

function pickServiceItemName_(namedValues) {
  return pickExactAnswer_(namedValues, [
    'Mesin yang diservis',
    'Nama barang',
    'Nama mesin',
    'Jenis barang',
    'Nama alat',
    'Barang yang diservis',
    'Barang'
  ]);
}

function pickAnswer_(namedValues, keywords) {
  const keys = Object.keys(namedValues || {});

  for (let i = 0; i < keywords.length; i++) {
    const wanted = normalizeText_(keywords[i]);
    for (let k = 0; k < keys.length; k++) {
      if (normalizeText_(keys[k]) === wanted) {
        return firstValue_(namedValues, [keys[k]]);
      }
    }
  }

  for (let i = 0; i < keywords.length; i++) {
    const wanted = normalizeText_(keywords[i]);

    for (let k = 0; k < keys.length; k++) {
      const actual = normalizeText_(keys[k]);

      if (actual.indexOf(wanted) >= 0) {
        return firstValue_(namedValues, [keys[k]]);
      }
    }
  }

  return '';
}

function pickServiceAddress_(namedValues) {
  const addressValues = {};
  Object.keys(namedValues || {}).forEach(function(key) {
    if (!/google|maps/i.test(key)) {
      addressValues[key] = namedValues[key];
    }
  });
  return pickAnswer_(addressValues, [
    'alamat lengkap', 'alamat', 'lokasi servis', 'lokasi'
  ]);
}

function normalizeText_(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function normalizePhone_(value) {
  let phone = String(value || '').replace(/\D/g, '');
  if (phone.indexOf('62') === 0) return phone;
  if (phone.indexOf('0') === 0) return '62' + phone.slice(1);
  if (phone.indexOf('8') === 0) return '62' + phone;
  return phone;
}

function parseMoney_(value) {
  const digits = String(value || '').replace(/[^0-9]/g, '');
  return Number(digits || 0);
}

function serializeValue_(value) {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? '' : value;
}

function toIsoOrText_(value) {
  if (value instanceof Date) return value.toISOString();
  const text = String(value || '').trim();
  if (!text) return '';

  // Google Form timestamps commonly arrive as dd/MM/yyyy HH:mm:ss text.
  // Parse that format explicitly so 01/10 is always 1 October in Indonesia.
  const localTimestamp = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+)(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (localTimestamp) {
    const timezone = Session.getScriptTimeZone() || 'Asia/Jakarta';
    const pattern = localTimestamp[6] ? 'd/M/yyyy H:mm:ss' : 'd/M/yyyy H:mm';
    try {
      return Utilities.parseDate(text.replace(',', ''), timezone, pattern).toISOString();
    } catch (error) {
      return text;
    }
  }

  // Unambiguous ISO values are safe to parse with Date.
  if (/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(text)) {
    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return text;
}

function hashPassword_(password) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password), Utilities.Charset.UTF_8);
  return digest.map(function(byte) {
    const value = byte < 0 ? byte + 256 : byte;
    return ('0' + value.toString(16)).slice(-2);
  }).join('');
}

function getVisibleServicesForUser_(username, role) {
  const records = getServices_().data || [];
  const normalizedRole = String(role || '').trim().toLowerCase();
  if (normalizedRole === 'admin') return records;
  if (normalizedRole !== 'teknisi' && normalizedRole !== 'technician') return [];

  const normalizedUsername = String(username || '').trim().toLowerCase();
  const technician = (getTechnicians_().data || []).find(function(item) {
    return String(item.USERNAME || '').trim().toLowerCase() === normalizedUsername;
  });
  const technicianName = String(technician && technician.NAMA || '').trim();

  return records.filter(function(item) {
    return isTechnicianAssigned_(item.technician, username, technicianName);
  });
}

function isTechnicianAssigned_(assignment, username, technicianName) {
  const normalizedAssignment = normalizeText_(assignment);
  if (!normalizedAssignment) return false;
  return normalizedAssignment === normalizeText_(username)
    || (String(technicianName || '').trim() && normalizedAssignment === normalizeText_(technicianName));
}