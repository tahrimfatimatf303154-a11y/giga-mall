const nextParam = new URLSearchParams(location.search).get("next");
const safeNext = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : null;
const destination = user => safeNext || (user.role === "admin" ? "/admin.html" : "/dashboard.html");

if (Auth.token() && Auth.user()) location.href = destination(Auth.user());

const loginForm = document.getElementById("loginForm");
const regForm = document.getElementById("regForm");

document.querySelectorAll("[data-tab]").forEach(btn =>
  btn.addEventListener("click", () => {
    const isLogin = btn.dataset.tab === "login";
    loginForm.hidden = !isLogin;
    regForm.hidden = isLogin;
    document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("light", b !== btn));
  })
);

async function submit(path, body) {
  try {
    const data = await api(path, { method: "POST", body });
    Auth.save(data.token, data.user);
    location.href = destination(data.user);
  } catch (e) {
    toast(e.message, "err");
  }
}

loginForm.addEventListener("submit", e => {
  e.preventDefault();
  submit("/auth/login", { email: document.getElementById("lEmail").value, password: document.getElementById("lPassword").value });
});

regForm.addEventListener("submit", e => {
  e.preventDefault();
  submit("/auth/register", {
    name: document.getElementById("rName").value,
    email: document.getElementById("rEmail").value,
    password: document.getElementById("rPassword").value
  });
});