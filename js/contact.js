/**
 * Contact Page Validation, Local Inquiry Storage & Netlify Forms Support
 */
(function (global) {
  "use strict";

  const S = global.DhayalanStorage;
  const UI = global.DhayalanUI;

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const statusBox = document.getElementById("contact-form-status");

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameEl = document.getElementById("contact-name");
      const emailEl = document.getElementById("contact-email");
      const msgEl = document.getElementById("contact-message");

      const nameValid = nameEl.value.trim().length >= 2;
      const emailValid = S.isValidEmail(emailEl.value);
      const msgValid = msgEl.value.trim().length >= 5;

      nameEl.classList.toggle("is-invalid", !nameValid);
      emailEl.classList.toggle("is-invalid", !emailValid);
      msgEl.classList.toggle("is-invalid", !msgValid);

      if (!nameValid || !emailValid || !msgValid) {
        UI.showToast("Please complete all required fields properly.", "error");
        return;
      }

      const payload = {
        name: nameEl.value.trim(),
        email: emailEl.value.trim(),
        message: msgEl.value.trim()
      };

      S.addInquiry(payload);
      S.addEmail(payload.email, "Contact Form");

      const sendNetlify = () => {
        if (global.location.protocol !== "http:" && global.location.protocol !== "https:") {
          return Promise.resolve({ hosted: false });
        }
        const formData = new FormData(form);
        return fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(formData).toString()
        })
          .then((res) => ({ hosted: res.ok }))
          .catch(() => ({ hosted: false }));
      };

      sendNetlify().then(({ hosted }) => {
        if (statusBox) {
          statusBox.className = "alert alert-success mt-3 rounded-3";
          statusBox.innerHTML = hosted
            ? `<i class="bi bi-check-circle-fill me-1"></i> Thank you, <strong>${S.escapeHtml(
                payload.name
              )}</strong>! Your message was submitted via Netlify Forms and saved in your browser inquiry log.`
            : `<i class="bi bi-check-circle-fill me-1"></i> Thank you, <strong>${S.escapeHtml(
                payload.name
              )}</strong>! Your inquiry has been saved locally in this browser. When deployed on Netlify, this form also delivers submissions to your Netlify Forms inbox.`;
          statusBox.classList.remove("d-none");
        }
        UI.showToast("Message saved successfully!", "success");
        form.reset();
      });
    });
  });
})(window);
