const test = require("node:test");
const assert = require("node:assert");
const report = require("../assets/report.js");

const sample = {
  title: "Salary sacrifice calculator UK",
  calculator: "Pension salary sacrifice",
  generatedLabel: "22 December 2026 at 13:26",
  generatedIso: "2026-12-22T08:26:00.000Z",
  source: "https://example.test/pension/",
  inputs: [
    { label: "Gross annual salary", value: 45000, unit: "£" },
    { label: "Hours worked per week", value: 37.5, unit: "hours/week" }
  ],
  results: [
    { label: "Income tax saved", value: 720, strong: true },
    { label: "National Insurance saved", value: 288, strong: true },
    { label: "Cost to take-home pay per month", value: 216, strong: true }
  ],
  warnings: ["Check <minimum> wage & payroll."]
};

test("Excel report is a real xlsx package with formatted report data", () => {
  const bytes = report.buildExcelReport(sample);
  assert.strictEqual(bytes[0], 0x50); // P
  assert.strictEqual(bytes[1], 0x4b); // K
  const text = Buffer.from(bytes).toString("utf8");
  assert.match(text, /xl\/worksheets\/sheet1\.xml/);
  assert.match(text, /Pension salary sacrifice report/);
  assert.match(text, /KEY RESULTS/);
  assert.match(text, /£#,##0\.00/);
  assert.match(text, /<v>45000<\/v>/);
  assert.match(text, /fitToWidth="1"/);
  assert.match(text, /Check &lt;minimum&gt; wage &amp; payroll\./);
});

test("PDF report html is uniform, escaped and complete", () => {
  const html = report.buildPdfReportHtml(sample);
  assert.match(html, /Pension salary sacrifice report/);
  assert.match(html, /Your inputs/);
  assert.match(html, /Your result/);
  assert.match(html, /£45,000\.00/);
  assert.match(html, /£720\.00/);
  assert.match(html, /Check &lt;minimum&gt; wage &amp; payroll\./);
  assert.match(html, /Notes and assumptions/);
});

test("key results prefer tax, NI and monthly cost", () => {
  assert.deepStrictEqual(report.keyResults(sample).map((r) => r.label), [
    "Income tax saved",
    "National Insurance saved",
    "Cost to take-home pay per month"
  ]);
});
