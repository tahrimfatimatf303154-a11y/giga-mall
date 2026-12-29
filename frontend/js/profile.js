const $ = id => document.getElementById(id);

if (!Auth.token()) {
  location.href = "/login.html?next=/profile.html";
} else {
  api("/auth/me").then(u => {
    $("name").value = u.name;
    $("email").value = u.email;
    $("phone").value = u.phone || "";
    $("city").value = u.city || "";
    $("address").value = u.address || "";
  }).catch(e => toast(e.message, "err"));

  $("pForm").onsubmit = async e => {
    e.preventDefault();
    try {
      const u = await api("/auth/profile", {
        method: "PUT",
        body: { name: $("name").value, phone: $("phone").value, city: $("city").value, address: $("address").value }
      });
      Auth.save(Auth.token(), u);
      renderNavbar();
      toast("Profile saved ✅");
    } catch (err) {
      toast(err.message, "err");
    }
  };

  $("wForm").onsubmit = async e => {
    e.preventDefault();
    try {
      await api("/auth/password", { method: "PUT", body: { currentPassword: $("oldPw").value, newPassword: $("newPw").value } });
      toast("Password changed ✅");
      e.target.reset();
    } catch (err) {
      toast(err.message, "err");
    }
  };
}