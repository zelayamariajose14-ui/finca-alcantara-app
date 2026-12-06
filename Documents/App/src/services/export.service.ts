import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import * as XLSX from 'xlsx';
import { DEFAULT_FARM_NAME } from '../constants/farm';
import { WeeklyReportData } from '../types/models';
import { formatNumericDate } from '../utils/date';
import { formatCurrency, formatNumber2, getReportStateLabel } from '../utils/format';

function buildExportFilename(weekStartISO: string, weekEndISO: string, ext: 'xlsx' | 'pdf'): string {
  return `Finca_Alcantara_Reporte_${weekStartISO}_al_${weekEndISO}.${ext}`;
}

export async function exportWeeklyReportToExcel(
  report: WeeklyReportData,
  farmName = DEFAULT_FARM_NAME
): Promise<string> {
  const wb = XLSX.utils.book_new();
  const weekRangeLabel = `${formatNumericDate(report.weekStartISO)} al ${formatNumericDate(
    report.weekEndISO
  )}`;

  // =========================================================================
  // HOJA 1: RESUMEN SEMANAL
  // =========================================================================
  const sheet1Rows: (string | number)[][] = [
    [`${farmName.toUpperCase()} - REPORTE SEMANAL DE CAFÉ`],
    ['Semana (Lunes a Sábado)', weekRangeLabel],
    ['Total de trabajadores', report.summary.totalWorkers],
    ['Total de asistencias', report.summary.totalPresent],
    ['Total de ausencias', report.summary.totalAbsent],
    ['Total de libras recolectadas', report.summary.totalPounds],
    ['Precio por libra (L.)', report.summary.pricePerPound],
    ['Total de pagos (L.)', report.summary.totalPayment],
    [],
    [
      'Trabajador',
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Asistencias',
      'Ausencias',
      'Libras recolectadas',
      'Pago individual (L.)',
    ],
  ];

  for (const row of report.rows) {
    sheet1Rows.push([
      row.workerName,
      getReportStateLabel(row.days.lunes.state),
      getReportStateLabel(row.days.martes.state),
      getReportStateLabel(row.days.miercoles.state),
      getReportStateLabel(row.days.jueves.state),
      getReportStateLabel(row.days.viernes.state),
      getReportStateLabel(row.days.sabado.state),
      row.presentCount,
      row.absentCount,
      row.totalPounds,
      row.totalPayment,
    ]);
  }

  sheet1Rows.push([
    'TOTAL GENERAL',
    '',
    '',
    '',
    '',
    '',
    '',
    report.summary.totalPresent,
    report.summary.totalAbsent,
    report.summary.totalPounds,
    report.summary.totalPayment,
  ]);

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
  ws1['!cols'] = [
    { wch: 26 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 13 },
    { wch: 12 },
    { wch: 18 },
    { wch: 20 },
  ];

  // Aplicar formato numérico y moneda hondureña L.
  if (ws1['B6']) ws1['B6'].z = '#,##0.00';
  if (ws1['B7']) ws1['B7'].z = '"L. "#,##0.00';
  if (ws1['B8']) ws1['B8'].z = '"L. "#,##0.00';

  const summaryTableStartRow = 11; // 1-based row index
  for (let i = 0; i <= report.rows.length; i++) {
    const r = summaryTableStartRow + i;
    const poundsCell = ws1[`J${r}`];
    const payCell = ws1[`K${r}`];
    if (poundsCell) poundsCell.z = '#,##0.00';
    if (payCell) payCell.z = '"L. "#,##0.00';
  }

  XLSX.utils.book_append_sheet(wb, ws1, 'RESUMEN SEMANAL');

  // =========================================================================
  // HOJA 2: ASISTENCIA
  // =========================================================================
  const sheet2Rows: (string | number)[][] = [
    [`${farmName.toUpperCase()} - REGISTRO DE ASISTENCIA`],
    [`Semana: ${weekRangeLabel}`],
    [],
    ['Trabajador', 'Fecha', 'Estado', 'Observaciones'],
  ];

  if (report.attendanceDetails.length === 0) {
    sheet2Rows.push(['Sin registros de asistencia en esta semana', '', '', '']);
  } else {
    for (const att of report.attendanceDetails) {
      sheet2Rows.push([
        att.workerName,
        formatNumericDate(att.workDate),
        att.status,
        att.observations || '-',
      ]);
    }
  }

  sheet2Rows.push([]);
  sheet2Rows.push(['Total de asistencias', report.summary.totalPresent, 'Total de ausencias', report.summary.totalAbsent]);

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
  ws2['!cols'] = [{ wch: 28 }, { wch: 15 }, { wch: 16 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'ASISTENCIA');

  // =========================================================================
  // HOJA 3: PRODUCCIÓN Y PAGOS
  // =========================================================================
  const sheet3Rows: (string | number)[][] = [
    [`${farmName.toUpperCase()} - PRODUCCIÓN Y PAGOS`],
    [`Semana: ${weekRangeLabel}`],
    [],
    ['Trabajador', 'Fecha', 'Libras', 'Precio por libra', 'Pago individual'],
  ];

  if (report.productionDetails.length === 0) {
    sheet3Rows.push(['Sin registros de producción en esta semana', '', 0, report.pricePerPound, 0]);
  } else {
    for (const prod of report.productionDetails) {
      sheet3Rows.push([
        prod.workerName,
        formatNumericDate(prod.workDate),
        prod.pounds,
        prod.pricePerPound,
        prod.totalPayment,
      ]);
    }
  }

  sheet3Rows.push([
    'TOTAL GENERAL',
    '',
    report.summary.totalPounds,
    report.summary.pricePerPound,
    report.summary.totalPayment,
  ]);

  const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
  ws3['!cols'] = [{ wch: 28 }, { wch: 15 }, { wch: 14 }, { wch: 18 }, { wch: 20 }];

  const prodStartRow = 5;
  const prodRowCount = Math.max(report.productionDetails.length, 1);
  for (let i = 0; i <= prodRowCount; i++) {
    const r = prodStartRow + i;
    if (ws3[`C${r}`]) ws3[`C${r}`].z = '#,##0.00';
    if (ws3[`D${r}`]) ws3[`D${r}`].z = '"L. "#,##0.00';
    if (ws3[`E${r}`]) ws3[`E${r}`].z = '"L. "#,##0.00';
  }

  XLSX.utils.book_append_sheet(wb, ws3, 'PRODUCCIÓN Y PAGOS');

  const filename = buildExportFilename(report.weekStartISO, report.weekEndISO, 'xlsx');

  if (Platform.OS === 'web') {
    XLSX.writeFile(wb, filename);
    return filename;
  }

  const rawOutput = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer | number[];
  const bytes = rawOutput instanceof Uint8Array ? rawOutput : new Uint8Array(rawOutput);

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true, intermediates: true });
  file.write(bytes);

  const canShare = await isAvailableAsync();
  if (canShare) {
    await shareAsync(file.uri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: `Compartir reporte Excel (${weekRangeLabel})`,
      UTI: 'org.openxmlformats.spreadsheetml.sheet',
    });
  }

  return file.uri;
}

export async function exportWeeklyReportToPdf(
  report: WeeklyReportData,
  farmName = DEFAULT_FARM_NAME
): Promise<string> {
  const weekRangeLabel = `${formatNumericDate(report.weekStartISO)} al ${formatNumericDate(
    report.weekEndISO
  )}`;

  const workerRowsHtml =
    report.rows.length === 0
      ? `<tr><td colspan="10" style="text-align:center;color:#666;">No hay trabajadores registrados para esta semana.</td></tr>`
      : report.rows
          .map(
            (r) => `
          <tr>
            <td><strong>${escapeHtml(r.workerName)}</strong></td>
            <td>${escapeHtml(getReportStateLabel(r.days.lunes.state))}</td>
            <td>${escapeHtml(getReportStateLabel(r.days.martes.state))}</td>
            <td>${escapeHtml(getReportStateLabel(r.days.miercoles.state))}</td>
            <td>${escapeHtml(getReportStateLabel(r.days.jueves.state))}</td>
            <td>${escapeHtml(getReportStateLabel(r.days.viernes.state))}</td>
            <td>${escapeHtml(getReportStateLabel(r.days.sabado.state))}</td>
            <td style="text-align:right;">${formatNumber2(r.totalPounds)} lb</td>
            <td style="text-align:right;"><strong>${formatCurrency(r.totalPayment)}</strong></td>
          </tr>`
          )
          .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Helvetica, Arial, sans-serif; color: #18241C; padding: 24px; background: #FFFFFF; }
        .header { background: #174D32; color: #FFFFFF; padding: 18px 20px; border-radius: 10px; margin-bottom: 18px; }
        .header h1 { margin: 0 0 4px 0; font-size: 20px; }
        .header p { margin: 0; font-size: 13px; color: #E5F1E5; }
        .kpis { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 18px; }
        .kpi { flex: 1; min-width: 120px; background: #F8F5EC; border: 1px solid #D7E2D9; border-radius: 8px; padding: 10px 12px; }
        .kpi-label { font-size: 11px; color: #4E6155; text-transform: uppercase; }
        .kpi-value { font-size: 16px; font-weight: bold; color: #174D32; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 10px; }
        th { background: #247A45; color: #FFFFFF; text-align: left; padding: 8px 6px; border: 1px solid #174D32; }
        td { padding: 7px 6px; border: 1px solid #D7E2D9; }
        tr:nth-child(even) td { background: #F8F5EC; }
        .total-row td { background: #E5F1E5 !important; font-weight: bold; color: #174D32; }
        .footer { margin-top: 18px; font-size: 11px; color: #78887D; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${escapeHtml(farmName)} – Reporte Semanal de Café</h1>
        <p>Semana laboral (Lunes a Sábado): ${escapeHtml(weekRangeLabel)}</p>
      </div>

      <div class="kpis">
        <div class="kpi">
          <div class="kpi-label">Trabajadores</div>
          <div class="kpi-value">${report.summary.totalWorkers}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Asistencias / Ausencias</div>
          <div class="kpi-value">${report.summary.totalPresent} / ${report.summary.totalAbsent}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Libras Totales</div>
          <div class="kpi-value">${formatNumber2(report.summary.totalPounds)} lb</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Precio por Libra</div>
          <div class="kpi-value">${formatCurrency(report.summary.pricePerPound)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Total General a Pagar</div>
          <div class="kpi-value">${formatCurrency(report.summary.totalPayment)}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Trabajador</th>
            <th>Lun</th>
            <th>Mar</th>
            <th>Mié</th>
            <th>Jue</th>
            <th>Vie</th>
            <th>Sáb</th>
            <th style="text-align:right;">Libras</th>
            <th style="text-align:right;">Pago</th>
          </tr>
        </thead>
        <tbody>
          ${workerRowsHtml}
          <tr class="total-row">
            <td colspan="7">TOTAL GENERAL</td>
            <td style="text-align:right;">${formatNumber2(report.summary.totalPounds)} lb</td>
            <td style="text-align:right;">${formatCurrency(report.summary.totalPayment)}</td>
          </tr>
        </tbody>
      </table>

      <div class="footer">
        Generado por ${escapeHtml(farmName)} – Gestión de Café
      </div>
    </body>
    </html>
  `;

  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return 'web-print';
  }

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await isAvailableAsync();
  if (canShare) {
    await shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `Compartir reporte PDF (${weekRangeLabel})`,
    });
  }

  return uri;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
