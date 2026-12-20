/**
 * High-quality, layout-safe clinical PDF generator for MedAI+.
 * Uses dynamic vertical cursor positioning + automatic pagination so long
 * symptom lists, descriptions, or prescriptions never overlap.
 *
 * Lazy-loaded via dynamic import() to keep the initial JS bundle small.
 */

const PAGE = {
    width: 210,
    height: 297,
    marginX: 16,
    topMargin: 20,
    bottomMargin: 22
};
PAGE.contentWidth = PAGE.width - PAGE.marginX * 2;

const COLORS = {
    navy: [15, 23, 42],        // #0F172A
    navySoft: [30, 41, 59],    // #1E293B
    accent: [2, 132, 199],     // #0284C7 (medical blue/teal)
    accentLight: [224, 242, 254], // #E0F2FE
    surface: [248, 250, 252],  // #F8FAFC
    surfaceAlt: [241, 245, 249], // #F1F5F9
    border: [203, 213, 225],   // #CBD5E1
    text: [30, 41, 59],        // #1E293B
    muted: [100, 116, 139],    // #64748B
    emerald: [5, 150, 105],    // #059669
    emeraldBg: [236, 253, 245], // #ECFDF5
    amber: [217, 119, 6],      // #D97706
    amberBg: [255, 251, 235],  // #FFFBEB
    danger: [220, 38, 38],     // #DC2626
    dangerBg: [254, 242, 242], // #FEF2F2
    white: [255, 255, 255]
};

/**
 * Standard Helvetica in jsPDF lacks Unicode glyphs like ₹ or smart dashes.
 * Normalize text cleanly so PDFs never display garbled symbols.
 */
const pdfSafe = (value) => {
    return String(value ?? '')
        .replace(/₹/g, 'Rs. ')
        .replace(/[•·]/g, '-')
        .replace(/[—–]/g, '-')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/°/g, ' deg ')
        .replace(/\s+/g, ' ')
        .trim();
};

const formatSymptomLabel = (key) => {
    if (key === 'fluid_overload.1') return 'fluid overload (recurrent)';
    return pdfSafe(String(key || '').replace(/_/g, ' '));
};

const capitalizeSentence = (str) => {
    const clean = pdfSafe(str);
    return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '';
};

const loadPdfLibs = async () => {
    const [jspdfMod, autoTableMod] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
    ]);
    const jsPDF = jspdfMod.jsPDF || jspdfMod.default?.jsPDF || jspdfMod.default;
    const autoTable = autoTableMod.autoTable || (typeof autoTableMod.default === 'function' ? autoTableMod.default : autoTableMod.default?.default);
    return { jsPDF, autoTable };
};

/**
 * Draws the minimalist MedAI+ vector medical cross + pulse mark.
 */
const drawBrandMark = (doc, x, y, size = 10) => {
    doc.setFillColor(...COLORS.accent);
    doc.roundedRect(x, y, size, size, 2.2, 2.2, 'F');

    const pad = size * 0.24;
    const midY = y + size / 2;
    doc.setDrawColor(...COLORS.white);
    doc.setLineWidth(0.7);
    doc.line(x + pad * 0.8, midY, x + size * 0.36, midY);
    doc.line(x + size * 0.36, midY, x + size * 0.45, y + pad * 0.95);
    doc.line(x + size * 0.45, y + pad * 0.95, x + size * 0.56, y + size - pad * 0.95);
    doc.line(x + size * 0.56, y + size - pad * 0.95, x + size * 0.65, midY);
    doc.line(x + size * 0.65, midY, x + size - pad * 0.8, midY);
};

const drawHeader = (doc, { title, subtitle, badgeText, reportId, generatedAt }) => {
    // Top dark navy masthead
    doc.setFillColor(...COLORS.navy);
    doc.rect(0, 0, PAGE.width, 34, 'F');

    // Bottom thin accent bar
    doc.setFillColor(...COLORS.accent);
    doc.rect(0, 34, PAGE.width, 1.5, 'F');

    drawBrandMark(doc, PAGE.marginX, 9, 12);

    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text('MedAI+', PAGE.marginX + 16, 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(186, 204, 224);
    doc.text(pdfSafe(subtitle), PAGE.marginX + 16, 20.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.white);
    doc.text(pdfSafe(title), PAGE.marginX + 16, 28);

    // Right-side badge & metadata
    if (badgeText) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        const bw = Math.max(28, doc.getTextWidth(pdfSafe(badgeText)) + 8);
        doc.setFillColor(...COLORS.navySoft);
        doc.setDrawColor(...COLORS.accent);
        doc.setLineWidth(0.35);
        doc.roundedRect(PAGE.width - PAGE.marginX - bw, 8.5, bw, 6.5, 1.5, 1.5, 'FD');
        doc.setTextColor(125, 211, 252);
        doc.text(pdfSafe(badgeText), PAGE.width - PAGE.marginX - bw / 2, 12.8, { align: 'center' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(203, 213, 225);
    doc.text(`Ref: ${pdfSafe(reportId)}`, PAGE.width - PAGE.marginX, 22, { align: 'right' });
    doc.text(`Issued: ${pdfSafe(generatedAt)}`, PAGE.width - PAGE.marginX, 27, { align: 'right' });

    return 43; // starting y cursor
};

const addFootersToAllPages = (doc, disclaimerText) => {
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i += 1) {
        doc.setPage(i);
        const lineY = PAGE.height - 15;
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.line(PAGE.marginX, lineY, PAGE.width - PAGE.marginX, lineY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.muted);
        const wrapped = doc.splitTextToSize(pdfSafe(disclaimerText), PAGE.contentWidth - 28);
        doc.text(wrapped.slice(0, 2), PAGE.marginX, lineY + 4.5);

        doc.setFont('helvetica', 'bold');
        doc.text(`Page ${i} of ${totalPages}`, PAGE.width - PAGE.marginX, lineY + 4.5, { align: 'right' });
    }
};

const createCursor = (doc, initialY) => {
    let y = initialY;
    const ensureSpace = (neededHeight) => {
        if (y + neededHeight > PAGE.height - PAGE.bottomMargin) {
            doc.addPage();
            // Subtle continuation bar on subsequent pages
            doc.setFillColor(...COLORS.navy);
            doc.rect(0, 0, PAGE.width, 8, 'F');
            doc.setFillColor(...COLORS.accent);
            doc.rect(0, 8, PAGE.width, 0.8, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(...COLORS.white);
            doc.text('MedAI+  |  Clinical Report (Continued)', PAGE.marginX, 5.5);
            y = 16;
        }
    };
    return {
        get y() { return y; },
        set y(val) { y = val; },
        move(delta) { y += delta; },
        ensureSpace
    };
};

const drawSectionTitle = (doc, cursor, indexLabel, title) => {
    cursor.ensureSpace(13);
    doc.setFillColor(...COLORS.accent);
    doc.roundedRect(PAGE.marginX, cursor.y, 1.4, 5.4, 0.5, 0.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    const label = indexLabel ? `${indexLabel}. ${pdfSafe(title).toUpperCase()}` : pdfSafe(title).toUpperCase();
    doc.text(label, PAGE.marginX + 4, cursor.y + 4.3);

    doc.setDrawColor(...COLORS.surfaceAlt);
    doc.setLineWidth(0.5);
    doc.line(PAGE.marginX, cursor.y + 7.2, PAGE.width - PAGE.marginX, cursor.y + 7.2);
    cursor.move(10.5);
};

const drawMetadataStrip = (doc, cursor, items) => {
    const valid = items.filter((i) => i && i.label);
    if (!valid.length) return;
    const colW = PAGE.contentWidth / valid.length;
    const boxH = 14;
    cursor.ensureSpace(boxH + 4);

    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(PAGE.marginX, cursor.y, PAGE.contentWidth, boxH, 2, 2, 'FD');

    valid.forEach((item, idx) => {
        const cx = PAGE.marginX + idx * colW;
        if (idx > 0) {
            doc.setDrawColor(...COLORS.border);
            doc.line(cx, cursor.y + 3, cx, cursor.y + boxH - 3);
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(...COLORS.muted);
        doc.text(pdfSafe(item.label).toUpperCase(), cx + 4, cursor.y + 5.2);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.navy);
        const val = doc.splitTextToSize(pdfSafe(item.value || 'N/A'), colW - 8)[0] || 'N/A';
        doc.text(val, cx + 4, cursor.y + 10.6);
    });

    cursor.move(boxH + 6);
};

const drawCalloutBox = (doc, cursor, { title, body, bg, border, titleColor, bodyColor }) => {
    if (!body) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const wrapped = doc.splitTextToSize(pdfSafe(body), PAGE.contentWidth - 12);
    const h = 11 + wrapped.length * 4.2 + 3;
    cursor.ensureSpace(h + 4);

    doc.setFillColor(...bg);
    doc.setDrawColor(...border);
    doc.setLineWidth(0.4);
    doc.roundedRect(PAGE.marginX, cursor.y, PAGE.contentWidth, h, 2, 2, 'FD');

    // Rounded left accent bar inset cleanly inside rounded corners
    doc.setFillColor(...border);
    doc.roundedRect(PAGE.marginX + 1.2, cursor.y + 1.6, 1.4, h - 3.2, 0.7, 0.7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...titleColor);
    doc.text(pdfSafe(title).toUpperCase(), PAGE.marginX + 6, cursor.y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(...(bodyColor || COLORS.text));
    doc.text(wrapped, PAGE.marginX + 6, cursor.y + 11.8);

    cursor.move(h + 6);
};

const drawPillGrid = (doc, cursor, labels, { bg = COLORS.accentLight, border = [186, 230, 253], textColor = [3, 105, 161] } = {}) => {
    if (!labels.length) return;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);

    const padX = 4;
    const pillH = 6.8;
    const gapX = 2.6;
    const gapY = 2.6;

    let rx = PAGE.marginX;
    cursor.ensureSpace(pillH + 4);

    const toLabel = (str) => pdfSafe(str).replace(/\b\w/g, (c) => c.toUpperCase());
    for (const raw of labels) {
        const text = toLabel(raw);
        const w = Math.min(PAGE.contentWidth, doc.getTextWidth(text) + padX * 2);
        if (rx + w > PAGE.width - PAGE.marginX) {
            rx = PAGE.marginX;
            cursor.move(pillH + gapY);
            cursor.ensureSpace(pillH + 2);
        }
        doc.setFillColor(...bg);
        doc.setDrawColor(...border);
        doc.setLineWidth(0.25);
        doc.roundedRect(rx, cursor.y, w, pillH, 1.6, 1.6, 'FD');
        doc.setTextColor(...textColor);
        doc.text(text, rx + padX, cursor.y + 4.7);
        rx += w + gapX;
    }

    cursor.move(pillH + 7);
};

const drawConfidenceBar = (doc, x, y, width, height, percent, fillColor = COLORS.accent) => {
    const pct = Math.max(0, Math.min(100, Number(percent) || 0));
    doc.setFillColor(...COLORS.surfaceAlt);
    doc.roundedRect(x, y, width, height, height / 2, height / 2, 'F');
    if (pct > 0) {
        const fw = Math.max(height, (width * pct) / 100);
        doc.setFillColor(...fillColor);
        doc.roundedRect(x, y, fw, height, height / 2, height / 2, 'F');
    }
};

/**
 * Generates a structured, multi-section Symptom Assessment Report PDF.
 */
export async function generateAssessmentReportPDF({ result, symptoms = [], user = null, createdAt = null }) {
    if (!result?.prediction) return;
    const { jsPDF, autoTable } = await loadPdfLibs();
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    const timestamp = createdAt ? new Date(createdAt) : new Date();
    const reportId = result.logId
        ? `SA-${String(result.logId).slice(-6).toUpperCase()}`
        : `SA-${Date.now().toString().slice(-6)}`;

    const startY = drawHeader(doc, {
        title: 'AI Symptom Assessment Report',
        subtitle: 'Personal Health Triage & Differential Screening Summary',
        badgeText: result.emergencyFlag ? 'URGENT REVIEW' : 'SCREENING AID',
        reportId,
        generatedAt: timestamp.toLocaleString()
    });

    const cursor = createCursor(doc, startY);

    const cleanSymptoms = (symptoms.length ? symptoms : result.matchedSymptoms || []).map(formatSymptomLabel).filter(Boolean);
    const matchedCount = result.matchedSymptoms?.length || cleanSymptoms.length;
    const topPredictions = Array.isArray(result.topPredictions) && result.topPredictions.length
        ? result.topPredictions
        : [{ disease: result.prediction, confidence: result.confidence || 0 }];

    // Metadata strip
    drawMetadataStrip(doc, cursor, [
        { label: 'Patient', value: user?.name || 'Registered Patient' },
        { label: 'Primary Match', value: capitalizeSentence(result.prediction) },
        { label: 'Matched Symptoms', value: `${matchedCount} symptom${matchedCount === 1 ? '' : 's'}` },
        { label: 'Assessment Date', value: timestamp.toLocaleDateString() }
    ]);

    // Emergency warning banner when flagged
    if (result.emergencyFlag && result.emergencyMessage) {
        drawCalloutBox(doc, cursor, {
            title: 'Emergency Warning Sign Detected',
            body: result.emergencyMessage,
            bg: COLORS.dangerBg,
            border: COLORS.danger,
            titleColor: COLORS.danger,
            bodyColor: [127, 29, 29]
        });
    }

    // Hero Primary Finding Card
    const confidence = Number(result.confidence || 0);
    const heroH = 29;
    cursor.ensureSpace(heroH + 6);

    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.accent);
    doc.setLineWidth(0.5);
    doc.roundedRect(PAGE.marginX, cursor.y, PAGE.contentWidth, heroH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.accent);
    doc.text('TOP SCREENING CONDITION (RELATIVE MODEL SCORE)', PAGE.marginX + 6, cursor.y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...COLORS.navy);
    const titleFit = doc.splitTextToSize(capitalizeSentence(result.prediction), PAGE.contentWidth - 52)[0];
    doc.text(titleFit, PAGE.marginX + 6, cursor.y + 15);

    // Score pill on right
    const scorePillW = 34;
    doc.setFillColor(...COLORS.accentLight);
    doc.setDrawColor(...COLORS.accent);
    doc.setLineWidth(0.3);
    doc.roundedRect(PAGE.width - PAGE.marginX - scorePillW - 5, cursor.y + 6, scorePillW, 11, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.accent);
    doc.text(`${confidence.toFixed(1)}%`, PAGE.width - PAGE.marginX - scorePillW / 2 - 5, cursor.y + 13, { align: 'center' });

    // Horizontal progress bar
    drawConfidenceBar(doc, PAGE.marginX + 6, cursor.y + 20, PAGE.contentWidth - 12, 3, confidence, COLORS.accent);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.muted);
    doc.text(
        `Score reflects relative similarity across 41 screened conditions based on ${matchedCount} matched symptom(s). Not a clinical diagnosis.`,
        PAGE.marginX + 6,
        cursor.y + 26.2
    );

    cursor.move(heroH + 7);

    // Section 1: Reported Symptoms
    drawSectionTitle(doc, cursor, '1', 'Reported Symptoms');
    drawPillGrid(doc, cursor, cleanSymptoms.length ? cleanSymptoms : ['No symptoms recorded']);

    if (result.unmatchedSymptoms?.length) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.amber);
        doc.text(
            pdfSafe(`Note: Unrecognized inputs skipped by model: ${result.unmatchedSymptoms.join(', ')}`),
            PAGE.marginX,
            cursor.y - 2
        );
        cursor.move(4);
    }

    // Section 2: Top Differential Matches
    drawSectionTitle(doc, cursor, '2', 'Top Differential Matches');
    topPredictions.slice(0, 3).forEach((pred, idx) => {
        const descText = pred.description ? pdfSafe(pred.description) : '';
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.6);
        const descLines = descText ? doc.splitTextToSize(descText, PAGE.contentWidth - 20).slice(0, 2) : [];
        const cardH = 14 + (descLines.length ? descLines.length * 3.6 + 1 : 0);
        cursor.ensureSpace(cardH + 3);

        doc.setFillColor(...(idx === 0 ? COLORS.accentLight : COLORS.surface));
        doc.setDrawColor(...(idx === 0 ? [125, 211, 252] : COLORS.border));
        doc.setLineWidth(0.3);
        doc.roundedRect(PAGE.marginX, cursor.y, PAGE.contentWidth, cardH, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.navy);
        doc.text(`#${idx + 1}  ${capitalizeSentence(pred.disease)}`, PAGE.marginX + 5, cursor.y + 6);

        const pVal = Number(pred.confidence || 0);
        doc.setFontSize(8.5);
        doc.setTextColor(...(idx === 0 ? COLORS.accent : COLORS.muted));
        doc.text(`${pVal.toFixed(1)}%`, PAGE.width - PAGE.marginX - 5, cursor.y + 6, { align: 'right' });

        drawConfidenceBar(
            doc,
            PAGE.marginX + 5,
            cursor.y + 8.5,
            PAGE.contentWidth - 10,
            2.4,
            pVal,
            idx === 0 ? COLORS.accent : COLORS.muted
        );

        if (descLines.length) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.4);
            doc.setTextColor(...COLORS.text);
            doc.text(descLines, PAGE.marginX + 5, cursor.y + 14.5);
        }

        cursor.move(cardH + 3);
    });
    cursor.move(3);

    // Section 3: Clinical Overview
    if (result.description) {
        drawSectionTitle(doc, cursor, '3', 'Condition Overview');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const lines = doc.splitTextToSize(pdfSafe(result.description), PAGE.contentWidth - 10);
        const boxH = lines.length * 4.6 + 8;
        cursor.ensureSpace(boxH + 4);

        doc.setFillColor(...COLORS.surface);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(PAGE.marginX, cursor.y, PAGE.contentWidth, boxH, 2, 2, 'FD');
        doc.setTextColor(...COLORS.text);
        doc.text(lines, PAGE.marginX + 5, cursor.y + 6.5);
        cursor.move(boxH + 7);
    }

    // Section 4: Structured Care Guidance Table
    const guidanceRows = [];
    const pushGuidanceRow = (category, items, note) => {
        if (Array.isArray(items) && items.length > 0) {
            const formatted = items.map((item) => `- ${capitalizeSentence(item)}`).join('\n');
            guidanceRows.push([category, note ? `${formatted}\n(${note})` : formatted]);
        }
    };

    pushGuidanceRow('Precautions', result.precautions);
    pushGuidanceRow('Commonly Referenced Medications', result.medications, 'Verify dosage & suitability with a licensed doctor before use');
    pushGuidanceRow('Dietary Guidance', result.diets);
    pushGuidanceRow('Activity & Recovery', result.workouts);

    if (guidanceRows.length > 0) {
        drawSectionTitle(doc, cursor, '4', 'Recommended Care Guidance');
        autoTable(doc, {
            startY: cursor.y,
            margin: { left: PAGE.marginX, right: PAGE.marginX, bottom: PAGE.bottomMargin },
            head: [['Category', 'Guidance Details']],
            body: guidanceRows,
            theme: 'grid',
            styles: {
                font: 'helvetica',
                fontSize: 8.5,
                textColor: COLORS.text,
                cellPadding: 4,
                lineColor: COLORS.border,
                lineWidth: 0.25,
                valign: 'top'
            },
            headStyles: {
                fillColor: COLORS.navy,
                textColor: COLORS.white,
                fontStyle: 'bold',
                fontSize: 8.5
            },
            columnStyles: {
                0: { cellWidth: 48, fontStyle: 'bold', fillColor: COLORS.surface, textColor: COLORS.navy },
                1: { cellWidth: PAGE.contentWidth - 48 }
            },
            alternateRowStyles: {
                fillColor: [252, 253, 255]
            }
        });
        cursor.y = (doc.lastAutoTable?.finalY || cursor.y) + 7;
    }

    // Next Steps Callout
    drawCalloutBox(doc, cursor, {
        title: 'Recommended Next Steps',
        body: 'Share this report with a qualified physician along with symptom duration, fever/vital readings, current medications, and allergies. Seek immediate emergency care (108 / 112 / 911) if symptoms worsen suddenly or include chest pain, severe breathlessness, confusion, or persistent bleeding.',
        bg: COLORS.emeraldBg,
        border: COLORS.emerald,
        titleColor: COLORS.emerald,
        bodyColor: COLORS.text
    });

    addFootersToAllPages(
        doc,
        'Disclaimer: MedAI+ screening output is informational only and does not replace professional medical advice, diagnosis, or treatment.'
    );

    const safeSlug = String(result.prediction).replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 28);
    doc.save(`MedAI_Assessment_${safeSlug || 'Report'}_${reportId}.pdf`);
}

/**
 * Generates a structured, print-ready Digital Prescription PDF.
 */
export async function generatePrescriptionPDF({ appointment, patientUser = null }) {
    if (!appointment?.prescription) return;
    const { jsPDF, autoTable } = await loadPdfLibs();
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    const rx = appointment.prescription;
    const issuedDate = new Date(rx.issuedAt || appointment.updatedAt || Date.now());
    const consultDate = appointment.date ? new Date(appointment.date) : issuedDate;
    const rxId = `RX-${String(appointment._id || Date.now()).slice(-6).toUpperCase()}`;

    const rawDocName = String(appointment.doctorId?.userId?.name || 'Specialist').trim();
    const doctorName = /^dr\.?\s+/i.test(rawDocName) ? rawDocName : `Dr. ${rawDocName}`;
    const isVerifiedDoctor = Boolean(appointment.doctorId?.isApproved);

    const startY = drawHeader(doc, {
        title: 'Digital Consultation Prescription',
        subtitle: `${pdfSafe(appointment.doctorId?.specialty || 'General Consultation')}  |  MedAI+ Telehealth`,
        badgeText: isVerifiedDoctor ? 'VERIFIED DOCTOR' : 'DIGITAL RX',
        reportId: rxId,
        generatedAt: issuedDate.toLocaleString()
    });

    const cursor = createCursor(doc, startY);

    // 2-Column Patient & Physician Card
    const cardH = 26;
    const halfW = (PAGE.contentWidth - 4) / 2;
    cursor.ensureSpace(cardH + 6);

    // Patient Card
    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(PAGE.marginX, cursor.y, halfW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.accent);
    doc.text('PATIENT DETAILS', PAGE.marginX + 5, cursor.y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.navy);
    doc.text(pdfSafe(patientUser?.name || appointment.patientId?.name || 'Patient'), PAGE.marginX + 5, cursor.y + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    const patientEmail = patientUser?.email || appointment.patientId?.email || '';
    if (patientEmail) doc.text(pdfSafe(patientEmail), PAGE.marginX + 5, cursor.y + 16.5);
    doc.text(
        `Visit: ${consultDate.toLocaleDateString()}  |  ${pdfSafe(appointment.slot || '')} (${capitalizeSentence(appointment.consultationType || 'video')})`,
        PAGE.marginX + 5,
        cursor.y + 21.8
    );

    // Doctor Card
    const docX = PAGE.marginX + halfW + 4;
    doc.setFillColor(...COLORS.surface);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(docX, cursor.y, halfW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...COLORS.accent);
    doc.text('PRESCRIBING PHYSICIAN', docX + 5, cursor.y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.navy);
    doc.text(pdfSafe(doctorName), docX + 5, cursor.y + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(pdfSafe(appointment.doctorId?.specialty || 'General Practice'), docX + 5, cursor.y + 16.5);

    const feeText = appointment.doctorId?.fees !== undefined ? `Rs. ${appointment.doctorId.fees}` : '';
    const locText = pdfSafe(appointment.doctorId?.location || 'Online');
    doc.text([locText, feeText].filter(Boolean).join('  |  '), docX + 5, cursor.y + 21.8);

    cursor.move(cardH + 7);

    // Symptoms recorded at booking
    if (Array.isArray(appointment.symptoms) && appointment.symptoms.length > 0) {
        drawSectionTitle(doc, cursor, '1', 'Chief Complaints / Symptoms');
        drawPillGrid(doc, cursor, appointment.symptoms.map(formatSymptomLabel));
    }

    // Diagnosis Box
    drawSectionTitle(doc, cursor, appointment.symptoms?.length ? '2' : '1', 'Clinical Diagnosis');
    drawCalloutBox(doc, cursor, {
        title: 'Primary Assessment',
        body: rx.diagnosis || 'See advice and follow-up instructions below.',
        bg: COLORS.accentLight,
        border: COLORS.accent,
        titleColor: COLORS.accent,
        bodyColor: COLORS.navy
    });

    // Rx Medications Section
    const rxSectionNum = appointment.symptoms?.length ? '3' : '2';
    drawSectionTitle(doc, cursor, rxSectionNum, 'Rx - Prescribed Medications');

    const medicines = Array.isArray(rx.medicines) ? rx.medicines.filter((m) => m?.name) : [];
    if (medicines.length > 0) {
        autoTable(doc, {
            startY: cursor.y,
            margin: { left: PAGE.marginX, right: PAGE.marginX, bottom: PAGE.bottomMargin },
            head: [['#', 'Medicine Name', 'Dosage / Frequency', 'Duration']],
            body: medicines.map((m, idx) => [
                String(idx + 1),
                pdfSafe(m.name),
                pdfSafe(m.dosage || 'As directed'),
                pdfSafe(m.duration || 'As advised')
            ]),
            theme: 'grid',
            styles: {
                font: 'helvetica',
                fontSize: 9,
                textColor: COLORS.text,
                cellPadding: 4,
                lineColor: COLORS.border,
                lineWidth: 0.25
            },
            headStyles: {
                fillColor: COLORS.navy,
                textColor: COLORS.white,
                fontStyle: 'bold',
                fontSize: 8.5
            },
            columnStyles: {
                0: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
                1: { cellWidth: 72, fontStyle: 'bold', textColor: COLORS.navy },
                2: { cellWidth: 58 },
                3: { cellWidth: PAGE.contentWidth - 142 }
            },
            alternateRowStyles: {
                fillColor: COLORS.surface
            }
        });
        cursor.y = (doc.lastAutoTable?.finalY || cursor.y) + 7;
    } else {
        drawCalloutBox(doc, cursor, {
            title: 'No Medications Listed',
            body: 'Conservative care and advice only. Please follow the physician instructions below.',
            bg: COLORS.surface,
            border: COLORS.border,
            titleColor: COLORS.muted,
            bodyColor: COLORS.text
        });
    }

    // Advice Box
    if (rx.advice) {
        const adviceNum = String(Number(rxSectionNum) + 1);
        drawSectionTitle(doc, cursor, adviceNum, 'Advice & Recovery Instructions');
        drawCalloutBox(doc, cursor, {
            title: 'Doctor Instructions',
            body: rx.advice,
            bg: COLORS.amberBg,
            border: COLORS.amber,
            titleColor: COLORS.amber,
            bodyColor: COLORS.text
        });
    }

    // Follow-up & Electronic Signature Strip
    cursor.ensureSpace(28);
    const sigY = cursor.y + 4;

    if (rx.followUpDate) {
        doc.setFillColor(...COLORS.emeraldBg);
        doc.setDrawColor(...COLORS.emerald);
        doc.setLineWidth(0.35);
        doc.roundedRect(PAGE.marginX, sigY, 72, 16, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.emerald);
        doc.text('RECOMMENDED FOLLOW-UP DATE', PAGE.marginX + 5, sigY + 6);
        doc.setFontSize(11);
        doc.text(pdfSafe(rx.followUpDate), PAGE.marginX + 5, sigY + 12.2);
    }

    const sigX = PAGE.width - PAGE.marginX - 68;
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.4);
    doc.line(sigX, sigY + 10, PAGE.width - PAGE.marginX, sigY + 10);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(pdfSafe(doctorName), PAGE.width - PAGE.marginX, sigY + 7.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.muted);
    doc.text(
        isVerifiedDoctor ? 'Electronically issued via MedAI+ (Verified)' : 'Electronically issued via MedAI+ (Listing pending verification)',
        PAGE.width - PAGE.marginX,
        sigY + 14.5,
        { align: 'right' }
    );

    addFootersToAllPages(
        doc,
        'Generated electronically by MedAI+. Verify all prescribed medicines with your pharmacist/doctor before use. For emergencies, contact 108 / 112 / 911.'
    );

    doc.save(`MedAI_Prescription_${rxId}.pdf`);
}
