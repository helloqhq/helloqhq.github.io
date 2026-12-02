import assert from "node:assert/strict";
import iconv from "iconv-lite";
import * as XLSX from "xlsx";
import {
  buildComparisonColumns,
  compareCells,
  createEmptyRawTable,
  createSampleTables,
  DEFAULT_COLUMN_HANDLING,
  DEFAULT_TABLE_COMPARE_SETTINGS,
  detectColumnType,
  normalizeRawRows,
  parseBooleanText,
  parseDateText,
  parseNumberText,
} from "../src/lib/table-compare-model.js";
import {
  buildTableCompareReport,
  decodeTableBytes,
  encodeTableText,
  loadTableFromText,
  parseDelimitedTableText,
  parseFixedWidthTableText,
  parseHtmlTableText,
  parseSpreadsheetBuffer,
  parseTableSession,
  serializeTableSession,
  serializeTableToDelimitedBytes,
  serializeTableToXlsxBytes,
} from "../src/lib/table-compare-io.js";
import { compareTables, computeInlineTextDiff } from "../src/lib/table-compare-engine.js";

function makeTable(rows, side = "left", extra = {}) {
  return {
    ...createEmptyRawTable(side),
    name: `${side}.csv`,
    sourceKind: "sample",
    detectedHasHeader: true,
    rawRows: normalizeRawRows(rows),
    ...extra,
  };
}

async function runTests() {
  // 1. Delimited, consecutive space, fixed-width, and HTML parsing
  {
    const csv = 'id,name,note\n1,"Alpha, Inc.","line1\nline2"\n2,Beta,ok';
    const parsedCsv = parseDelimitedTableText(csv);
    assert.equal(parsedCsv.rows.length, 3);
    assert.equal(parsedCsv.rows[1][1], "Alpha, Inc.");
    assert.equal(parsedCsv.rows[1][2], "line1\nline2");

    const spaced = "ID    Name       Qty\n101   Widget     12\n102   Gadget     45";
    const parsedSpace = parseDelimitedTableText(spaced, {
      delimiter: " ",
      mergeConsecutiveDelimiters: true,
      trimDelimiterWhitespace: true,
    });
    assert.deepEqual(parsedSpace.rows[1], ["101", "Widget", "12"]);

    const fixed = parseFixedWidthTableText("001Alice     25\n002Bob       30", "3;10;2");
    assert.deepEqual(fixed.rows[0], ["001", "Alice", "25"]);
    assert.deepEqual(fixed.rows[1], ["002", "Bob", "30"]);

    const html = "<table><tr><th>Key</th><th>Val</th></tr><tr><td>K1</td><td>100</td></tr></table>";
    const parsedHtml = parseHtmlTableText(html);
    assert.deepEqual(parsedHtml, [
      ["Key", "Val"],
      ["K1", "100"],
    ]);
  }

  // 2. GBK decoding, UTF-8 BOM round-trip, unrepresentable encoding rejection, and XLSX multi-sheet
  {
    const gbkBytes = iconv.encode("编号,名称\n1,测试商品", "gbk");
    const decoded = decodeTableBytes(new Uint8Array(gbkBytes), "gbk");
    assert.equal(decoded.encoding, "gbk");
    assert.ok(decoded.text.includes("测试商品"));

    assert.throws(
      () => encodeTableText("编号,名称\n1,🚀", "gbk"),
      /ENCODE_UNREPRESENTABLE:gbk/,
    );

    const bomBytes = encodeTableText("a,b\n1,2", "utf-8", true);
    assert.equal(bomBytes[0], 0xef);
    assert.equal(bomBytes[1], 0xbb);
    assert.equal(bomBytes[2], 0xbf);
    const decodedBom = decodeTableBytes(bomBytes, "auto");
    assert.equal(decodedBom.bom, true);
    assert.equal(decodedBom.text, "a,b\n1,2");

    // Multi-sheet XLSX round-trip
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["ID", "V"], ["1", "A"]]), "Orders");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["SKU", "Qty"], ["S1", "9"]]), "Stock");
    const xlsxBuf = new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
    const sheet2 = parseSpreadsheetBuffer(xlsxBuf, "Stock");
    assert.deepEqual(sheet2.sheetNames, ["Orders", "Stock"]);
    assert.equal(sheet2.activeSheet, "Stock");
    assert.deepEqual(sheet2.rows, [
      ["SKU", "Qty"],
      ["S1", "9"],
    ]);

    const reExported = serializeTableToXlsxBytes(makeTable(sheet2.rows, "left", { activeSheet: "Stock" }));
    const reloaded = parseSpreadsheetBuffer(reExported);
    assert.deepEqual(reloaded.rows, sheet2.rows);
  }

  // 3. Column type detection, regional numbers, date/boolean/text tolerances
  {
    assert.equal(detectColumnType(["10", "20.5", "1,200.00", "300"]), "numeric");
    assert.equal(detectColumnType(["2026-01-01", "2026/01/02", "2026-01-03"]), "date");
    assert.equal(detectColumnType(["true", "false", "true"]), "boolean");
    assert.equal(detectColumnType(["Alpha", "Beta", "Gamma"]), "text");

    const euRegional = { decimalSeparator: ",", thousandsSeparator: "." };
    assert.equal(parseNumberText("1.234,50", euRegional).value, 1234.5);
    assert.equal(parseDateText("2026-10-03").value, parseDateText("2026/10/03").value);
    assert.equal(parseBooleanText("True").value, true);
    assert.equal(parseBooleanText("0").value, false);

    // Numeric equal vs tolerance vs diff
    const numHandling = { ...DEFAULT_COLUMN_HANDLING, numericTolerance: 0.5 };
    assert.equal(compareCells("1,200.00", "1200", numHandling, "numeric", { decimalSeparator: ".", thousandsSeparator: "," }).status, "same");
    assert.equal(compareCells("100.00", "100.40", numHandling, "numeric", { decimalSeparator: ".", thousandsSeparator: "," }).status, "minor");
    assert.equal(compareCells("100.00", "101.00", numHandling, "numeric", { decimalSeparator: ".", thousandsSeparator: "," }).status, "diff");

    // Date tolerance (1 day = 86400_000 ms)
    const dateHandling = { ...DEFAULT_COLUMN_HANDLING, dateToleranceMs: 86400 * 1000 };
    assert.equal(compareCells("2026-10-01", "2026-10-02", dateHandling, "date").status, "minor");
    assert.equal(compareCells("2026-10-01", "2026-10-05", dateHandling, "date").status, "diff");

    // Text case & whitespace rules
    const txtHandling = { ...DEFAULT_COLUMN_HANDLING, ignoreCase: true, ignoreWhitespace: true };
    assert.equal(compareCells("Wireless  Mouse", "wireless mouse ", txtHandling, "text").status, "minor");
  }

  // 4. Column mapping by header name + sorted alignment + duplicate key closeness
  {
    const left = makeTable(
      [
        ["ID", "Price", "Name"],
        ["2", "20.0", "Two"],
        ["1", "10.00", "One"],
        ["1", "11.00", "One-Alt"],
        ["3", "30.0", "Three"],
      ],
      "left",
    );
    const right = makeTable(
      [
        ["Name", "Extra", "ID", "Price"],
        ["One-Alt", "x", "1", "11.2"],
        ["One", "y", "1", "10"],
        ["Four", "z", "4", "40"],
        ["2-mod", "w", "2", "20"],
      ],
      "right",
    );

    const cols = buildComparisonColumns(left, right, { matchByHeader: true });
    // Fix key on ID column
    const mappedCols = cols.map((c, idx) => ({
      ...c,
      isKey: idx === 0, // ID is col 0 on left
    }));
    const res = compareTables({
      leftTable: left,
      rightTable: right,
      columns: mappedCols,
      settings: {
        ...DEFAULT_TABLE_COMPARE_SETTINGS,
        alignmentMode: "sorted",
      },
    });

    // Verify duplicate key "1" paired "One" with "One" and "One-Alt" with "One-Alt"
    const key1Rows = res.rows.filter((r) => r.cells[0]?.leftValue === "1");
    assert.equal(key1Rows.length, 2);
    assert.equal(key1Rows[0].cells[2].leftValue, "One");
    assert.equal(key1Rows[0].cells[2].rightValue, "One");
    assert.equal(key1Rows[1].cells[2].leftValue, "One-Alt");
    assert.equal(key1Rows[1].cells[2].rightValue, "One-Alt");

    assert.equal(res.stats.leftOnlyCount, 1); // ID 3
    assert.equal(res.stats.rightOnlyCount, 1); // ID 4
  }

  // 5. Unsorted alignment algorithms (unaligned, standard, myers, patience + closeness)
  {
    const left = makeTable([
      ["Key", "Val"],
      ["A", "1"],
      ["B", "2"],
      ["C", "3"],
      ["D", "4"],
    ]);
    const right = makeTable([
      ["Key", "Val"],
      ["A", "1"],
      ["X", "9"],
      ["B", "2"],
      ["D", "40"],
    ]);
    const cols = buildComparisonColumns(left, right);

    const unaligned = compareTables({
      leftTable: left,
      rightTable: right,
      columns: cols,
      settings: { ...DEFAULT_TABLE_COMPARE_SETTINGS, alignmentMode: "unaligned" },
    });
    assert.equal(unaligned.rows.length, 4);
    assert.equal(unaligned.rows[1].cells[0].leftValue, "B");
    assert.equal(unaligned.rows[1].cells[0].rightValue, "X");

    for (const mode of ["standard", "myers", "patience"]) {
      const aligned = compareTables({
        leftTable: left,
        rightTable: right,
        columns: cols,
        settings: {
          ...DEFAULT_TABLE_COMPARE_SETTINGS,
          alignmentMode: mode,
          closenessMatching: false,
        },
      });
      // A, B, D must align
      const alignedAB = aligned.rows.filter(
        (r) =>
          (r.cells[0].leftValue === "A" && r.cells[0].rightValue === "A") ||
          (r.cells[0].leftValue === "B" && r.cells[0].rightValue === "B") ||
          (r.cells[0].leftValue === "D" && r.cells[0].rightValue === "D"),
      );
      assert.equal(alignedAB.length, 3, `Mode ${mode} should align A, B, D`);
    }

    // Verify closeness matching pairs near-identical rows when key slightly changed
    const lClose = makeTable([
      ["ID", "City", "Code"],
      ["100", "Shanghai", "CN-SH"],
    ]);
    const rClose = makeTable([
      ["ID", "City", "Code"],
      ["100-v2", "Shanghai", "CN-SH"],
    ]);
    const closeRes = compareTables({
      leftTable: lClose,
      rightTable: rClose,
      columns: buildComparisonColumns(lClose, rClose),
      settings: {
        ...DEFAULT_TABLE_COMPARE_SETTINGS,
        alignmentMode: "myers",
        closenessMatching: true,
      },
    });
    assert.equal(closeRes.rows.length, 1);
    assert.equal(closeRes.rows[0].status, "diff");
  }

  // 6. Sample tables, inline diff, reports, and session serialization negative test
  {
    const { leftTable, rightTable, columns } = createSampleTables("zh");
    const resNormal = compareTables({
      leftTable,
      rightTable,
      columns,
      settings: DEFAULT_TABLE_COMPARE_SETTINGS,
    });
    assert.ok(resNormal.stats.diffCount > 0);
    assert.ok(resNormal.stats.minorCount > 0);

    const resIgnoreMinor = compareTables({
      leftTable,
      rightTable,
      columns,
      settings: { ...DEFAULT_TABLE_COMPARE_SETTINGS, ignoreUnimportant: true },
    });
    assert.equal(resIgnoreMinor.stats.minorCount, 0);
    assert.ok(resIgnoreMinor.stats.sameCount > resNormal.stats.sameCount);

    const inline = computeInlineTextDiff("Wireless Mouse", "wireless mouse ");
    assert.ok(inline.leftParts.length > 0 && inline.rightParts.length > 0);

    const htmlReport = buildTableCompareReport({
      leftTable,
      rightTable,
      columns,
      rows: resNormal.rows,
      stats: resNormal.stats,
      format: "html",
      scope: "diff",
      language: "zh",
    });
    assert.ok(htmlReport.includes("<table") && htmlReport.includes("表格对比报告"));

    const jsonSession = serializeTableSession({
      title: "Sample",
      leftTable,
      rightTable,
      columns,
      settings: DEFAULT_TABLE_COMPARE_SETTINGS,
    });
    const parsed = parseTableSession(jsonSession);
    assert.equal(parsed.title, "Sample");
    assert.throws(() => parseTableSession("{bad json"), /INVALID_SESSION_JSON/);
    assert.throws(() => parseTableSession('{"format":"wrong"}'), /INVALID_SESSION_SCHEMA/);

    const csvOutBytes = serializeTableToDelimitedBytes(leftTable);
    assert.ok(csvOutBytes.length > 0);
  }

  // 7. Performance benchmark: 20,000 rows x 8 columns shuffled sorted alignment
  {
    const rowsL = [["ID", "C1", "C2", "C3", "C4", "C5", "C6", "C7"]];
    const rowsR = [["ID", "C1", "C2", "C3", "C4", "C5", "C6", "C7"]];
    for (let i = 1; i <= 20000; i += 1) {
      rowsL.push([`K-${i}`, `val-${i}`, String(i * 1.5), "2026-10-01", "true", "A", "B", "C"]);
    }
    for (let i = 20000; i >= 1; i -= 1) {
      const price = i % 100 === 0 ? String(i * 1.5 + 10) : String(i * 1.5);
      rowsR.push([`K-${i}`, `val-${i}`, price, "2026-10-01", "true", "A", "B", "C"]);
    }
    const lt = makeTable(rowsL, "left");
    const rt = makeTable(rowsR, "right");
    const cols = buildComparisonColumns(lt, rt);

    const t0 = performance.now();
    const res = compareTables({
      leftTable: lt,
      rightTable: rt,
      columns: cols,
      settings: DEFAULT_TABLE_COMPARE_SETTINGS,
    });
    const elapsedMs = performance.now() - t0;
    assert.equal(res.stats.totalRows, 20000);
    assert.equal(res.stats.diffCount, 200);
    assert.equal(res.stats.sameCount, 19800);
    assert.ok(elapsedMs < 3000, `Expected 20k sorted align under 3000ms, got ${elapsedMs}ms`);
    console.log(`Benchmark 20k x 8 sorted alignment completed in ${elapsedMs.toFixed(1)} ms`);
  }

  // Verify loadTableFromText convenience API
  {
    const pasted = loadTableFromText("A\tB\n1\t2\n3\t4", "left");
    assert.equal(pasted.delimiter, "\t");
    assert.equal(pasted.rawRows.length, 3);
  }

  console.log("All table-compare unit tests passed.");
}

runTests();
