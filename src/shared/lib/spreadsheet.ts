type SpreadsheetRow = Record<string, unknown>;

function isZipArrayBuffer(buf: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buf);
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

function parseCsvText(text: string, maxRows?: number): SpreadsheetRow[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
      if (maxRows && rows.length >= maxRows + 1) break;
    } else {
      cell += ch;
    }
  }

  if (!maxRows || rows.length < maxRows + 1) {
    if (cell !== '' || row.length > 0) {
      row.push(cell);
      if (row.some((v) => v !== '')) rows.push(row);
    }
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  const limit = maxRows ? Math.min(rows.length, maxRows + 1) : rows.length;
  const result: SpreadsheetRow[] = [];

  for (let r = 1; r < limit; r++) {
    const obj: SpreadsheetRow = {};
    for (let c = 0; c < headers.length; c++) {
      const h = headers[c];
      if (!h) continue;
      obj[h] = rows[r][c] ?? '';
    }
    result.push(obj);
  }
  return result;
}

function unwrapCellValue(val: unknown): unknown {
  if (val == null) return '';
  if (val instanceof Date) return val;
  if (typeof val === 'object') {
    const v = val as Record<string, unknown>;
    if ('result' in v && v.result !== undefined) return unwrapCellValue(v.result);
    if ('richText' in v && Array.isArray(v.richText)) {
      return v.richText.map((part: { text?: string }) => part.text ?? '').join('');
    }
    if ('text' in v && typeof v.text === 'string') return v.text;
    if ('hyperlink' in v && typeof v.hyperlink === 'string') return v.hyperlink;
  }
  return val;
}

export async function readSpreadsheetFile(
  file: File,
  options?: { maxRows?: number },
): Promise<SpreadsheetRow[]> {
  const buf = await file.arrayBuffer();
  if (file.name.toLowerCase().endsWith('.csv') || !isZipArrayBuffer(buf)) {
    const text = new TextDecoder().decode(buf);
    return parseCsvText(text, options?.maxRows);
  }

  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buf);
  const worksheet = workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount === 0) return [];

  const headerRow = worksheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber] = String(unwrapCellValue(cell.value) ?? '').trim();
  });

  if (headers.filter(Boolean).length === 0) return [];

  const rows: SpreadsheetRow[] = [];
  const limit = options?.maxRows
    ? Math.min(worksheet.rowCount, options.maxRows + 1)
    : worksheet.rowCount;

  for (let rowIdx = 2; rowIdx <= limit; rowIdx++) {
    const row = worksheet.getRow(rowIdx);
    const obj: SpreadsheetRow = {};
    let hasValue = false;
    for (let colIdx = 1; colIdx < headers.length; colIdx++) {
      const header = headers[colIdx];
      if (!header) continue;
      const cellVal = unwrapCellValue(row.getCell(colIdx).value);
      if (cellVal !== '') hasValue = true;
      obj[header] = cellVal;
    }
    if (hasValue) rows.push(obj);
  }
  return rows;
}

export async function downloadXlsxTemplate(
  rows: SpreadsheetRow[],
  sheetName: string,
  filename: string,
): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName.slice(0, 31));
  const columns = rows[0] ? Object.keys(rows[0]) : [];

  if (columns.length > 0) {
    worksheet.columns = columns.map((col) => ({ header: col, key: col }));
    worksheet.addRows(rows);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
