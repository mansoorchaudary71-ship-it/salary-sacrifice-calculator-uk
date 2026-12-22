const test = require("node:test");
const assert = require("node:assert");
const c = require("../assets/calc.js");
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

test("income tax bands and PA taper", () => {
  near(c.incomeTax(12570), 0);
  near(c.incomeTax(45000), 6486);
  near(c.incomeTax(50270), 7540);
  near(c.incomeTax(65000), 13432);
  near(c.incomeTax(100000), 27432);
  near(c.incomeTax(110000), 33432); // 60% effective marginal in taper window
  near(c.personalAllowance(110000), 7570);
  near(c.personalAllowance(125140), 0);
  near(c.incomeTax(150000), 7540 + 87440 * 0.4 + (150000 - 125140) * 0.45);
});
test("employee NI", () => {
  near(c.employeeNI(12570), 0);
  near(c.employeeNI(45000), 2594.40);
  near(c.employeeNI(50270), 3016);
  near(c.employeeNI(65000), 3310.60);
});
test("home/pension default 45000/3600", () => {
  const r = c.core(45000, 3600);
  near(r.taxSaved, 720); near(r.niSaved, 288); near(r.cost, 2592); near(r.cost / 12, 216);
});
test("pension default 65000/6000 + 2029 cap", () => {
  const r = c.pensionCalc(65000, 6000);
  near(r.taxSaved, 2400); near(r.niSaved, 120); near(r.cost / 12, 290);
  near(r.niExcess2029, 4000); near(r.extraNI2029, 80);
});
test("EV default 50000, 500/mo, 40000 list, 4%", () => {
  const r = c.evCalc(50000, 500, 40000, 0.04);
  near(r.benefit, 1600); near(r.bikTax, 320); near(r.costWithBik, 4640); near(r.costWithBik / 12, 386.67);
});
test("NHS default 38000, 400/mo", () => {
  const r = c.nhsCalc(38000, 400);
  near(r.taxSaved, 960); near(r.niSaved, 384); near(r.cost / 12, 288);
  near(r.accrualBefore, 703.70); near(r.accrualAfter, 614.81); near(r.accrualLossPerYear, 88.89);
});
test("cycle default 35000, 1200, 12mo", () => {
  const r = c.cycleCalc(35000, 1200, 12);
  near(r.totalTaxSaved, 240); near(r.totalNiSaved, 96); near(r.totalCost, 864);
});
test("childcare default 40000, 55/wk, 800/mo, 1 child", () => {
  const r = c.childcareCalc(40000, 55, 800, 1);
  near(r.sacrifice, 2860); near(r.voucherSaving, 800.80); near(r.tfcTopUp, 1920);
  const over = c.childcareCalc(40000, 80, 800, 1);
  assert.strictEqual(over.voucherOverCap, true); near(over.sacrifice, 2860);
});
test("minimum wage floor 37.5h", () => near(c.nmwFloorAnnual(37.5), 24784.50));
test("100k trap sacrifice", () => {
  const r = c.core(110000, 10000);
  near(r.taxSaved, 6000); near(r.niSaved, 200); near(r.cost, 3800);
});
