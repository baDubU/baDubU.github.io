// Donate form: preset amount or typed "Other", one-time or monthly. Placeholder until a payment provider is chosen.
(function () {
  var f = document.getElementById("donate-form"); if (!f) return;
  var other = document.getElementById("d-other"), btn = document.getElementById("d-submit"),
      status = document.getElementById("d-status"), box = other.parentNode;
  var MIN = 1, MAX = 10000;

  function freq() { return f.querySelector('input[name="freq"]:checked').value; }
  function preset() { var r = f.querySelector('input[name="amount"]:checked'); return r ? r.value : null; }
  function amount() {
    var t = other.value.replace(/[$,\s]/g, "");
    if (t) return /^\d+(\.\d{1,2})?$/.test(t) ? parseFloat(t) : NaN;
    return preset() ? parseFloat(preset()) : NaN;
  }
  function money(n) { return "$" + (n % 1 ? n.toFixed(2) : String(n)); }
  function update() {
    var a = amount(), ok = a >= MIN && a <= MAX;
    btn.textContent = ok ? "Donate " + money(a) + (freq() === "monthly" ? " monthly" : " one-time") : "Donate";
    box.classList.toggle("invalid", !!other.value && !ok);
    status.textContent = ""; status.className = "form-status";
  }

  other.addEventListener("input", function () {
    if (other.value) f.querySelectorAll('input[name="amount"]').forEach(function (r) { r.checked = false; });
    update();
  });
  f.addEventListener("change", function (e) {
    if (e.target.name === "amount") other.value = "";
    update();
  });
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var a = amount();
    if (!(a >= MIN && a <= MAX)) {
      status.className = "form-status error";
      status.textContent = "Please choose an amount, or type one between $1 and $10,000.";
      other.focus(); return;
    }
    // TODO(X-15): hand { amount: a, frequency: freq() } to the chosen provider's checkout.
    status.className = "form-status ok";
    status.textContent = "Demo only: online giving isn't connected yet. Thank you for wanting to help!";
  });
  update();
})();
