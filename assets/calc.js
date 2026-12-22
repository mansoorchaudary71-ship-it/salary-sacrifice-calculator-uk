/* UK salary sacrifice calculators — 2026/27, England/Wales/Northern Ireland.
   Income tax: PA £12,570 (taper £1 per £2 over £100,000, nil at £125,140),
   20% on first £37,700 of taxable income, 40% to £125,140 taxable, 45% above.
   Employee NI (category A, annualised): 0% to £12,570, 8% to £50,270, 2% above.
   Payroll actually works per pay period, so payslip figures can differ slightly. */
(function (root) {
  "use strict";
  var PA = 12570, BASIC_LIMIT = 37700, ADDITIONAL_LIMIT = 125140;
  var NI_PT = 12570, NI_UEL = 50270, NMW_21 = 12.71; // National Living Wage from 1 Apr 2026

  function personalAllowance(gross) {
    if (gross <= 100000) return PA;
    return Math.max(0, PA - (gross - 100000) / 2);
  }
  function incomeTax(gross) {
    var taxable = Math.max(0, gross - personalAllowance(gross));
    var basic = Math.min(taxable, BASIC_LIMIT) * 0.20;
    var higher = Math.min(Math.max(taxable - BASIC_LIMIT, 0), ADDITIONAL_LIMIT - BASIC_LIMIT) * 0.40;
    var additional = Math.max(taxable - ADDITIONAL_LIMIT, 0) * 0.45;
    return basic + higher + additional;
  }
  function employeeNI(gross) {
    var main = Math.min(Math.max(gross - NI_PT, 0), NI_UEL - NI_PT) * 0.08;
    var upper = Math.max(gross - NI_UEL, 0) * 0.02;
    return main + upper;
  }
  function core(salary, sacrifice) {
    salary = Math.max(0, salary || 0);
    sacrifice = Math.min(Math.max(0, sacrifice || 0), salary);
    var reduced = salary - sacrifice;
    var taxBefore = incomeTax(salary), taxAfter = incomeTax(reduced);
    var niBefore = employeeNI(salary), niAfter = employeeNI(reduced);
    return {
      salary: salary, sacrifice: sacrifice, reduced: reduced,
      taxBefore: taxBefore, taxAfter: taxAfter, taxSaved: taxBefore - taxAfter,
      niBefore: niBefore, niAfter: niAfter, niSaved: niBefore - niAfter,
      takeHomeBefore: salary - taxBefore - niBefore,
      takeHomeAfter: reduced - taxAfter - niAfter,
      cost: sacrifice - (taxBefore - taxAfter) - (niBefore - niAfter)
    };
  }
  function nmwFloorAnnual(hoursPerWeek) { return NMW_21 * (hoursPerWeek || 0) * 52; }

  function pensionCalc(salary, sacrifice) {
    var r = core(salary, sacrifice);
    // From 6 Apr 2029 only first £2,000/yr of pension sacrifice is NI-exempt.
    var excess = Math.max(0, r.sacrifice - 2000);
    r.niExcess2029 = excess;
    r.extraNI2029 = employeeNI(r.reduced + excess) - employeeNI(r.reduced);
    r.cost2029 = r.cost + r.extraNI2029;
    return r;
  }
  function evCalc(salary, monthlySacrifice, listPrice, bikRate) {
    var r = core(salary, (monthlySacrifice || 0) * 12);
    r.benefit = Math.max(0, listPrice || 0) * (bikRate == null ? 0.04 : bikRate);
    // Benefit taxed as extra income on top of reduced salary (marginal rate, band-aware).
    r.bikTax = incomeTax(r.reduced + r.benefit) - incomeTax(r.reduced);
    r.costWithBik = r.cost + r.bikTax;
    r.takeHomeAfter = r.takeHomeAfter - r.bikTax;
    return r;
  }
  function nhsCalc(salary, monthlySacrifice) {
    var r = core(salary, (monthlySacrifice || 0) * 12);
    r.accrualBefore = r.salary / 54;       // 2015 Scheme CARE: 1/54 of pensionable pay
    r.accrualAfter = r.reduced / 54;
    r.accrualLossPerYear = r.sacrifice / 54;
    return r;
  }
  function cycleCalc(salary, packageCost, months) {
    months = Math.max(1, months || 12);
    var annualised = (packageCost || 0) * 12 / months;
    var r = core(salary, annualised);
    var years = months / 12;
    r.packageCost = packageCost || 0; r.months = months;
    r.totalTaxSaved = r.taxSaved * years;
    r.totalNiSaved = r.niSaved * years;
    r.totalCost = r.cost * years;
    return r;
  }
  function childcareCalc(salary, weeklyVouchers, monthlySpend, children) {
    var cappedWeekly = Math.min(Math.max(0, weeklyVouchers || 0), 55);
    var r = core(salary, cappedWeekly * 52);
    r.voucherWeekly = cappedWeekly;
    r.voucherOverCap = (weeklyVouchers || 0) > 55;
    r.voucherSaving = r.taxSaved + r.niSaved;
    r.tfcTopUp = Math.min(Math.max(0, monthlySpend || 0) * 12 * 0.20, 2000 * Math.max(0, children || 0));
    return r;
  }

  var api = { personalAllowance: personalAllowance, incomeTax: incomeTax, employeeNI: employeeNI,
    core: core, pensionCalc: pensionCalc, evCalc: evCalc, nhsCalc: nhsCalc,
    cycleCalc: cycleCalc, childcareCalc: childcareCalc, nmwFloorAnnual: nmwFloorAnnual, NMW_21: NMW_21 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SalarySacrifice = api;

  /* ---------- browser wiring ---------- */
  if (typeof document === "undefined") return;
  function fmt(n) {
    return "£" + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function row(label, value, strong) {
    return "<tr" + (strong ? ' class="strong"' : "") + "><th scope=\"row\">" + label + "</th><td>" + fmt(value) + "</td></tr>";
  }
  function baseRows(r) {
    return row("Gross salary before sacrifice", r.salary)
      + row("Salary sacrificed per year", r.sacrifice)
      + row("New gross (cash) salary", r.reduced)
      + row("Income tax before → after", r.taxBefore) + row("Income tax after sacrifice", r.taxAfter)
      + row("Income tax saved", r.taxSaved, true)
      + row("Employee National Insurance before", r.niBefore) + row("Employee National Insurance after", r.niAfter)
      + row("National Insurance saved", r.niSaved, true)
      + row("Take-home pay before (per year)", r.takeHomeBefore)
      + row("Take-home pay after (per year)", r.takeHomeAfter);
  }
  document.querySelectorAll("form[data-calc]").forEach(function (form) {
    var out = form.querySelector(".results") || document.querySelector(".results");
    var warn = form.querySelector(".calc-warning");
    function val(name) { var el = form.elements[name]; return el ? parseFloat(el.value) || 0 : 0; }
    function render() {
      var type = form.getAttribute("data-calc"), html = "", r, messages = [];
      if (type === "general" || type === "pension") {
        r = pensionCalc(val("salary"), val("sacrifice"));
        html = baseRows(r)
          + row("Cost to take-home pay per year", r.cost, true)
          + row("Cost to take-home pay per month", r.cost / 12, true);
        if (type === "pension") {
          html += row("Sacrifice above the £2,000 NI-free cap (from Apr 2029)", r.niExcess2029)
            + row("Extra employee NI per year from Apr 2029 (estimate)", r.extraNI2029)
            + row("Take-home cost per month from Apr 2029 (estimate)", r.cost2029 / 12, true);
        }
      } else if (type === "ev") {
        r = evCalc(val("salary"), val("monthly"), val("listPrice"), val("bikRate") / 100);
        html = baseRows(r)
          + row("Taxable car benefit (list price × BiK rate)", r.benefit)
          + row("Income tax on the car benefit per year", r.bikTax)
          + row("True cost to take-home pay per year", r.costWithBik, true)
          + row("True cost to take-home pay per month", r.costWithBik / 12, true);
      } else if (type === "nhs") {
        r = nhsCalc(val("salary"), val("monthly"));
        html = baseRows(r)
          + row("Cost to take-home pay per month", r.cost / 12, true)
          + row("2015 Scheme pension built up this year, before", r.accrualBefore)
          + row("2015 Scheme pension built up this year, after", r.accrualAfter)
          + row("Annual pension given up for each year of sacrifice", r.accrualLossPerYear, true)
          + row("Annual pension given up over a 3-year arrangement", r.accrualLossPerYear * 3, true);
        messages.push("NHS warning: the sacrificed amount leaves your pensionable pay, so the pension you build up falls as shown above. NHS Pension contributions themselves cannot be paid by salary sacrifice.");
      } else if (type === "cycle") {
        r = cycleCalc(val("salary"), val("package"), val("months"));
        html = row("Gross salary", r.salary) + row("Bike and equipment package", r.packageCost)
          + row("Salary sacrificed per year (annualised)", r.sacrifice)
          + row("Income tax saved over the hire period", r.totalTaxSaved, true)
          + row("National Insurance saved over the hire period", r.totalNiSaved, true)
          + row("Total cost to take-home pay over the hire period", r.totalCost, true)
          + row("Cost to take-home pay per month", r.totalCost / r.months, true);
      } else if (type === "childcare") {
        r = childcareCalc(val("salary"), val("weekly"), val("spend"), val("children"));
        html = row("Gross salary", r.salary)
          + row("Childcare vouchers per year (capped at £55/week)", r.sacrifice)
          + row("Income tax saved on vouchers", r.taxSaved, true)
          + row("National Insurance saved on vouchers", r.niSaved, true)
          + row("Total voucher saving per year", r.voucherSaving, true)
          + row("Tax-Free Childcare top-up per year (20% of spend, capped)", r.tfcTopUp, true);
        if (r.voucherOverCap) messages.push("Vouchers above £55 a week do not get tax and National Insurance relief, so this calculator caps them at £55 a week.");
        messages.push("Childcare vouchers are closed to new applicants — only people who joined on or before 4 October 2018 can still use them. You cannot use vouchers and Tax-Free Childcare at the same time.");
      }
      var salEl=form.elements["salary"]; if(salEl) salEl.setAttribute("aria-invalid", val("salary")<=0 ? "true":"false"); if (val("salary") <= 0) messages.push("Enter a gross annual salary above £0 to see a meaningful result.");
      if (r && r.sacrifice >= r.salary && r.salary > 0) messages.push("The sacrifice cannot equal or exceed your whole salary — cash pay must stay above minimum wage.");
      var hours = val("hours");
      if (hours > 0 && r && r.reduced < nmwFloorAnnual(hours)) {
        messages.push("Minimum wage warning: at " + hours + " hours a week, cash pay after sacrifice (" + fmt(r.reduced) +
          ") falls below the £12.71 an hour National Living Wage floor from April 2026 (" + fmt(nmwFloorAnnual(hours)) +
          " a year). A salary sacrifice must not take cash earnings below the minimum wage, so this arrangement would not be allowed as entered.");
      }
      out.innerHTML = "<table class=\"results-table\"><caption>Your estimate for 2026/27 (England, Wales and Northern Ireland)</caption>" + html + "</table>";
      warn.innerHTML = messages.map(function (m) { return "<p>" + m + "</p>"; }).join("");
      warn.hidden = messages.length === 0;
    }
    form.addEventListener("input", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    render();
  });
})(typeof window !== "undefined" ? window : this);

/* Dropdown (click + hover + mobile), Excel report, PDF/print report */
(function(){
  if(typeof document==="undefined")return;
  document.querySelectorAll(".dropdown").forEach(function(dd){
    var btn=dd.querySelector(".drop-btn");
    btn.addEventListener("click",function(){
      var open=dd.classList.toggle("open");
      btn.setAttribute("aria-expanded",open?"true":"false");
    });
    document.addEventListener("click",function(e){if(!dd.contains(e.target)){dd.classList.remove("open");btn.setAttribute("aria-expanded","false");}});
    dd.addEventListener("keydown",function(e){if(e.key==="Escape"){dd.classList.remove("open");btn.setAttribute("aria-expanded","false");btn.focus();}});
  });

  var names={general:"Salary sacrifice",pension:"Pension salary sacrifice",ev:"Electric car salary sacrifice",
    nhs:"NHS salary sacrifice",cycle:"Cycle to Work",childcare:"Childcare salary sacrifice"};
  function cleanLabel(label,input){
    var clone=label.cloneNode(true);
    clone.querySelectorAll("input,select,textarea,.hint").forEach(function(el){el.remove();});
    return clone.textContent.replace(/\s+/g," ").replace(/\s*\((?:£|%)\)\s*$/,"").trim();
  }
  function unitFor(label,input){
    if(/\(£\)/.test(label.textContent))return "£";
    if(/\(%\)/.test(label.textContent))return "%";
    if(input.name==="hours")return "hours/week";
    if(input.name==="months")return "months";
    if(input.name==="children")return "children";
    return "";
  }
  function collectReport(){
    var form=document.querySelector("form[data-calc]");
    var type=form?form.getAttribute("data-calc"):"general";
    var now=new Date();
    var inputs=[];
    if(form)form.querySelectorAll("label").forEach(function(label){
      var input=label.querySelector("input,select,textarea");
      if(!input||!input.name)return;
      inputs.push({label:cleanLabel(label,input),value:parseFloat(input.value)||0,unit:unitFor(label,input)});
    });
    var results=[];
    document.querySelectorAll(".results-table tr").forEach(function(tr){
      var th=tr.querySelector("th"),td=tr.querySelector("td");
      if(!th||!td)return;
      results.push({label:th.textContent.replace(/\s+/g," ").trim(),
        value:parseFloat(td.textContent.replace(/[^0-9.\-]/g,""))||0,
        strong:tr.classList.contains("strong")});
    });
    var warnings=[];
    document.querySelectorAll(".calc-warning p").forEach(function(p){
      var text=p.textContent.replace(/\s+/g," ").trim();if(text)warnings.push(text);
    });
    var h1=document.querySelector("h1");
    return {
      title:h1?h1.textContent.replace(/\s+/g," ").trim():document.title,
      calculator:names[type]||"Salary sacrifice",
      generatedLabel:now.toLocaleString("en-GB",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"}),
      generatedIso:now.toISOString(),
      source:window.location.href,
      inputs:inputs,results:results,warnings:warnings,
      fileBase:(window.SalaryReport?window.SalaryReport.slug(names[type]||"salary-sacrifice"):"salary-sacrifice")+
        "-report-"+now.toISOString().slice(0,10)
    };
  }
  function setStatus(text){var st=document.querySelector(".export-status");if(st)st.textContent=text;}

  document.querySelectorAll("[data-export-xlsx],[data-export-csv]").forEach(function(btn){
    btn.addEventListener("click",function(){
      if(!window.SalaryReport){setStatus("Excel report could not be created. Please refresh and try again.");return;}
      try{
        var report=collectReport();
        var bytes=window.SalaryReport.buildExcelReport(report);
        var blob=new Blob([bytes],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
        var url=URL.createObjectURL(blob),a=document.createElement("a");
        a.href=url;a.download=report.fileBase+".xlsx";document.body.appendChild(a);a.click();a.remove();
        setTimeout(function(){URL.revokeObjectURL(url);},1000);
        setStatus("Excel report download started. Check your downloads folder.");
      }catch(e){setStatus("Excel report could not be created. Please check your inputs and try again.");}
    });
  });

  document.querySelectorAll("[data-print]").forEach(function(btn){
    btn.addEventListener("click",function(){
      if(!window.SalaryReport){window.print();return;}
      var report=collectReport();
      var holder=document.getElementById("print-report");
      if(!holder){holder=document.createElement("section");holder.id="print-report";document.body.appendChild(holder);}
      holder.innerHTML=window.SalaryReport.buildPdfReportHtml(report);
      var oldTitle=document.title;
      document.title=report.fileBase;
      document.body.classList.add("printing-report");
      setStatus("PDF report ready — choose “Save as PDF” in the print window.");
      var cleaned=false;
      function cleanup(){
        if(cleaned)return;cleaned=true;
        document.body.classList.remove("printing-report");
        document.title=oldTitle;
        window.removeEventListener("afterprint",cleanup);
      }
      window.addEventListener("afterprint",cleanup);
      setTimeout(function(){window.print();setTimeout(cleanup,1500);},50);
    });
  });
})();

/* Homepage hero card (Variation 4): live summary, synced with detailed calculator */
(function(){
  if(typeof document==="undefined"||!window.SalarySacrifice)return;
  var sal=document.getElementById("hero-salary"),mon=document.getElementById("hero-monthly");
  if(!sal||!mon)return;
  var tax=document.getElementById("hero-tax"),ni=document.getElementById("hero-ni"),tot=document.getElementById("hero-total");
  function num(el){return parseFloat(String(el.value).replace(/[^0-9.]/g,""))||0;}
  function fmt(n){var r=Math.round(n);return "£"+(Math.abs(n-r)<0.005?r.toLocaleString("en-GB"):n.toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2}));}
  var detail=document.querySelector('form[data-calc="general"]');
  function render(sync){
    var r=window.SalarySacrifice.core(num(sal),num(mon)*12);
    tax.textContent=fmt(r.taxSaved);ni.textContent=fmt(r.niSaved);tot.textContent=fmt(r.taxSaved+r.niSaved);
    if(sync&&detail){
      detail.elements["salary"].value=num(sal);
      detail.elements["sacrifice"].value=num(mon)*12;
      detail.dispatchEvent(new Event("input",{bubbles:true}));
    }
  }
  sal.addEventListener("input",function(){render(true);});
  mon.addEventListener("input",function(){render(true);});
  if(detail){detail.addEventListener("input",function(){
    if(document.activeElement===sal||document.activeElement===mon)return;
    sal.value="£"+(parseFloat(detail.elements["salary"].value)||0).toLocaleString("en-GB");
    mon.value="£"+Math.round((parseFloat(detail.elements["sacrifice"].value)||0)/12).toLocaleString("en-GB");
    render(false);
  });}
  var btn=document.getElementById("hero-calc-btn");
  if(btn)btn.addEventListener("click",function(){render(true);
    var t=document.getElementById("calculator");if(t)t.scrollIntoView({behavior:"smooth",block:"start"});});
  render(false);
})();

/* Cookie consent banner: no tracking cookies; stores only the dismissal choice */
(function(){
  if(typeof document==="undefined")return;
  try{if(window.localStorage.getItem("cookie-consent"))return;}catch(e){}
  var link=document.querySelector('a[href$="cookie-policy/"]');
  var href=link?link.getAttribute("href"):"cookie-policy/";
  var bar=document.createElement("div");
  bar.className="cookie-banner";bar.setAttribute("role","region");bar.setAttribute("aria-label","Cookie notice");
  bar.innerHTML='<p>We set no tracking or advertising cookies. We only remember that you closed this notice. <a href="'+href+'">Cookie policy</a></p><div class="cookie-btns"><button type="button" class="cookie-reject">Reject non-essential</button><button type="button" class="cookie-accept">Accept</button></div>';
  document.body.appendChild(bar);
  function choose(v){try{window.localStorage.setItem("cookie-consent",v);}catch(e){}bar.remove();}
  bar.querySelector(".cookie-accept").addEventListener("click",function(){choose("accepted");});
  bar.querySelector(".cookie-reject").addEventListener("click",function(){choose("rejected");});
})();
