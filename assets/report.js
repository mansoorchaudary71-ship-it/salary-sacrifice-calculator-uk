/* Professional Excel (.xlsx) and print/PDF reports for every calculator.
   One shared report model + layout, so all pages export uniformly.
   The workbook is generated locally as a real Office Open XML file;
   no figures leave the browser. */
(function (root) {
  "use strict";

  var BRAND = "Salary Sacrifice Calculator";
  var TAX_YEAR = "2026/27";
  var REGION = "England, Wales and Northern Ireland";
  var DEFAULT_NOTES = [
    "Estimate only — not tax, pension or financial advice. Check the arrangement with your employer and payroll before agreeing to it.",
    "Income tax and employee National Insurance use 2026/27 rates for England, Wales and Northern Ireland. National Insurance is annualised here; payroll works per pay period, so payslip figures can differ slightly.",
    "Salary sacrifice must not take cash pay below the National Minimum Wage or National Living Wage for the hours worked."
  ];

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  }
  function money(value) {
    var n = Number(value) || 0;
    return (n < 0 ? "-£" : "£") + Math.abs(n).toLocaleString("en-GB", {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    });
  }
  function number(value) {
    return (Number(value) || 0).toLocaleString("en-GB", {
      minimumFractionDigits: 0, maximumFractionDigits: 2
    });
  }
  function slug(value) {
    return String(value || "salary-sacrifice-report").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "salary-sacrifice-report";
  }
  function normalise(report) {
    report = report || {};
    return {
      title: report.title || BRAND,
      calculator: report.calculator || "Salary sacrifice calculator",
      generatedLabel: report.generatedLabel || "",
      generatedIso: report.generatedIso || new Date().toISOString(),
      source: report.source || "",
      inputs: Array.isArray(report.inputs) ? report.inputs : [],
      results: Array.isArray(report.results) ? report.results : [],
      warnings: Array.isArray(report.warnings) ? report.warnings.filter(Boolean) : [],
      notes: Array.isArray(report.notes) && report.notes.length ? report.notes : DEFAULT_NOTES.slice()
    };
  }
  function keyResults(report) {
    var r = normalise(report), picked = [], used = {};
    var priorities = [
      /total voucher saving/i, /tax-free childcare top-up/i,
      /income tax saved/i, /national insurance saved/i,
      /true cost.*per month/i, /cost to take-home pay per month/i,
      /annual pension given up for each year/i, /total cost.*hire period/i,
      /take-home cost per month from apr 2029/i
    ];
    priorities.forEach(function (pattern) {
      if (picked.length >= 3) return;
      r.results.forEach(function (row, i) {
        if (picked.length < 3 && !used[i] && pattern.test(row.label)) {
          picked.push(row); used[i] = true;
        }
      });
    });
    r.results.forEach(function (row, i) {
      if (picked.length < 3 && row.strong && !used[i]) { picked.push(row); used[i] = true; }
    });
    return picked;
  }

  /* ---------------- PDF / print report ---------------- */
  function buildPdfReportHtml(input) {
    var r = normalise(input), kpis = keyResults(r);
    var inputRows = r.inputs.map(function (row) {
      var value = row.unit === "£" ? money(row.value) : number(row.value) + (row.unit ? " " + esc(row.unit) : "");
      return "<tr><th scope=\"row\">" + esc(row.label) + "</th><td>" + value + "</td></tr>";
    }).join("");
    var resultRows = r.results.map(function (row) {
      return "<tr" + (row.strong ? " class=\"report-strong\"" : "") + "><th scope=\"row\">" +
        esc(row.label) + "</th><td>" + money(row.value) + "</td></tr>";
    }).join("");
    var kpiHtml = kpis.length ? "<section class=\"report-kpis\" aria-label=\"Key results\">" + kpis.map(function (row) {
      return "<div class=\"report-kpi\"><span>" + esc(row.label) + "</span><strong>" + money(row.value) + "</strong></div>";
    }).join("") + "</section>" : "";
    var warningHtml = r.warnings.length ? "<section class=\"report-warnings\"><h2>Important checks</h2>" +
      r.warnings.map(function (w) { return "<p>" + esc(w) + "</p>"; }).join("") + "</section>" : "";
    return "<article class=\"report-sheet\">" +
      "<header class=\"report-head\"><div><p class=\"report-brand\">" + esc(BRAND) + "</p>" +
      "<h1>" + esc(r.calculator) + " report</h1><p class=\"report-subtitle\">" + esc(r.title) + "</p></div>" +
      "<div class=\"report-badge\"><span>Tax year</span><strong>" + TAX_YEAR + "</strong></div></header>" +
      "<section class=\"report-meta\">" +
      "<div><span>Generated</span><strong>" + esc(r.generatedLabel) + "</strong></div>" +
      "<div><span>Region</span><strong>" + esc(REGION) + "</strong></div>" +
      "<div><span>Report type</span><strong>Calculator estimate</strong></div></section>" +
      kpiHtml +
      "<section class=\"report-section\"><h2>Your inputs</h2><table class=\"report-table\"><tbody>" + inputRows + "</tbody></table></section>" +
      "<section class=\"report-section\"><h2>Your result</h2><table class=\"report-table\"><tbody>" + resultRows + "</tbody></table></section>" +
      warningHtml +
      "<section class=\"report-section report-notes\"><h2>Notes and assumptions</h2><ul>" +
      r.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul></section>" +
      "<footer class=\"report-foot\"><span>" + esc(BRAND) + " · " + TAX_YEAR + " estimate</span>" +
      (r.source ? "<span>" + esc(r.source) + "</span>" : "") + "</footer></article>";
  }

  /* ---------------- Excel (.xlsx) report ---------------- */
  var crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        crcTable[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function zipStore(files, date) {
    var encoder = new TextEncoder(), chunks = [], central = [], offset = 0;
    var d = date instanceof Date && !isNaN(date) ? date : new Date();
    var dosTime = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31);
    var dosDate = (((Math.max(1980, d.getFullYear()) - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (file) {
      var name = encoder.encode(file.name), data = encoder.encode(file.content), crc = crc32(data);
      var local = new Uint8Array([].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0),
        u16(dosTime), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)));
      chunks.push(local, name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0),
        u16(dosTime), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length),
        u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += local.length + name.length + data.length;
    });
    var centralSize = central.reduce(function (sum, part) { return sum + part.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length),
      u16(files.length), u32(centralSize), u32(offset), u16(0)));
    var out = new Uint8Array(offset + centralSize + end.length), pos = 0;
    chunks.concat(central, [end]).forEach(function (part) { out.set(part, pos); pos += part.length; });
    return out;
  }
  function colName(n) { return String.fromCharCode(64 + n); }
  function cell(ref, value, style, type) {
    var s = style == null ? "" : " s=\"" + style + "\"";
    if (value == null || value === "") return "<c r=\"" + ref + "\"" + s + "/>";
    if (type === "n") return "<c r=\"" + ref + "\"" + s + "><v>" + Number(value) + "</v></c>";
    return "<c r=\"" + ref + "\"" + s + " t=\"inlineStr\"><is><t xml:space=\"preserve\">" + esc(value) + "</t></is></c>";
  }
  function buildSheetXml(r) {
    var rows = [], merges = [], rowNo = 0;
    function addRow(cells, height) {
      rowNo++;
      rows.push("<row r=\"" + rowNo + "\"" + (height ? " ht=\"" + height + "\" customHeight=\"1\"" : "") + ">" +
        cells.map(function (c) { return cell(colName(c[0]) + rowNo, c[1], c[2], c[3]); }).join("") + "</row>");
      return rowNo;
    }
    function merge(range) { merges.push(range); }
    var titleRow = addRow([[1, BRAND, 1], [2, null, 1], [3, null, 1], [4, TAX_YEAR, 19]], 34); merge("A" + titleRow + ":C" + titleRow);
    var subRow = addRow([[1, r.calculator + " report — " + r.title, 2], [2, null, 2], [3, null, 2], [4, null, 2]], 28); merge("A" + subRow + ":D" + subRow);
    addRow([[1, "Generated", 3], [2, r.generatedLabel, 4], [3, "Region", 3], [4, REGION, 4]], 30);
    addRow([[1, "Report type", 3], [2, "Calculator estimate", 4], [3, "Tax year", 3], [4, TAX_YEAR, 4]], 22);
    if (r.source) { var sourceRow = addRow([[1, "Source page", 3], [2, r.source, 4], [3, null, 4], [4, null, 4]], 30); merge("B" + sourceRow + ":D" + sourceRow); }
    addRow([[1, null, 0]], 10);

    var kpis = keyResults(r);
    if (kpis.length) {
      var kpiHead = addRow([[1, "KEY RESULTS", 5], [2, null, 5], [3, null, 5], [4, null, 5]], 24); merge("A" + kpiHead + ":D" + kpiHead);
      var kpiCells = [[1, "Summary", 6]];
      for (var i = 0; i < 3; i++) {
        kpiCells.push([i + 2, kpis[i] ? kpis[i].label + "\n" + money(kpis[i].value) : "", 16]);
      }
      addRow(kpiCells, 48);
      addRow([[1, null, 0]], 10);
    }

    var inputHead = addRow([[1, "YOUR INPUTS", 5], [2, null, 5], [3, null, 5], [4, null, 5]], 24); merge("A" + inputHead + ":D" + inputHead);
    var inputCols = addRow([[1, "Input", 6], [2, null, 6], [3, "Value", 6], [4, "Unit", 6]], 22); merge("A" + inputCols + ":B" + inputCols);
    r.inputs.forEach(function (input) {
      var n = addRow([[1, input.label, 7], [2, null, 7],
        [3, Number(input.value) || 0, input.unit === "£" ? 11 : 12, "n"], [4, input.unit || "", 13]], 22);
      merge("A" + n + ":B" + n);
    });
    addRow([[1, null, 0]], 10);

    var resultHead = addRow([[1, "YOUR RESULT", 5], [2, null, 5], [3, null, 5], [4, null, 5]], 24); merge("A" + resultHead + ":D" + resultHead);
    var resultCols = addRow([[1, "Item", 6], [2, null, 6], [3, "Amount", 6], [4, "Note", 6]], 22); merge("A" + resultCols + ":B" + resultCols);
    r.results.forEach(function (result) {
      var n = addRow([[1, result.label, result.strong ? 9 : 7], [2, null, result.strong ? 9 : 7],
        [3, Number(result.value) || 0, result.strong ? 10 : 8, "n"],
        [4, result.strong ? "Key result" : "", result.strong ? 18 : 13]], 22);
      merge("A" + n + ":B" + n);
    });

    if (r.warnings.length) {
      addRow([[1, null, 0]], 10);
      var warnHead = addRow([[1, "IMPORTANT CHECKS", 5], [2, null, 5], [3, null, 5], [4, null, 5]], 24); merge("A" + warnHead + ":D" + warnHead);
      r.warnings.forEach(function (warning) {
        var n = addRow([[1, warning, 15], [2, null, 15], [3, null, 15], [4, null, 15]], 42); merge("A" + n + ":D" + n);
      });
    }

    addRow([[1, null, 0]], 10);
    var notesHead = addRow([[1, "NOTES AND ASSUMPTIONS", 5], [2, null, 5], [3, null, 5], [4, null, 5]], 24); merge("A" + notesHead + ":D" + notesHead);
    r.notes.forEach(function (note) {
      var n = addRow([[1, "•  " + note, 14], [2, null, 14], [3, null, 14], [4, null, 14]], 42); merge("A" + n + ":D" + n);
    });
    var foot = addRow([[1, BRAND + " · " + TAX_YEAR + " estimate · Generated locally in your browser", 17],
      [2, null, 17], [3, null, 17], [4, null, 17]], 24); merge("A" + foot + ":D" + foot);

    return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
      "<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">" +
      "<sheetPr><pageSetUpPr fitToPage=\"1\"/></sheetPr>" +
      "<dimension ref=\"A1:D" + rowNo + "\"/>" +
      "<sheetViews><sheetView workbookViewId=\"0\" showGridLines=\"0\">" +
      "<pane ySplit=\"2\" topLeftCell=\"A3\" activePane=\"bottomLeft\" state=\"frozen\"/>" +
      "<selection pane=\"bottomLeft\" activeCell=\"A3\" sqref=\"A3\"/></sheetView></sheetViews>" +
      "<sheetFormatPr defaultRowHeight=\"15\"/>" +
      "<cols><col min=\"1\" max=\"1\" width=\"38\" customWidth=\"1\"/><col min=\"2\" max=\"2\" width=\"28\" customWidth=\"1\"/>" +
      "<col min=\"3\" max=\"3\" width=\"24\" customWidth=\"1\"/><col min=\"4\" max=\"4\" width=\"28\" customWidth=\"1\"/></cols>" +
      "<sheetData>" + rows.join("") + "</sheetData>" +
      "<mergeCells count=\"" + merges.length + "\">" + merges.map(function (m) { return "<mergeCell ref=\"" + m + "\"/>"; }).join("") + "</mergeCells>" +
      "<printOptions horizontalCentered=\"1\"/>" +
      "<pageMargins left=\"0.4\" right=\"0.4\" top=\"0.5\" bottom=\"0.5\" header=\"0.3\" footer=\"0.3\"/>" +
      "<pageSetup paperSize=\"9\" orientation=\"portrait\" fitToWidth=\"1\" fitToHeight=\"0\"/>" +
      "<headerFooter><oddHeader><C>&amp;\"Calibri,Bold\"&amp;K163300 " + esc(BRAND) + "</C></oddHeader>" +
      "<oddFooter><C>Page &amp;P of &amp;N</C><R>" + TAX_YEAR + " estimate</R></oddFooter></headerFooter>" +
      "</worksheet>";
  }
  function stylesXml() {
    return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
      "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">" +
      "<numFmts count=\"2\"><numFmt numFmtId=\"164\" formatCode=\"£#,##0.00\"/>" +
      "<numFmt numFmtId=\"165\" formatCode=\"#,##0.00\"/></numFmts>" +
      "<fonts count=\"9\">" +
      "<font><sz val=\"11\"/><name val=\"Calibri\"/><color rgb=\"FF14201A\"/></font>" +
      "<font><b/><sz val=\"18\"/><name val=\"Calibri\"/><color rgb=\"FFFFFFFF\"/></font>" +
      "<font><b/><sz val=\"11\"/><name val=\"Calibri\"/><color rgb=\"FF163300\"/></font>" +
      "<font><b/><sz val=\"11\"/><name val=\"Calibri\"/><color rgb=\"FFFFFFFF\"/></font>" +
      "<font><b/><sz val=\"11\"/><name val=\"Calibri\"/><color rgb=\"FF14201A\"/></font>" +
      "<font><sz val=\"10\"/><name val=\"Calibri\"/><color rgb=\"FF3D4D43\"/></font>" +
      "<font><b/><sz val=\"10\"/><name val=\"Calibri\"/><color rgb=\"FF7A4A00\"/></font>" +
      "<font><i/><sz val=\"9\"/><name val=\"Calibri\"/><color rgb=\"FF52606D\"/></font>" +
      "<font><b/><sz val=\"12\"/><name val=\"Calibri\"/><color rgb=\"FF163300\"/></font></fonts>" +
      "<fills count=\"8\"><fill><patternFill patternType=\"none\"/></fill>" +
      "<fill><patternFill patternType=\"gray125\"/></fill>" +
      "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF163300\"/></patternFill></fill>" +
      "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF9FE870\"/></patternFill></fill>" +
      "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFEEF6F3\"/></patternFill></fill>" +
      "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFF4F6F2\"/></patternFill></fill>" +
      "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFFFF4DE\"/></patternFill></fill>" +
      "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFFFFFFF\"/></patternFill></fill></fills>" +
      "<borders count=\"2\"><border/><border>" +
      ["left", "right", "top", "bottom"].map(function (side) {
        return "<" + side + " style=\"thin\"><color rgb=\"FFDCE5DA\"/></" + side + ">";
      }).join("") + "</border></borders>" +
      "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>" +
      "<cellXfs count=\"18\">" +
      "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/>" + // 0 default
      "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 1 title
      "<xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 2 subtitle
      "<xf numFmtId=\"0\" fontId=\"4\" fillId=\"4\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 3 meta label
      "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 4 meta value
      "<xf numFmtId=\"0\" fontId=\"3\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\"><alignment vertical=\"center\"/></xf>" + // 5 section
      "<xf numFmtId=\"0\" fontId=\"2\" fillId=\"4\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 6 table header
      "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 7 label
      "<xf numFmtId=\"164\" fontId=\"4\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf>" + // 8 money
      "<xf numFmtId=\"0\" fontId=\"4\" fillId=\"4\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 9 strong label
      "<xf numFmtId=\"164\" fontId=\"8\" fillId=\"4\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf>" + // 10 strong money
      "<xf numFmtId=\"164\" fontId=\"4\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf>" + // 11 input money
      "<xf numFmtId=\"165\" fontId=\"4\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf>" + // 12 input number
      "<xf numFmtId=\"0\" fontId=\"5\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></xf>" + // 13 unit
      "<xf numFmtId=\"0\" fontId=\"5\" fillId=\"7\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 14 note
      "<xf numFmtId=\"0\" fontId=\"6\" fillId=\"6\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 15 warning
      "<xf numFmtId=\"0\" fontId=\"4\" fillId=\"4\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></xf>" + // 16 KPI
      "<xf numFmtId=\"0\" fontId=\"7\" fillId=\"5\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>" + // 17 footer
      "<xf numFmtId=\"0\" fontId=\"4\" fillId=\"4\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"><alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></xf>" + // 18 centred strong note
      "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\"><alignment horizontal=\"center\" vertical=\"center\"/></xf>" + // 19 title year
      "</cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>";
  }
  function buildExcelReport(input) {
    var r = normalise(input), created = r.generatedIso;
    var files = [
      { name: "[Content_Types].xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
        "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">" +
        "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>" +
        "<Default Extension=\"xml\" ContentType=\"application/xml\"/>" +
        "<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>" +
        "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>" +
        "<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>" +
        "<Override PartName=\"/docProps/core.xml\" ContentType=\"application/vnd.openxmlformats-package.core-properties+xml\"/>" +
        "<Override PartName=\"/docProps/app.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.extended-properties+xml\"/></Types>" },
      { name: "_rels/.rels", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
        "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" +
        "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>" +
        "<Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties\" Target=\"docProps/core.xml\"/>" +
        "<Relationship Id=\"rId3\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties\" Target=\"docProps/app.xml\"/></Relationships>" },
      { name: "xl/workbook.xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
        "<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" " +
        "xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">" +
        "<workbookPr/><bookViews><workbookView xWindow=\"0\" yWindow=\"0\" windowWidth=\"16000\" windowHeight=\"9000\"/></bookViews>" +
        "<sheets><sheet name=\"Report\" sheetId=\"1\" r:id=\"rId1\"/></sheets><calcPr fullCalcOnLoad=\"1\"/></workbook>" },
      { name: "xl/_rels/workbook.xml.rels", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
        "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" +
        "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/>" +
        "<Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/></Relationships>" },
      { name: "xl/styles.xml", content: stylesXml() },
      { name: "xl/worksheets/sheet1.xml", content: buildSheetXml(r) },
      { name: "docProps/core.xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
        "<cp:coreProperties xmlns:cp=\"http://schemas.openxmlformats.org/package/2006/metadata/core-properties\" " +
        "xmlns:dc=\"http://purl.org/dc/elements/1.1/\" xmlns:dcterms=\"http://purl.org/dc/terms/\" " +
        "xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\">" +
        "<dc:title>" + esc(r.calculator + " report") + "</dc:title><dc:creator>" + esc(BRAND) + "</dc:creator>" +
        "<cp:lastModifiedBy>" + esc(BRAND) + "</cp:lastModifiedBy>" +
        "<dcterms:created xsi:type=\"dcterms:W3CDTF\">" + esc(created) + "</dcterms:created>" +
        "<dcterms:modified xsi:type=\"dcterms:W3CDTF\">" + esc(created) + "</dcterms:modified></cp:coreProperties>" },
      { name: "docProps/app.xml", content: "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
        "<Properties xmlns=\"http://schemas.openxmlformats.org/officeDocument/2006/extended-properties\">" +
        "<Application>" + esc(BRAND) + "</Application></Properties>" }
    ];
    return zipStore(files, new Date(created));
  }

  var api = {
    buildExcelReport: buildExcelReport,
    buildPdfReportHtml: buildPdfReportHtml,
    keyResults: keyResults,
    slug: slug,
    money: money
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SalaryReport = api;
})(typeof window !== "undefined" ? window : this);
