import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { Club, Event, Registration } from '../models';
import { buildCsv } from '../utils/csv';
import { NotFoundError } from '../utils/errors';

export interface ExportOptions {
  format: 'csv' | 'xlsx' | 'pdf';
  status?: string; // 'all' | 'confirmed' | 'waitlisted' | 'attended' | 'cancelled'
  columns?: string[]; // built-in keys + 'form:<fieldId>'
}

interface BuiltColumn {
  key: string;
  header: string;
}

function formatCellValue(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (Array.isArray(val)) return val.join(', ');
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return String(val);
}

const STANDARD_COLS: Record<string, string> = {
  registrationCode: 'Reg Code',
  status: 'Status',
  name: 'Student Name',
  email: 'Email',
  rollNumber: 'Roll Number',
  department: 'Department',
  phone: 'Phone',
  teamName: 'Team',
  seatCount: 'Seats',
  registeredAt: 'Registered At',
};

export async function generateEventExport(
  eventId: string,
  options: ExportOptions
): Promise<{ filename: string; contentType: string; buffer: Buffer }> {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found.');
  const club = event.clubId ? await Club.findById(event.clubId).select('name officialEmail') : null;

  const filter: Record<string, unknown> = { eventId: event._id };
  if (options.status && options.status !== 'all') {
    filter.status = options.status;
  }

  const regs = await Registration.find(filter)
    .sort({ createdAt: 1 })
    .populate('participantId', 'name email rollNumber department phone')
    .populate('teamId', 'name');

  // Build selected column list
  const cols: BuiltColumn[] = [];
  const requested = options.columns?.length
    ? options.columns
    : [
        'registrationCode',
        'name',
        'rollNumber',
        'email',
        'department',
        'phone',
        'status',
        ...event.registrationFormFields.map((f) => `form:${f.id}`),
        'registeredAt',
      ];

  for (const key of requested) {
    if (STANDARD_COLS[key]) {
      cols.push({ key, header: STANDARD_COLS[key] });
    } else if (key.startsWith('form:')) {
      const fieldId = key.slice(5);
      const field = event.registrationFormFields.find((f) => f.id === fieldId);
      cols.push({ key, header: field?.label || fieldId });
    }
  }

  const rows: string[][] = regs.map((r) => {
    const p = r.participantId as unknown as {
      name?: string;
      email?: string;
      rollNumber?: string;
      department?: string;
      phone?: string;
    };
    const t = r.teamId as unknown as { name?: string } | null;
    const respMap = new Map((r.formResponses || []).map((fr) => [fr.fieldId, fr.value]));

    return cols.map((col) => {
      switch (col.key) {
        case 'registrationCode': return r.registrationCode;
        case 'status': return r.status.toUpperCase();
        case 'name': return p?.name || '';
        case 'email': return p?.email || '';
        case 'rollNumber': return p?.rollNumber || '';
        case 'department': return p?.department || '';
        case 'phone': return p?.phone || '';
        case 'teamName': return t?.name || '';
        case 'seatCount': return String(r.seatCount);
        case 'registeredAt': return new Date(r.createdAt).toLocaleString('en-IN');
        default:
          if (col.key.startsWith('form:')) {
            return formatCellValue(respMap.get(col.key.slice(5)));
          }
          return '';
      }
    });
  });

  const safeSlug = event.slug || 'event';

  if (options.format === 'csv') {
    const csv = buildCsv(
      cols.map((c) => c.header),
      rows
    );
    return {
      filename: `${safeSlug}-registrations.csv`,
      contentType: 'text/csv; charset=utf-8',
      buffer: Buffer.from(csv, 'utf8'),
    };
  }

  if (options.format === 'xlsx') {
    const wb = new ExcelJS.Workbook();
    wb.creator = club?.name || 'EventPilot';
    wb.created = new Date();

    const ws = wb.addWorksheet('Registrations', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    ws.columns = cols.map((c) => ({
      header: c.header,
      key: c.key,
      width: Math.min(42, Math.max(14, c.header.length + 6)),
    }));

    // Styled header row (Deep Forest Pine)
    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF163A2F' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 24;

    rows.forEach((rowVals, idx) => {
      const r = ws.addRow(rowVals);
      if (idx % 2 === 1) {
        r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F5F0' } };
      }
    });

    // Summary tab
    const summarySheet = wb.addWorksheet('Summary');
    summarySheet.columns = [{ header: 'Metric', width: 28 }, { header: 'Value', width: 36 }];
    summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    summarySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBF5333' } };
    summarySheet.addRow(['Event', event.title]);
    summarySheet.addRow(['Club', club?.name || 'Campus Event']);
    summarySheet.addRow(['Venue', event.venue]);
    summarySheet.addRow(['Event Date', new Date(event.eventDate).toLocaleDateString('en-IN')]);
    summarySheet.addRow(['Filter Status', options.status || 'all']);
    summarySheet.addRow(['Exported Rows', rows.length]);
    summarySheet.addRow(['Confirmed / Max Capacity', `${event.confirmedSeats} / ${event.maxCapacity}`]);
    summarySheet.addRow(['Generated At', new Date().toLocaleString('en-IN')]);

    const arrBuf = await wb.xlsx.writeBuffer();
    return {
      filename: `${safeSlug}-registrations.xlsx`,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(arrBuf),
    };
  }

  // PDF report via pdfkit
  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 36,
      size: 'A4',
      layout: cols.length > 5 ? 'landscape' : 'portrait',
    });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band
    doc.rect(0, 0, doc.page.width, 72).fill('#163A2F');
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text(event.title, 36, 20, { width: doc.page.width - 72 });
    doc
      .fillColor('#E8EFEA')
      .fontSize(10)
      .font('Helvetica')
      .text(
        `${club?.name || 'EventPilot'}  •  ${new Date(event.eventDate).toLocaleDateString('en-IN')}  •  ${event.venue}  •  ${rows.length} record(s)`,
        36,
        46
      );

    doc.moveDown(2.8);
    doc.fillColor('#1F2421');

    const usableWidth = doc.page.width - 72;
    const colWidth = usableWidth / Math.max(cols.length, 1);

    const drawHeader = (y: number) => {
      doc.rect(36, y, usableWidth, 22).fill('#E8EFEA');
      doc.fillColor('#163A2F').fontSize(8).font('Helvetica-Bold');
      cols.forEach((c, i) => {
        doc.text(c.header.slice(0, 22), 40 + i * colWidth, y + 7, { width: colWidth - 6, ellipsis: true, lineBreak: false });
      });
      return y + 24;
    };

    let y = drawHeader(94);

    doc.font('Helvetica').fontSize(7.5).fillColor('#262928');
    rows.forEach((rowVals, idx) => {
      if (y > doc.page.height - 52) {
        doc.addPage();
        y = drawHeader(36);
        doc.font('Helvetica').fontSize(7.5).fillColor('#262928');
      }
      if (idx % 2 === 1) {
        doc.rect(36, y - 2, usableWidth, 17).fill('#FAF9F6');
        doc.fillColor('#262928');
      }
      rowVals.forEach((val, i) => {
        doc.text(val.slice(0, 40), 40 + i * colWidth, y + 2, { width: colWidth - 6, ellipsis: true, lineBreak: false });
      });
      y += 17;
    });

    doc.fillColor('#686B64').fontSize(7).text(`Generated by EventPilot on ${new Date().toLocaleString('en-IN')}`, 36, doc.page.height - 26);
    doc.end();
  });

  return {
    filename: `${safeSlug}-registrations.pdf`,
    contentType: 'application/pdf',
    buffer: pdfBuffer,
  };
}
