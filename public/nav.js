const navToggleEl = document.getElementById("nav-toggle");
const mobileNavEl = document.getElementById("mobile-nav");

function closeMobileNav() {
  if (!navToggleEl || !mobileNavEl) return;
  mobileNavEl.classList.remove("open");
  navToggleEl.classList.remove("open");
  navToggleEl.setAttribute("aria-expanded", "false");
}

function openMobileNav() {
  if (!navToggleEl || !mobileNavEl) return;
  mobileNavEl.classList.add("open");
  navToggleEl.classList.add("open");
  navToggleEl.setAttribute("aria-expanded", "true");
}

if (navToggleEl && mobileNavEl) {
  navToggleEl.addEventListener("click", () => {
    if (mobileNavEl.classList.contains("open")) {
      closeMobileNav();
    } else {
      openMobileNav();
    }
  });

  mobileNavEl.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", closeMobileNav);
  });
}

// Contact tooltip: click-to-toggle so it also works on touch devices,
// in addition to the existing :hover behavior on desktop.
const contactBtnEl = document.querySelector(".contact-btn");
const contactWrapperEl = document.querySelector(".contact-wrapper");

function closeContactTooltip() {
  if (!contactWrapperEl || !contactBtnEl) return;
  contactWrapperEl.classList.remove("open");
  contactBtnEl.setAttribute("aria-expanded", "false");
}

if (contactBtnEl && contactWrapperEl) {
  contactBtnEl.addEventListener("click", event => {
    event.stopPropagation();
    const isOpen = contactWrapperEl.classList.toggle("open");
    contactBtnEl.setAttribute("aria-expanded", String(isOpen));
  });
}

document.addEventListener("click", event => {
  if (
    mobileNavEl &&
    mobileNavEl.classList.contains("open") &&
    !mobileNavEl.contains(event.target) &&
    event.target !== navToggleEl &&
    !navToggleEl?.contains(event.target)
  ) {
    closeMobileNav();
  }

  if (
    contactWrapperEl &&
    contactWrapperEl.classList.contains("open") &&
    !contactWrapperEl.contains(event.target)
  ) {
    closeContactTooltip();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeMobileNav();
    closeContactTooltip();
  }
});
