const SALON_GMAIL = "rwasokanicole8@gmail.com";
const SALON_WHATSAPP = "918437134259";

function escapeIcsText(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatLocalIcsDateTime(dateStr, timeStr, addHours = 0) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hours, minutes] = timeStr.split(":").map(Number);
  const dt = new Date(year, month - 1, day, hours + addHours, minutes, 0);

  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${dt.getFullYear()}` +
    `${pad(dt.getMonth() + 1)}` +
    `${pad(dt.getDate())}T` +
    `${pad(dt.getHours())}` +
    `${pad(dt.getMinutes())}` +
    `${pad(dt.getSeconds())}`
  );
}

function buildGoogleCalendarLink({ name, contact, service, date, time, inspoStatus }) {
  const dtStart = formatLocalIcsDateTime(date, time, 0);
  const dtEnd = formatLocalIcsDateTime(date, time, 1);
  const title = `Nicky NailBox: ${name} (${service})`;
  const details = [
    `Client: ${name}`,
    `Phone / IG: ${contact}`,
    `Service: ${service}`,
    `Inspo Photo: ${inspoStatus}`
  ].join("\n");

  return (
    `https://calendar.google.com/calendar/render?action=TEMPLATE` +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${dtStart}/${dtEnd}` +
    `&location=${encodeURIComponent("Hyde Park Pg, Room 9")}` +
    `&details=${encodeURIComponent(details)}`
  );
}

function downloadCalendarReminder({ name, contact, service, date, time, inspoStatus }) {
  const dtStart = formatLocalIcsDateTime(date, time, 0);
  const dtEnd = formatLocalIcsDateTime(date, time, 1);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const summary = `Nicky NailBox: ${service}`;
  const description = [
    `Client: ${name}`,
    `Phone / IG: ${contact}`,
    `Service: ${service}`,
    `Inspo Photo: ${inspoStatus}`,
    `Salon Contact: 8437134259 | ${SALON_GMAIL}`
  ].join("\n");

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nicky NailBox//Appointment Reminder//EN",
    "BEGIN:VEVENT",
    `UID:nickynailbox-${Date.now()}@local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText("Hyde Park Pg, Room 9")}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Nail Appointment in 1 hour at Nicky NailBox",
    "TRIGGER:-PT60M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nicky-nailbox-${date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getBookingData() {
  const inspoInput = document.getElementById("inspo-file");
  const hasFile = inspoInput && inspoInput.files && inspoInput.files.length > 0;
  const inspoStatus = hasFile
    ? `Client selected "${inspoInput.files[0].name}" (attaching photo in chat/email)`
    : "No inspo picture uploaded";

  return {
    name: document.getElementById("client-name").value.trim(),
    contact: document.getElementById("client-phone").value.trim(),
    service: document.getElementById("service-select").value,
    date: document.getElementById("appt-date").value,
    time: document.getElementById("appt-time").value,
    inspoStatus,
    hasFile
  };
}

function buildBookingMessage(data) {
  const gcalUrl = buildGoogleCalendarLink(data);
  return [
    `Hi Nicky NailBox,`,
    ``,
    `I would like to book an appointment at Hyde Park Pg, Room 9:`,
    ``,
    `Name: ${data.name}`,
    `Phone / Instagram: ${data.contact}`,
    `Service: ${data.service}`,
    `Preferred Date: ${data.date}`,
    `Preferred Time: ${data.time}`,
    `Inspo Pic: ${data.inspoStatus}`,
    ``,
    `Save to Google Calendar (1-hr reminder):`,
    `${gcalUrl}`,
    ``,
    `Thank you!`
  ].join("\n");
}

document.addEventListener("DOMContentLoaded", () => {
  // 1. Copy Salon Address
  const copyAddressBtn = document.getElementById("copy-address-btn");
  const salonAddressEl = document.getElementById("salon-address");

  if (copyAddressBtn && salonAddressEl) {
    copyAddressBtn.addEventListener("click", async () => {
      const addressText = salonAddressEl.textContent.trim();
      try {
        await navigator.clipboard.writeText(addressText);
        copyAddressBtn.textContent = "Copied!";
        setTimeout(() => {
          copyAddressBtn.textContent = "Copy Address";
        }, 2000);
      } catch {
        copyAddressBtn.textContent = "Hyde Park Pg, Room 9";
      }
    });
  }

  // 2. Prevent past dates
  const dateInput = document.getElementById("appt-date");
  if (dateInput) {
    dateInput.min = new Date().toISOString().split("T")[0];
  }

  // 3. Automatic image extension & folder fallback so your 10 work photos load reliably
  document.querySelectorAll(".gallery-item img").forEach((img) => {
    const fallbacks = (img.dataset.fallbacks || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    let idx = 0;

    img.addEventListener("error", () => {
      if (idx < fallbacks.length) {
        img.src = fallbacks[idx++];
      }
    });
  });

  // 4. Inspo Photo Picker & Thumbnail Preview
  const inspoFileInput = document.getElementById("inspo-file");
  const inspoPlaceholder = document.getElementById("inspo-placeholder");
  const inspoPreviewWrap = document.getElementById("inspo-preview-wrap");
  const inspoPreviewImg = document.getElementById("inspo-preview-img");
  const inspoFileName = document.getElementById("inspo-file-name");
  const removeInspoBtn = document.getElementById("remove-inspo-btn");

  if (inspoFileInput) {
    inspoFileInput.addEventListener("change", () => {
      const file = inspoFileInput.files && inspoFileInput.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        inspoPreviewImg.src = e.target.result;
        inspoFileName.textContent = file.name;
        inspoPlaceholder.classList.add("hidden");
        inspoPreviewWrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });
  }

  if (removeInspoBtn) {
    removeInspoBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      inspoFileInput.value = "";
      inspoPreviewImg.src = "";
      inspoPreviewWrap.classList.add("hidden");
      inspoPlaceholder.classList.remove("hidden");
    });
  }

  // 5. Lightbox Click-to-Zoom for Our Work
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");

  document.querySelectorAll(".gallery-item").forEach((item) => {
    item.addEventListener("click", () => {
      const img = item.querySelector("img");
      const caption = item.querySelector("figcaption");
      lightboxImg.src = img.currentSrc || img.src;
      lightboxCaption.textContent = caption ? caption.textContent : "";
      lightbox.classList.remove("hidden");
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", () => lightbox.classList.add("hidden"));
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) lightbox.classList.add("hidden");
    });
  }

  // 6. Booking Form -> WhatsApp or Gmail + Calendar Reminder
  const bookingForm = document.getElementById("booking-form");
  const whatsappBtn = document.getElementById("whatsapp-booking-btn");
  const confirmationBox = document.getElementById("booking-confirmation");

  function handleBookingChannel(channel) {
    if (!bookingForm.reportValidity()) return;

    const bookingData = getBookingData();
    const messageBody = buildBookingMessage(bookingData);
    const subject = `Nail Appointment Request - ${bookingData.name} (${bookingData.date})`;

    const gmailUrl =
      `https://mail.google.com/mail/?view=cm&fs=1` +
      `&to=${encodeURIComponent(SALON_GMAIL)}` +
      `&su=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(messageBody)}`;

    const whatsappUrl = `https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent(messageBody)}`;

    const attachReminder = bookingData.hasFile
      ? `<br /><strong>Tip:</strong> Tap the paperclip/attach icon in ${channel === "whatsapp" ? "WhatsApp" : "Gmail"} to send your selected inspo photo!`
      : "";

    confirmationBox.innerHTML = `
      <strong>Booking summary ready for ${bookingData.name}!</strong><br />
      Service: ${bookingData.service} on <strong>${bookingData.date}</strong> at <strong>${bookingData.time}</strong>.${attachReminder}<br />
      <a href="${whatsappUrl}" target="_blank" rel="noopener">Open in WhatsApp</a> •
      <a href="${gmailUrl}" target="_blank" rel="noopener">Open in Gmail</a><br />
      <button type="button" id="download-ics-btn" class="btn-secondary">Download 1-Hr Calendar Reminder (.ics)</button>
    `;
    confirmationBox.classList.remove("hidden");

    const icsBtn = document.getElementById("download-ics-btn");
    if (icsBtn) {
      icsBtn.addEventListener("click", () => downloadCalendarReminder(bookingData));
    }

    window.open(channel === "whatsapp" ? whatsappUrl : gmailUrl, "_blank", "noopener");
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleBookingChannel("gmail");
    });
  }

  if (whatsappBtn) {
    whatsappBtn.addEventListener("click", () => handleBookingChannel("whatsapp"));
  }
});