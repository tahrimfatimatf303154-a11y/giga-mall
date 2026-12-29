settingsReady.then(s => {
  document.getElementById("info").innerHTML = `
    <h3>Our Details</h3><br>
    ${s.address ? `<p>📍 ${esc(s.address)}</p><br>` : ""}
    ${s.phone ? `<p>📞 ${esc(s.phone)}</p><br>` : ""}
    ${s.email ? `<p>✉️ ${esc(s.email)}</p><br>` : ""}
    <p>🕘 Open every day, 10 AM to 10 PM</p>`;
});

document.getElementById("form").addEventListener("submit", async e => {
  e.preventDefault();
  const g = id => document.getElementById(id).value;
  try {
    const r = await api("/messages", {
      method: "POST",
      body: { name: g("name"), email: g("email"), phone: g("phone"), subject: g("subject"), text: g("text") }
    });
    toast(r.message);
    e.target.reset();
  } catch (err) {
    toast(err.message, "err");
  }
});