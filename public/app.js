
// ULTRON - Frontend V1

// MOBILE MENU

const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.getElementById("nav-menu");

menuToggle.setAttribute("aria-expanded", "false");

menuToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.textContent = isOpen ? "✕" : "☰";
});

document.querySelectorAll("#nav-menu a").forEach(link => {
    link.addEventListener("click", () => {
        navMenu.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.textContent = "☰";
    });
});





// ANIMATED PARTICLES

const canvas = document.getElementById("particles");
const ctx = canvas.getContext("2d");

const colors = [
    "#00d9ff",
    "#a855f7",
    "#ff0080",
    "#ff7900",
    "#00ff9d"
];

let particles = [];

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    createParticles();

    if (reducedMotion.matches) {
        drawParticles();
    }
}

function createParticles() {
    particles = [];

    const count = window.innerWidth < 600 ? 35 : 80;

    for (let i = 0; i < count; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2 + 0.5,
            speedX: (Math.random() - 0.5) * 0.5,
            speedY: (Math.random() - 0.5) * 0.5,
            color: colors[
                Math.floor(Math.random() * colors.length)
            ]
        });
    }
}

function drawParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        ctx.fill();
    });

    ctx.shadowBlur = 0;
}

function animateParticles() {
    drawParticles();

    particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;

        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
    });

    requestAnimationFrame(animateParticles);
}

window.addEventListener("resize", resizeCanvas);

resizeCanvas();

if (!reducedMotion.matches) {
    animateParticles();
}


// ULTRON SYSTEM STATUS

console.log("ULTRON V1 Frontend Initialized");
console.log("System Mode: DEMO");

// =================================
// ULTRON V2 - AUTHENTICATION PREVIEW
// =================================

const registerModal = document.getElementById("register-modal");
const loginModal = document.getElementById("login-modal");

const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");

// OPEN REGISTRATION

document.getElementById("register-btn")
    .addEventListener("click", () => {
        registerModal.showModal();
    });


// OPEN LOGIN

document.getElementById("login-btn")
    .addEventListener("click", () => {
        loginModal.showModal();
    });


// CLOSE MODALS

document.querySelectorAll(".close-modal").forEach(button => {
    button.addEventListener("click", () => {
        button.closest("dialog").close();
    });
});


// SWITCH BETWEEN FORMS

document.getElementById("switch-login")
    .addEventListener("click", () => {
        registerModal.close();
        loginModal.showModal();
    });

document.getElementById("switch-register")
    .addEventListener("click", () => {
        loginModal.close();
        registerModal.showModal();
    });


// PASSWORD SHOW / HIDE

document.querySelectorAll(".toggle-password")
    .forEach(button => {
        button.addEventListener("click", () => {
            const input = button.parentElement
                .querySelector("input");

            const isHidden = input.type === "password";

            input.type = isHidden ? "text" : "password";
            button.textContent = isHidden ? "Hide" : "Show";
        });
    });


// PASSWORD STRENGTH INDICATOR

const registerPassword =
    document.getElementById("register-password");

const strengthFill =
    document.getElementById("strength-fill");

const strengthText =
    document.getElementById("strength-text");

function updatePasswordStrength() {
    const password = registerPassword.value;

    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const levels = [
        { text: "", color: "transparent" },
        { text: "Very Weak", color: "#ff3344" },
        { text: "Weak", color: "#ff7900" },
        { text: "Medium", color: "#ffcc00" },
        { text: "Strong", color: "#00d9ff" },
        { text: "Very Strong", color: "#00ff9d" }
    ];

    if (!password) score = 0;

    strengthFill.style.width = `${score * 20}%`;
    strengthFill.style.background = levels[score].color;

    strengthText.textContent = levels[score].text;
    strengthText.style.color = levels[score].color;
}

registerPassword.addEventListener(
    "input",
    updatePasswordStrength
);


// REFERRAL AUTO-FILL PREVIEW

const urlParams = new URLSearchParams(
    window.location.search
);

const referralCode = urlParams.get("ref");

if (referralCode) {
    document.getElementById("referral-id").value =
        referralCode.trim().toUpperCase();
}

// REGISTRATION SUCCESS MODAL

const registrationSuccessModal =
    document.getElementById("registration-success-modal");

const successPassword =
    document.getElementById("success-password");

const successMemberId =
    document.getElementById("success-member-id");

const toggleSuccessPassword =
    document.getElementById("toggle-success-password");

function showRegistrationSuccess(member, password) {

    document.getElementById("success-full-name").value =
        member.full_name;

    successMemberId.value = member.member_id;

    successPassword.value = password;
    successPassword.type = "password";

    toggleSuccessPassword.textContent = "Show";

    document.getElementById("success-account-status").value =
        member.status;

    registerForm.reset();
    updatePasswordStrength();

    registerModal.close();

    registrationSuccessModal.showModal();
}

// SHOW / HIDE PASSWORD

toggleSuccessPassword.addEventListener("click", () => {

    const hidden = successPassword.type === "password";

    successPassword.type = hidden ? "text" : "password";

    toggleSuccessPassword.textContent =
        hidden ? "Hide" : "Show";

});

// COPY CREDENTIALS

async function copyRegistrationValue(value) {

    try {

        await navigator.clipboard.writeText(value);

        alert("Copied successfully.");

    } catch {

        alert("Unable to copy. Please copy manually.");

    }

}

document.getElementById("copy-success-member-id")
    .addEventListener("click", () => {

        copyRegistrationValue(successMemberId.value);

    });

document.getElementById("copy-success-password")
    .addEventListener("click", () => {

        copyRegistrationValue(successPassword.value);

    });

// CLEAR SUCCESS INFORMATION

function clearRegistrationSuccess() {

    document.getElementById("success-full-name").value = "";

    successMemberId.value = "";

    successPassword.value = "";
    successPassword.type = "password";

    toggleSuccessPassword.textContent = "Show";

    document.getElementById("success-account-status").value = "";

}

registrationSuccessModal.addEventListener(
    "close",
    clearRegistrationSuccess
);

// LOGIN NOW BUTTON

document.getElementById("success-login-button")
    .addEventListener("click", () => {

        const memberId = successMemberId.value;

        clearRegistrationSuccess();

        registrationSuccessModal.close();

        loginForm.reset();

        document.getElementById("login-member-id").value =
            memberId;

        loginModal.showModal();

    });

// REGISTRATION FORM PREVIEW

// TEST ACCOUNT REGISTRATION

registerForm.addEventListener("submit", async event => {

    event.preventDefault();

    const password = registerPassword.value;

    const confirmPassword =
        document.getElementById("confirm-password").value;

    if (password.length < 8) {
        alert("Password must contain at least 8 characters.");
        return;
    }

    if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    const submitButton =
        registerForm.querySelector('button[type="submit"]');

    if (submitButton) {
        submitButton.disabled = true;
    }

    try {

        const response = await fetch("/api/auth/register/test", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({

                  referral_id: document
                      .getElementById("referral-id")
                 .value.trim().toUpperCase(),

                 full_name: document
                    .getElementById("full-name").value.trim(),

                mobile: document
                    .getElementById("mobile").value.trim(),

                email: document
                    .getElementById("email").value.trim(),

                country: document
                    .getElementById("country").value,

                password: password,

                confirm_password: confirmPassword

            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Registration failed.");
            return;
        }

        showRegistrationSuccess(data.member, password);

    } catch (error) {

        alert("Unable to connect to the server.");

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
        }

    }

});

let memberAccessToken = null;
let authenticatedMember = null;
let memberSessionTimer = null;

// MEMBER LOGIN API TEST

loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const memberId = document
        .getElementById("login-member-id")
        .value.trim().toUpperCase();

    const password = document
        .getElementById("login-password").value;

    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    if (submitButton) {
        submitButton.disabled = true;
    }

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                member_id: memberId,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Login failed");
            return;
        }

        const profileResponse = await fetch("/api/auth/me", {
    method: "GET",
    headers: {
        Authorization: `Bearer ${data.access_token}`
    },
    cache: "no-store"
});

const profileData = await profileResponse.json();

if (!profileResponse.ok || !profileData.success) {
    alert("Member verification failed.");
    return;
}

memberAccessToken = data.access_token;
authenticatedMember = profileData.member;

clearTimeout(memberSessionTimer);

const expiresIn = (Number(data.expires_at) * 1000) - Date.now();

if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    closeMemberDashboard();
    alert("Invalid or expired session.");
    return;
}

memberSessionTimer = setTimeout(() => {
    closeMemberDashboard();
    alert("Your session has expired. Please login again.");
}, expiresIn);

alert(
    "Member verified successfully.\n\n" +
    "Member ID: " + profileData.member.member_id + "\n" +
    "Name: " + profileData.member.full_name + "\n" +
    "Status: " + profileData.member.status
);

        loginForm.reset();
        loginModal.close();

        openMemberDashboard();

    } catch (error) {
        alert("Unable to connect to the server.");

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
        }
    }
});



// FORGOT PASSWORD PREVIEW

document.getElementById("forgot-password")
    .addEventListener("click", () => {
        alert(
            "Password recovery will be available " +
            "after backend integration."
        );
    });

console.log("ULTRON V2 Authentication Preview Ready");

// =====================================
// ULTRON V2.1 - INTERACTIVE EFFECTS
// =====================================

const infinityVisual =
    document.querySelector(".infinity-visual");

const heroSection =
    document.querySelector(".hero");

const desktopPointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
);


// 3D MOUSE TRACKING

if (heroSection && infinityVisual) {

    heroSection.addEventListener("pointermove", event => {

        if (!desktopPointer.matches ||
            reducedMotion.matches) return;

        const rect =
            heroSection.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const rotateY =
            (x / rect.width - 0.5) * 20;

        const rotateX =
            (0.5 - y / rect.height) * 20;

        infinityVisual.style.transform =
            `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

        heroSection.style.setProperty(
            "--mouse-x", `${x}px`
        );

        heroSection.style.setProperty(
            "--mouse-y", `${y}px`
        );

    });

    heroSection.addEventListener("pointerleave", () => {

        infinityVisual.style.transform =
            "rotateX(0deg) rotateY(0deg)";

        heroSection.style.setProperty(
            "--mouse-x", "50%"
        );

        heroSection.style.setProperty(
            "--mouse-y", "50%"
        );

    });

}


// SCROLL REVEAL ANIMATION

const revealElements = document.querySelectorAll(
    ".about h2, .about p, .features h2, .feature-card"
);

if ("IntersectionObserver" in window &&
    !reducedMotion.matches) {

    const revealObserver = new IntersectionObserver(
        entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add(
                        "reveal-visible"
                    );

                    revealObserver.unobserve(entry.target);

                }

            });

        },
        { threshold: 0.12 }
    );

    revealElements.forEach(element => {

        element.classList.add("reveal-pending");

        revealObserver.observe(element);

    });

}


// FEATURE CARD MOUSE LIGHT

document.querySelectorAll(".feature-card")
    .forEach(card => {

        card.addEventListener("pointermove", event => {

            if (!desktopPointer.matches ||
                reducedMotion.matches) return;

            const rect = card.getBoundingClientRect();

            card.style.setProperty(
                "--card-x",
                `${event.clientX - rect.left}px`
            );

            card.style.setProperty(
                "--card-y",
                `${event.clientY - rect.top}px`
            );

        });

    });


// PREMIUM NAVIGATION EFFECT

const premiumNavbar =
    document.querySelector(".navbar");

function updateNavbar() {

    premiumNavbar.classList.toggle(
        "scrolled",
        window.scrollY > 30
    );

}

window.addEventListener(
    "scroll",
    updateNavbar,
    { passive: true }
);

updateNavbar();

console.log("ULTRON Infinity Neon Edition Ready");


// =====================================
// ULTRON V3 - MEMBER DASHBOARD
// =====================================

const memberDashboard =
    document.getElementById("member-dashboard");

const dashboardSidebar =
    document.getElementById("dashboard-sidebar");

const sidebarToggle =
    document.getElementById("sidebar-toggle");

const dashboardLogout =
    document.getElementById("dashboard-logout");

const dashboardLinks =
    document.querySelectorAll(".dashboard-link[data-page]");

const landingElements = document.querySelectorAll(
    ".navbar, body > main, body > footer, .background-glow, #particles"
);

sidebarToggle.setAttribute("aria-expanded", "false");

// OPEN MEMBER DASHBOARD

// AUTHENTICATED MEMBER INFORMATION

function renderMemberInformation() {

    if (!authenticatedMember) return;

    const joiningDate = new Date(authenticatedMember.created_at);

const personalFields = {
    "profile-name": authenticatedMember.full_name,
    "profile-mobile": authenticatedMember.mobile,
    "profile-email": authenticatedMember.email,
    "profile-country": authenticatedMember.country,
    "profile-joining-date": Number.isNaN(joiningDate.getTime())
        ? "—"
        : joiningDate.toLocaleDateString("en-GB", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
};

Object.entries(personalFields).forEach(([id, value]) => {
    const element = document.getElementById(id);

    if (element) {
        element.value = value ?? "";
    }
});

    const name = authenticatedMember.full_name;
    const memberId = authenticatedMember.member_id;
    const status = authenticatedMember.status;
    const avatar = name.trim().charAt(0).toUpperCase();

    const fields = {
        "sidebar-member-name": name,
        "sidebar-member-id": memberId,
        "sidebar-member-status": status,
        "sidebar-member-avatar": avatar,

        "header-member-name": name,
        "header-member-id": memberId,
        "header-member-avatar": avatar,

        "welcome-member-name": name,

        "profile-member-name": name,
        "profile-member-id": memberId,
        "profile-member-status": status,
        "profile-member-avatar": avatar
    };

    Object.entries(fields).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    });
}

// CLEAR AUTHENTICATED MEMBER INFORMATION

function clearMemberInformation() {
    const personalFields = [
    "profile-name",
    "profile-mobile",
    "profile-email",
    "profile-country",
    "profile-joining-date"
];

personalFields.forEach(id => {
    const element = document.getElementById(id);

    if (element) {
        element.value = "";
    }
});

    const fields = [
        "sidebar-member-name",
        "sidebar-member-id",
        "sidebar-member-status",
        "header-member-name",
        "header-member-id",
        "welcome-member-name",
        "profile-member-name",
        "profile-member-id",
        "profile-member-status"
    ];

    fields.forEach(id => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = "—";
        }
    });

    const avatars = [
        "sidebar-member-avatar",
        "header-member-avatar",
        "profile-member-avatar"
    ];

    avatars.forEach(id => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = "U";
        }
    });
}

function openMemberDashboard() {

        if (!memberAccessToken || !authenticatedMember) {
        alert("Authentication required.");
        return;
    }

renderMemberInformation();

renderUltronReferralLink(authenticatedMember.member_id);

    landingElements.forEach(element => {

        element.style.display = "none";

    });

    memberDashboard.hidden = false;

    openDashboardPage("dashboard");

    loadUltronWallets();

    closeDashboardSidebar();

    window.scrollTo(0, 0);

    console.log("ULTRON Demo Dashboard Opened");

}

// CLOSE MEMBER DASHBOARD

function closeMemberDashboard() {

        memberAccessToken = null;
    authenticatedMember = null;

clearMemberInformation();

renderUltronReferralLink("");

clearUltronNetwork();

clearUltronWallets();

        clearTimeout(memberSessionTimer);
    memberSessionTimer = null;

    memberDashboard.hidden = true;

    landingElements.forEach(element => {
        element.style.removeProperty("display");
    });

    closeDashboardSidebar();

    window.scrollTo(0, 0);
}


// MOBILE SIDEBAR

function closeDashboardSidebar() {

    dashboardSidebar.classList.remove("open");

    sidebarToggle.setAttribute(
        "aria-expanded", "false"
    );

    sidebarToggle.textContent = "☰";
}

sidebarToggle.addEventListener("click", () => {

    const isOpen =
        dashboardSidebar.classList.toggle("open");

    sidebarToggle.setAttribute(
        "aria-expanded", String(isOpen)
    );

    sidebarToggle.textContent =
        isOpen ? "✕" : "☰";

});


// =====================================
// ULTRON V4 - COMPLETE PAGE NAVIGATION
// =====================================

const dashboardHome =
    document.getElementById("dashboard-home");

const dashboardPages =
    document.querySelectorAll(".dashboard-page");

const dashboardTitle =
    document.querySelector(".dashboard-topbar h3");

const portalPageTitles = {

    dashboard: "Member Dashboard",
    deposit: "Deposit",
    network: "My Network",
    income: "Income Details",
    rank: "Rank & Achievements",
    transfer: "Wallet Transfer",
    withdrawal: "Withdrawal",
    transactions: "Transaction History",
    profile: "My Profile",
    support: "Support Center"

};


// OPEN SELECTED PAGE

function openDashboardPage(page) {

    const targetPage = page === "dashboard"
        ? dashboardHome
        : document.getElementById("page-" + page);

    if (!targetPage) {

        console.error("Page not found:", page);
        return;

    }

    // HIDE DASHBOARD HOME

    dashboardHome.hidden = true;

    // HIDE ALL OTHER PAGES

    dashboardPages.forEach(section => {

        section.hidden = true;

    });

    // SHOW SELECTED PAGE

    targetPage.hidden = false;

    // UPDATE ACTIVE MENU

    dashboardLinks.forEach(link => {

        const isActive =
            link.dataset.page === page;

        link.classList.toggle("active", isActive);

        if (isActive) {

            link.setAttribute("aria-current", "page");

        } else {

            link.removeAttribute("aria-current");

        }

    });

    // UPDATE PAGE TITLE

    dashboardTitle.textContent =
        portalPageTitles[page] || "Member Dashboard";

    // CLOSE MOBILE SIDEBAR

    closeDashboardSidebar();

    // SCROLL TO TOP

    window.scrollTo({

        top: 0,
        behavior: "instant"

    });

    if (page === "transactions") {
    loadUltronTransactions();
}

if (page === "deposit") {
    loadUltronDepositHistory();
}

if (page === "network") {
    loadUltronNetwork();
}

console.log("ULTRON Page Opened:", page);

}


// SIDEBAR MENU EVENTS

dashboardLinks.forEach(link => {

    link.addEventListener("click", () => {

        openDashboardPage(link.dataset.page);

    });

});


// PREVENT DEMO FORM SUBMISSIONS

document.querySelectorAll(
    ".dashboard-page form"
).forEach(form => {

    form.addEventListener("submit", event => {

        event.preventDefault();

    });

});

console.log("ULTRON V4 Page Navigation Ready");


// CLOSE SIDEBAR ON OUTSIDE CLICK

document.addEventListener("click", event => {

    if (
        window.innerWidth <= 850 &&
        dashboardSidebar.classList.contains("open") &&
        !dashboardSidebar.contains(event.target) &&
        !sidebarToggle.contains(event.target)
    ) {
        closeDashboardSidebar();
    }

});


// ESCAPE KEY

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeDashboardSidebar();
    }

});


// LOGOUT

dashboardLogout.addEventListener("click", async () => {

    const confirmLogout =
        confirm("Do you want to logout?");

    if (!confirmLogout) return;

    if (!memberAccessToken) {
        closeMemberDashboard();
        return;
    }

    dashboardLogout.disabled = true;

    try {

        const response = await fetch("/api/auth/logout", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${memberAccessToken}`
            }
        });

        const data = await response.json();

        if (
            (response.ok && data.success) ||
            response.status === 401
        ) {

            closeMemberDashboard();

            console.log("ULTRON Secure Logout Successful");

        } else {

            alert("Secure logout failed. Please try again.");

        }

    } catch (error) {

        alert("Unable to connect to the server. Please try again.");

    } finally {

        dashboardLogout.disabled = false;

    }

});

console.log("ULTRON V3 Member Dashboard Ready");

// =====================================
// ULTRON V5 - DEMO ADMIN ACCESS
// =====================================

const adminLoginModal =
    document.getElementById("admin-login-modal");

const adminLoginForm =
    document.getElementById("admin-login-form");


// OPEN ADMIN LOGIN

function openAdminLogin() {

    adminLoginForm.reset();

    adminLoginModal.showModal();

    console.log("ULTRON Admin Login Preview Opened");

}


// CHECK DEMO ADMIN URL

const adminAccessParams =
    new URLSearchParams(window.location.search);

if (adminAccessParams.get("admin") === "demo") {

    openAdminLogin();

}

// ADMIN LOGIN AUTHENTICATION

let adminAccessToken = null;
let authenticatedAdmin = null;
let adminSessionTimer = null;

adminLoginForm.addEventListener("submit", async event => {

    event.preventDefault();

    const adminId = document
        .getElementById("admin-login-id")
        .value.trim().toUpperCase();

    const password = document
        .getElementById("admin-login-password")
        .value;

    const submitButton = adminLoginForm
        .querySelector('button[type="submit"]');

    if (submitButton) {
        submitButton.disabled = true;
    }

    try {

        const response = await fetch("/api/auth/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                admin_id: adminId,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Admin login failed.");
            return;
        }

        const profileResponse = await fetch("/api/auth/admin/me", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${data.access_token}`
            },
            cache: "no-store"
        });

        const profileData = await profileResponse.json();

        if (!profileResponse.ok || !profileData.success) {
            alert("Admin verification failed.");
            return;
        }

        const expiresIn =
            Number(data.expires_at) * 1000 - Date.now();

        if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
            alert("Invalid or expired admin session.");
            return;
        }

        adminAccessToken = data.access_token;
        authenticatedAdmin = profileData.admin;

        clearTimeout(adminSessionTimer);

        adminSessionTimer = setTimeout(() => {

            adminAccessToken = null;
            authenticatedAdmin = null;

            alert("Admin session expired. Please login again.");

            window.location.reload();

        }, expiresIn);

        adminLoginForm.reset();

        adminLoginModal.close();

        openAdminDashboard();

        console.log("ULTRON Admin Authentication Successful");

    } catch (error) {

        alert("Unable to connect to the server.");

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
        }

    }

});

// RESET FORM WHEN CLOSED

adminLoginModal.addEventListener("close", () => {

    adminLoginForm.reset();

    const adminPasswordField =
        document.getElementById("admin-login-password");

    adminPasswordField.type = "password";

    const adminPasswordToggle =
        adminLoginModal.querySelector(".toggle-password");

    adminPasswordToggle.textContent = "Show";

});

console.log("ULTRON V5 Demo Admin Access Ready");

// =====================================
// ULTRON V5 - ADMIN DASHBOARD CONTROLLER
// =====================================

const adminDashboard =
    document.getElementById("admin-dashboard");

const adminSidebar =
    document.getElementById("admin-sidebar");

const adminSidebarToggle =
    document.getElementById("admin-sidebar-toggle");

const adminLogout =
    document.getElementById("admin-logout");

const adminHome =
    document.getElementById("admin-home");

const adminPageTitle =
    document.getElementById("admin-page-title");

const adminLinks =
    document.querySelectorAll(
        ".admin-link[data-admin-page]"
    );

adminSidebarToggle.setAttribute(
    "aria-expanded", "false"
);


// OPEN ADMIN DASHBOARD

function renderAdminInformation() {

    if (!authenticatedAdmin) return;

    document.getElementById(
        "admin-profile-name"
    ).textContent = authenticatedAdmin.full_name;

    document.getElementById(
        "admin-profile-id"
    ).textContent = authenticatedAdmin.admin_id;

    document.getElementById(
        "admin-profile-role"
    ).textContent = authenticatedAdmin.role;

    document.getElementById(
        "admin-profile-status"
    ).textContent = authenticatedAdmin.status;

    document.getElementById(
        "admin-profile-avatar"
    ).textContent =
        authenticatedAdmin.full_name.charAt(0).toUpperCase();

    const isSuperAdmin =
        authenticatedAdmin.role === "SUPER_ADMIN";

    const securityLink = document.getElementById(
        "admin-security-link"
    );

    if (securityLink) {

        securityLink.hidden = !isSuperAdmin;

    }

    const membersLink = document.getElementById(
        "admin-members-link"
    );

    if (membersLink) {

        membersLink.hidden = !isSuperAdmin;

    }

}


function clearAdminInformation() {

    document.getElementById("admin-profile-name")
        .textContent = "—";

    document.getElementById("admin-profile-id")
        .textContent = "—";

    document.getElementById("admin-profile-role")
        .textContent = "—";

    document.getElementById("admin-profile-status")
        .textContent = "—";

    document.getElementById("admin-profile-avatar")
        .textContent = "A";

}

function openAdminDashboard() {

    if (!adminAccessToken || !authenticatedAdmin) {

        alert("Admin authentication required.");

        return;

    }

    if (
        authenticatedAdmin.status !== "ACTIVE" ||
        !["SUPER_ADMIN", "ADMIN"].includes(
            authenticatedAdmin.role
        )
    ) {

        alert("Admin access denied.");

        return;

    }

    landingElements.forEach(element => {

        element.style.display = "none";

    });

    memberDashboard.hidden = true;

    renderAdminInformation();

adminDashboard.hidden = false;

    openAdminPage("dashboard");

    closeAdminSidebar();

    window.scrollTo(0, 0);

    console.log("ULTRON Admin Dashboard Opened");

}


// CLOSE ADMIN DASHBOARD

function closeAdminDashboard() {

    adminAccessToken = null;

    authenticatedAdmin = null;

    clearTimeout(adminSessionTimer);

    adminSessionTimer = null;

    adminLoginForm.reset();

    clearAdminInformation();
    clearAdminAuditLogs();
    clearAdminMembers();
    clearAdminDepositData();
    clearAdminNetworkData();

adminDashboard.hidden = true;

    landingElements.forEach(element => {

        element.style.removeProperty("display");

    });

    closeAdminSidebar();

    window.scrollTo(0, 0);

    console.log("ULTRON Admin Session Cleared");
}

// ADMIN PAGE NAVIGATION


function openAdminPage(page) {

    if (!adminAccessToken || !authenticatedAdmin) {

        alert("Admin authentication required.");

        return;

    }

    const restrictedPages = [
    "security",
    "members",
    "deposits",
    "network"
     ];

    if (
        restrictedPages.includes(page) &&
        authenticatedAdmin.role !== "SUPER_ADMIN"
    ) {

        alert("Super Admin permission required.");

        return;

    }

    const targetPage = page === "dashboard"

        ? adminHome

        : document.getElementById(
            "admin-page-" + page
        );

    if (!targetPage) {

        alert(
            "This management page is coming soon."
        );

        closeAdminSidebar();

        return;

    }

    adminHome.hidden = true;

    document.querySelectorAll(".admin-page")
        .forEach(section => {

            section.hidden = true;

        });

    targetPage.hidden = false;

    adminLinks.forEach(link => {

        const isActive =
            link.dataset.adminPage === page;

        link.classList.toggle(
            "active", isActive
        );

        if (isActive) {

            link.setAttribute(
                "aria-current", "page"
            );

            adminPageTitle.textContent =
                link.textContent.trim();

        } else {

            link.removeAttribute("aria-current");

        }

    });

    closeAdminSidebar();

    window.scrollTo(0, 0);

    if (page === "security") {

        loadAdminAuditLogs();

    }

    if (page === "members") {

        if (typeof loadAdminMembers === "function") {

            loadAdminMembers();

        }

    }

    if (page === "deposits") {

    loadAdminDeposits();

}

    console.log("ULTRON Admin Page Opened:", page);

}

// ADMIN MENU EVENTS

adminLinks.forEach(link => {

    link.addEventListener("click", () => {

        openAdminPage(
            link.dataset.adminPage
        );

    });

});


// CLOSE MOBILE SIDEBAR

function closeAdminSidebar() {

    adminSidebar.classList.remove("open");

    adminSidebarToggle.setAttribute(
        "aria-expanded", "false"
    );

    adminSidebarToggle.textContent = "☰";

}


// MOBILE SIDEBAR TOGGLE

adminSidebarToggle.addEventListener("click", () => {

    const isOpen =
        adminSidebar.classList.toggle("open");

    adminSidebarToggle.setAttribute(
        "aria-expanded", String(isOpen)
    );

    adminSidebarToggle.textContent =
        isOpen ? "✕" : "☰";

});


// CLOSE SIDEBAR ON OUTSIDE CLICK

document.addEventListener("click", event => {

    if (

        !adminDashboard.hidden &&

        window.innerWidth <= 850 &&

        adminSidebar.classList.contains("open") &&

        !adminSidebar.contains(event.target) &&

        !adminSidebarToggle.contains(event.target)

    ) {

        closeAdminSidebar();

    }

});


// ESCAPE KEY

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeAdminSidebar();

    }

});


// ADMIN SECURE LOGOUT

adminLogout.addEventListener("click", async () => {

    const confirmAdminLogout = confirm(
        "Do you want to logout from Admin Panel?"
    );

    if (!confirmAdminLogout) {
        return;
    }

    if (!adminAccessToken) {

        closeAdminDashboard();
        openAdminLogin();

        return;
    }

    adminLogout.disabled = true;

    try {

        const response = await fetch("/api/auth/admin/logout", {

            method: "POST",

            headers: {
                Authorization: `Bearer ${adminAccessToken}`
            }

        });

        const data = await response.json();

        if (
            (response.ok && data.success) ||
            response.status === 401
        ) {

            closeAdminDashboard();

            openAdminLogin();

            console.log(
                "ULTRON Secure Admin Logout Successful"
            );

        } else {

            alert("Secure logout failed. Please try again.");

        }

    } catch (error) {

        alert("Unable to connect to the server. Please try again.");

    } finally {

        adminLogout.disabled = false;

    }

});


// PREVENT ADMIN DEMO FORM SUBMISSIONS

adminDashboard.addEventListener("submit", event => {

    event.preventDefault();

});

console.log("ULTRON V5 Admin Controller Ready");

// =====================================
// ULTRON V6 - QUICK ACTION CONTROLLER
// =====================================

const quickActionButtons = document.querySelectorAll(
    ".quick-action-card[data-quick-page]"
);

quickActionButtons.forEach(button => {

    button.addEventListener("click", () => {

        const targetPage = button.dataset.quickPage;

        openDashboardPage(targetPage);

        console.log(
            "ULTRON Quick Action:",
            targetPage
        );

    });

});

console.log("ULTRON V6 Quick Actions Ready");

// =====================================
// ULTRON V6 - ANIMATED INCOME CONTROLLER
// =====================================

const animatedIncomeCards = document.querySelectorAll(
    "#dashboard-home .income-card"
);

animatedIncomeCards.forEach(card => {

    // ACCESSIBLE CARD NAVIGATION

    card.setAttribute("role", "button");

    card.setAttribute("tabindex", "0");

    const incomeLabel = card.querySelector("p");

    card.setAttribute(
        "aria-label",
        "View " + (
            incomeLabel
                ? incomeLabel.textContent.trim()
                : "Income Details"
        )
    );

    // MOUSE FOLLOW GLOW

    card.addEventListener("pointermove", event => {

        if (event.pointerType !== "mouse") return;

        const rect = card.getBoundingClientRect();

        card.style.setProperty(
            "--income-x",
            `${event.clientX - rect.left}px`
        );

        card.style.setProperty(
            "--income-y",
            `${event.clientY - rect.top}px`
        );

    });

    card.addEventListener("pointerleave", () => {

        card.style.removeProperty("--income-x");

        card.style.removeProperty("--income-y");

    });

    // OPEN INCOME DETAILS PAGE

    card.addEventListener("click", () => {

        openDashboardPage("income");

    });

    // KEYBOARD SUPPORT

    card.addEventListener("keydown", event => {

        if (event.key === "Enter" || event.key === " ") {

            event.preventDefault();

            openDashboardPage("income");

        }

    });

});

console.log("ULTRON V6 Animated Income Cards Ready");

// =====================================
// ULTRON V6 - ANALYTICS CONTROLLER
// =====================================

const incomeAnalyticsChart = document.getElementById(
    "income-analytics-chart"
);

const analyticsTooltip = document.getElementById(
    "analytics-tooltip"
);

const analyticsFilters = document.querySelectorAll(
    ".analytics-filter"
);

const analyticsPeriods = {

    "7": [
        "Day 1", "Day 2", "Day 3",
        "Day 4", "Day 5", "Day 6", "Day 7"
    ],

    "30": [
        "Day 1", "Day 5", "Day 10",
        "Day 15", "Day 20", "Day 25", "Day 30"
    ],

    "365": [
        "Month 1", "Month 3", "Month 5",
        "Month 7", "Month 9", "Month 11", "Month 12"
    ]

};

function renderIncomeAnalytics(period) {

    const labels = analyticsPeriods[period]
        || analyticsPeriods["7"];

    const startX = 65;
    const endX = 715;
    const bottomY = 225;

    const spacing = (
        endX - startX
    ) / (labels.length - 1);

    let chartHTML = "";

    // GRID LINES

    [35, 82.5, 130, 177.5, 225].forEach(y => {

        chartHTML += `
            <line
                x1="${startX}"
                y1="${y}"
                x2="${endX}"
                y2="${y}"
                class="analytics-grid-line"
            />
        `;

    });

    // ZERO VALUE LABEL

    chartHTML += `
        <text
            x="12"
            y="${bottomY + 4}"
            class="analytics-axis-label"
        >$0.00</text>
    `;

    // ZERO INCOME LINE

    const linePoints = labels.map((label, index) => {

        const x = startX + index * spacing;

        return `${x},${bottomY}`;

    }).join(" ");

    chartHTML += `
        <polyline
            points="${linePoints}"
            class="analytics-chart-line"
        />
    `;

    // CHART POINTS AND LABELS

    labels.forEach((label, index) => {

        const x = startX + index * spacing;

        chartHTML += `
            <circle
                cx="${x}"
                cy="${bottomY}"
                r="5"
                class="analytics-chart-point"
                data-label="${label}"
                tabindex="0"
                aria-label="${label}: $0.00"
            >
                <title>${label}: $0.00</title>
            </circle>

            <text
                x="${x}"
                y="255"
                text-anchor="middle"
                class="analytics-axis-label"
            >${label}</text>
        `;

    });

    incomeAnalyticsChart.innerHTML = chartHTML;

    analyticsTooltip.textContent =
        "No recorded income";

    // INTERACTIVE CHART POINTS

    const chartPoints =
        incomeAnalyticsChart.querySelectorAll(
            ".analytics-chart-point"
        );

    chartPoints.forEach(point => {

        const showPoint = () => {

            analyticsTooltip.textContent =
                point.dataset.label + " — $0.00";

        };

        const resetPoint = () => {

            analyticsTooltip.textContent =
                "No recorded income";

        };

        point.addEventListener(
            "pointerenter",
            showPoint
        );

        point.addEventListener(
            "pointerleave",
            resetPoint
        );

        point.addEventListener(
            "focus",
            showPoint
        );

        point.addEventListener(
            "blur",
            resetPoint
        );

        point.addEventListener(
            "click",
            showPoint
        );

    });

}

// PERIOD FILTER CONTROLLER

analyticsFilters.forEach(button => {

    button.addEventListener("click", () => {

        analyticsFilters.forEach(filter => {

            filter.classList.remove("active");

            filter.setAttribute(
                "aria-pressed",
                "false"
            );

        });

        button.classList.add("active");

        button.setAttribute(
            "aria-pressed",
            "true"
        );

        renderIncomeAnalytics(
            button.dataset.period
        );

    });

});

// INITIAL CHART

renderIncomeAnalytics("7");

console.log("ULTRON V6 Income Analytics Ready");

// =====================================
// ULTRON V6 - RANK BANNER CONTROLLER
// =====================================

const ultronRankStyles = {

    IGNITOR: {
        number: 1,
        color: "#ff7900",
        emblem: "✦"
    },

    VOLTEX: {
        number: 2,
        color: "#00d9ff",
        emblem: "ϟ"
    },

    PULSAR: {
        number: 3,
        color: "#a855f7",
        emblem: "✧"
    },

    NEXION: {
        number: 4,
        color: "#00ff9d",
        emblem: "◆"
    },

    QUASAR: {
        number: 5,
        color: "#ff0080",
        emblem: "✺"
    },

    VORTEX: {
        number: 6,
        color: "#397bff",
        emblem: "◎"
    },

    ASTRION: {
        number: 7,
        color: "#c084fc",
        emblem: "✷"
    },

    NOVARIS: {
        number: 8,
        color: "#ff5577",
        emblem: "✹"
    },

    TITANEX: {
        number: 9,
        color: "#ffd700",
        emblem: "♛"
    },

    INFINION: {
        number: 10,
        color: "#00ffe5",
        emblem: "∞"
    }

};

const dashboardRankBanner = document.getElementById(
    "dashboard-rank-banner"
);

function renderDemoRankBanner(rankName) {

    const rank = Object.hasOwn(
        ultronRankStyles,
        rankName
    ) ? ultronRankStyles[rankName] : null;

    if (!rank) {

        dashboardRankBanner.hidden = true;

        return;

    }

    dashboardRankBanner.style.setProperty(
        "--rank-accent",
        rank.color
    );

    document.getElementById(
        "rank-banner-name"
    ).textContent = rankName;

    document.getElementById(
        "rank-banner-emblem"
    ).textContent = rank.emblem;

    document.getElementById(
        "rank-banner-number"
    ).textContent = "DEMO RANK " +
        String(rank.number).padStart(2, "0");

    dashboardRankBanner.hidden = false;

}

document.getElementById(
    "rank-banner-view"
).addEventListener("click", () => {

    openDashboardPage("rank");

});

// DEFAULT MEMBER RANK

renderDemoRankBanner("UNRANKED");

console.log("ULTRON V6 Rank Banner Ready");
window.renderDemoRankBanner = renderDemoRankBanner;

// =====================================
// ULTRON V6 - NETWORK ANALYTICS
// =====================================

const demoNetworkLevels = [

    {
        level: 1,
        total: 0,
        active: 0,
        inactive: 0,
        color: "#00d9ff"
    },

    {
        level: 2,
        total: 0,
        active: 0,
        inactive: 0,
        color: "#a855f7"
    },

    {
        level: 3,
        total: 0,
        active: 0,
        inactive: 0,
        color: "#00ff9d"
    },

    {
        level: 4,
        total: 0,
        active: 0,
        inactive: 0,
        color: "#ff7900"
    },

    {
        level: 5,
        total: 0,
        active: 0,
        inactive: 0,
        color: "#ff0080"
    }

];

const networkLevelBars = document.getElementById(
    "network-level-bars"
);

function renderNetworkAnalytics() {

    const totalMembers = demoNetworkLevels.reduce(
        (sum, item) => sum + item.total,
        0
    );

    document.getElementById(
        "network-analytics-total"
    ).textContent = totalMembers;

    networkLevelBars.innerHTML = "";

    demoNetworkLevels.forEach(item => {

        const percentage = totalMembers > 0
            ? (item.total / totalMembers) * 100
            : 0;

        const button = document.createElement(
            "button"
        );

        button.type = "button";

        button.className = "network-level-row";

        button.dataset.level = item.level;

        button.setAttribute(
            "aria-pressed",
            "false"
        );

        button.style.setProperty(
            "--level-color",
            item.color
        );

        button.innerHTML = `
            <div class="network-level-label">

                <strong>Level ${item.level}</strong>

                <span>${item.total} Members</span>

            </div>

            <div class="network-level-track">

                <div class="network-level-fill"
                     style="width: ${percentage}%">
                </div>

            </div>
        `;

        button.addEventListener("click", () => {

            selectNetworkLevel(item.level);

        });

        networkLevelBars.appendChild(button);

    });

    selectNetworkLevel(1);

}

function selectNetworkLevel(level) {

    const selected = demoNetworkLevels.find(
        item => item.level === level
    );

    if (!selected) return;

    document.getElementById(
        "selected-network-level"
    ).textContent = `Level ${level} Overview`;

    document.getElementById(
        "selected-level-total"
    ).textContent = selected.total;

    document.getElementById(
        "selected-level-active"
    ).textContent = selected.active;

    document.getElementById(
        "selected-level-inactive"
    ).textContent = selected.inactive;

    networkLevelBars.querySelectorAll(
        ".network-level-row"
    ).forEach(button => {

        const isActive =
            Number(button.dataset.level) === level;

        button.classList.toggle(
            "active",
            isActive
        );

        button.setAttribute(
            "aria-pressed",
            String(isActive)
        );

    });

}

document.getElementById(
    "view-full-network"
).addEventListener("click", () => {

    openDashboardPage("network");

});

renderNetworkAnalytics();

console.log("ULTRON V6 Network Analytics Ready");

// =====================================
// ULTRON V6 - NOTIFICATION CONTROLLER
// =====================================

let ultronDemoNotifications = [

    {
        id: 1,
        title: "Welcome to ULTRON",
        message: "Explore your interactive demo dashboard.",
        time: "Demo notification",
        icon: "✦",
        color: "#00d9ff",
        read: false
    },

    {
        id: 2,
        title: "Dashboard Updated",
        message: "New analytics and dashboard features are available.",
        time: "Demo notification",
        icon: "◆",
        color: "#a855f7",
        read: false
    },

    {
        id: 3,
        title: "Security Reminder",
        message: "Never share your password or wallet recovery phrase.",
        time: "Demo notification",
        icon: "⚿",
        color: "#00ff9d",
        read: false
    }

];

const ultronNotificationToggle =
    document.getElementById("notification-toggle");

const ultronNotificationPanel =
    document.getElementById("notification-panel");

const ultronNotificationList =
    document.getElementById("notification-list");

const ultronNotificationCount =
    document.getElementById("notification-count");

function renderUltronNotifications() {

    const unreadCount = ultronDemoNotifications.filter(
        item => !item.read
    ).length;

    ultronNotificationCount.textContent = unreadCount;

    ultronNotificationCount.hidden = unreadCount === 0;

    ultronNotificationToggle.setAttribute(
        "aria-label",
        `Notifications, ${unreadCount} unread`
    );

    ultronNotificationList.replaceChildren();

    if (ultronDemoNotifications.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "notification-empty";

        emptyMessage.textContent = "No notifications available.";

        ultronNotificationList.appendChild(emptyMessage);

        return;

    }

    ultronDemoNotifications.forEach(item => {

        const button = document.createElement("button");

        button.type = "button";

        button.className = item.read
            ? "notification-item"
            : "notification-item unread";

        const icon = document.createElement("span");

        icon.className = "notification-item-icon";

        icon.textContent = item.icon;

        icon.style.setProperty(
            "--notice-color",
            item.color
        );

        const content = document.createElement("span");

        content.className = "notification-item-content";

        const title = document.createElement("strong");

        title.textContent = item.title;

        const message = document.createElement("span");

        message.style.display = "block";
        message.style.fontSize = "11px";
        message.style.color = "#a0a8c0";
        message.style.lineHeight = "1.6";

        message.textContent = item.message;

        const time = document.createElement("small");

        time.textContent = item.time;

        content.append(title, message, time);

        button.append(icon, content);

        if (!item.read) {

            const dot = document.createElement("span");

            dot.className = "notification-unread-dot";

            button.appendChild(dot);

        }

        button.addEventListener("click", () => {

            item.read = true;

            renderUltronNotifications();

            const itemIndex =
                ultronDemoNotifications.indexOf(item);

            ultronNotificationList.children[
                itemIndex
            ]?.focus();

        });

        ultronNotificationList.appendChild(button);

    });

}

function closeUltronNotifications(restoreFocus = false) {

    ultronNotificationPanel.hidden = true;

    ultronNotificationToggle.setAttribute(
        "aria-expanded",
        "false"
    );

    if (restoreFocus) {

        ultronNotificationToggle.focus();

    }

}

// OPEN AND CLOSE NOTIFICATIONS

ultronNotificationToggle.addEventListener("click", () => {

    const isOpening = ultronNotificationPanel.hidden;

    ultronNotificationPanel.hidden = !isOpening;

    ultronNotificationToggle.setAttribute(
        "aria-expanded",
        String(isOpening)
    );

});

document.getElementById(
    "notification-close"
).addEventListener("click", () => {

    closeUltronNotifications(true);

});

// MARK ALL AS READ

document.getElementById(
    "notification-read-all"
).addEventListener("click", () => {

    ultronDemoNotifications.forEach(item => {

        item.read = true;

    });

    renderUltronNotifications();

});

// CLEAR ALL NOTIFICATIONS

document.getElementById(
    "notification-clear-all"
).addEventListener("click", () => {

    ultronDemoNotifications = [];

    renderUltronNotifications();

});

// CLOSE ON OUTSIDE CLICK

document.addEventListener("click", event => {

    if (
        !ultronNotificationPanel.hidden &&
        !event.target.closest(".notification-container")
    ) {

        closeUltronNotifications();

    }

});

// ESCAPE KEY SUPPORT

document.addEventListener("keydown", event => {

    if (
        event.key === "Escape" &&
        !ultronNotificationPanel.hidden
    ) {

        closeUltronNotifications(true);

    }

});

// CLOSE ON MEMBER LOGOUT

document.getElementById(
    "dashboard-logout"
).addEventListener("click", () => {

    closeUltronNotifications();

});

// INITIAL NOTIFICATIONS

renderUltronNotifications();

console.log("ULTRON V6 Notification Center Ready");

// =====================================
// ULTRON V6 - BALANCE PRIVACY CONTROLLER
// =====================================

const ultronBalanceToggle = document.getElementById(
    "balance-visibility-toggle"
);

const ultronEyeOpen = document.getElementById(
    "balance-eye-open"
);

const ultronEyeClosed = document.getElementById(
    "balance-eye-closed"
);

let ultronBalancesHidden = false;

// IDENTIFY FINANCIAL VALUES

function identifyPrivateBalances() {

    const financialElements =
        memberDashboard.querySelectorAll(
            ".withdrawal-overview h2, " +
            ".income-card h2, " +
            ".income-detail-row h2, " +
            ".summary-row strong, " +
            "#analytics-total"
        );

    financialElements.forEach(element => {

        const value = element.textContent.trim();

        if (/^\$\s*[\d,.]+$/.test(value)) {

            element.setAttribute(
                "data-private-balance",
                ""
            );

        }

    });

}

// UPDATE BALANCE VISIBILITY

function updateBalanceVisibility() {

    identifyPrivateBalances();

    memberDashboard.classList.toggle(
        "balance-hidden",
        ultronBalancesHidden
    );

    ultronEyeOpen.hidden = ultronBalancesHidden;

    ultronEyeClosed.hidden = !ultronBalancesHidden;

    ultronBalanceToggle.setAttribute(
        "aria-pressed",
        String(ultronBalancesHidden)
    );

    const buttonLabel = ultronBalancesHidden
        ? "Show balances"
        : "Hide balances";

    ultronBalanceToggle.setAttribute(
        "aria-label",
        buttonLabel
    );

    ultronBalanceToggle.title = buttonLabel;

    memberDashboard.querySelectorAll(
        "[data-private-balance]"
    ).forEach(element => {

        if (ultronBalancesHidden) {

            element.setAttribute(
                "aria-hidden",
                "true"
            );

        } else {

            element.removeAttribute(
                "aria-hidden"
            );

        }

    });

}

// TOGGLE BUTTON

ultronBalanceToggle.addEventListener("click", () => {

    ultronBalancesHidden = !ultronBalancesHidden;

    updateBalanceVisibility();

    console.log(
        "ULTRON Balance Privacy:",
        ultronBalancesHidden ? "HIDDEN" : "VISIBLE"
    );

});

// INITIALIZE BALANCE PRIVACY

updateBalanceVisibility();

console.log("ULTRON V6 Balance Privacy Ready");

// =====================================
// ULTRON V6 - INTERACTIVE ADMIN CONTROLLER
// =====================================

// ADMIN QUICK MANAGEMENT

const adminQuickButtons = document.querySelectorAll(
    ".admin-quick-card[data-admin-quick]"
);

adminQuickButtons.forEach(button => {

    button.addEventListener("click", () => {

        const targetPage = button.dataset.adminQuick;

        openAdminPage(targetPage);

        console.log(
            "ULTRON Admin Quick Action:",
            targetPage
        );

    });

});

// ADMIN STATISTICS NAVIGATION

const adminStatPageMap = {

    "total members": "members",

    "active members": "members",

    "blocked members": "members",

    "total deposits": "deposits",

    "total withdrawals": "withdrawals",

    "total income": "income",

    "pending deposits": "deposits",

    "pending withdrawals": "withdrawals"

};

const interactiveAdminStats =
    document.querySelectorAll(
        "#admin-home .admin-stat-card"
    );

interactiveAdminStats.forEach(card => {

    const label = card.querySelector("p");

    if (!label) return;

    const cardName = label.textContent
        .trim()
        .toLowerCase();

    const targetPage = adminStatPageMap[cardName];

    if (!targetPage) {

        card.style.cursor = "default";

        return;

    }

    card.setAttribute("role", "button");

    card.setAttribute("tabindex", "0");

    card.setAttribute(
        "aria-label",
        "View " + label.textContent.trim()
    );

    // CLICK NAVIGATION

    card.addEventListener("click", () => {

        openAdminPage(targetPage);

    });

    // KEYBOARD NAVIGATION

    card.addEventListener("keydown", event => {

        if (
            event.key === "Enter" ||
            event.key === " "
        ) {

            event.preventDefault();

            openAdminPage(targetPage);

        }

    });

    // MOUSE FOLLOW GLOW

    card.addEventListener("pointermove", event => {

        if (event.pointerType !== "mouse") return;

        const rect = card.getBoundingClientRect();

        card.style.setProperty(
            "--admin-x",
            `${event.clientX - rect.left}px`
        );

        card.style.setProperty(
            "--admin-y",
            `${event.clientY - rect.top}px`
        );

    });

    card.addEventListener("pointerleave", () => {

        card.style.removeProperty("--admin-x");

        card.style.removeProperty("--admin-y");

    });

});

console.log("ULTRON V6 Interactive Admin Dashboard Ready");

// =====================================
// ULTRON V6 - ADMIN MEMBER SEARCH
// =====================================

// FICTIONAL DEMO MEMBER RECORDS

const ultronDemoMembers = [
    {
        id: "UL100001",
        name: "Demo Member One",
        mobile: "DEMO-001",
        email: "member1@example.com",
        country: "India",
        referral: "ULROOT",
        date: "2026-11-01",
        status: "ACTIVE"
    },
    {
        id: "UL100002",
        name: "Demo Member Two",
        mobile: "DEMO-002",
        email: "member2@example.com",
        country: "India",
        referral: "UL100001",
        date: "2026-11-05",
        status: "ACTIVE"
    },
    {
        id: "UL100003",
        name: "Demo Member Three",
        mobile: "DEMO-003",
        email: "member3@example.com",
        country: "India",
        referral: "UL100001",
        date: "2026-11-10",
        status: "BLOCKED"
    },
    {
        id: "UL100004",
        name: "Demo Member Four",
        mobile: "DEMO-004",
        email: "member4@example.com",
        country: "Nepal",
        referral: "UL100002",
        date: "2026-11-15",
        status: "ACTIVE"
    },
    {
        id: "UL100005",
        name: "Demo Member Five",
        mobile: "DEMO-005",
        email: "member5@example.com",
        country: "Bangladesh",
        referral: "UL100002",
        date: "2026-11-20",
        status: "BLOCKED"
    }
];

// FORM ELEMENTS

const ultronMemberSearchForm =
    document.getElementById("admin-member-search-form");

const ultronMemberSearch =
    document.getElementById("admin-member-search");

const ultronMemberStatus =
    document.getElementById("admin-member-status");

const ultronMemberFromDate =
    document.getElementById("admin-member-from-date");

const ultronMemberToDate =
    document.getElementById("admin-member-to-date");

const ultronMemberTable =
    document.getElementById("admin-member-table-body");

// ENABLE DEMO SEARCH

ultronMemberSearchForm.querySelectorAll(
    "input, select, button[type='submit']"
).forEach(element => {

    element.disabled = false;

});

// SEARCH RESULT COUNTER

const ultronMemberResultCount =
    document.createElement("p");

ultronMemberResultCount.className =
    "admin-search-result-count";

ultronMemberResultCount.setAttribute(
    "aria-live",
    "polite"
);

ultronMemberSearchForm.after(
    ultronMemberResultCount
);

// RENDER MEMBER TABLE

function renderUltronDemoMembers(members) {

    ultronMemberTable.replaceChildren();

    ultronMemberResultCount.textContent =
        `Showing ${members.length} of ` +
        `${ultronDemoMembers.length} demo members`;

    if (members.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 9;

        cell.textContent = "No matching members found.";

        row.appendChild(cell);

        ultronMemberTable.appendChild(row);

        return;

    }

    members.forEach(member => {

        const row = document.createElement("tr");

        const values = [
            member.id,
            member.name,
            member.mobile,
            member.email,
            member.country,
            member.referral,
            member.date
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        // MEMBER STATUS

        const statusCell =
            document.createElement("td");

        const statusBadge =
            document.createElement("span");

        statusBadge.className =
            "demo-member-status " +
            member.status.toLowerCase();

        statusBadge.textContent = member.status;

        statusCell.appendChild(statusBadge);

        row.appendChild(statusCell);

        // VIEW MEMBER BUTTON

        const actionCell =
            document.createElement("td");

        const viewButton =
            document.createElement("button");

        viewButton.className = "admin-member-view-btn";
        viewButton.className =
            "demo-member-view-button";

        viewButton.textContent = "View";

        viewButton.addEventListener("click", () => {

            const selectedMember =
                document.getElementById(
                    "admin-selected-member"
                );

            if (selectedMember) {

                selectedMember.value = member.id;

            }

            alert(
                "DEMO MEMBER DETAILS\n\n" +
                "Member ID: " + member.id + "\n" +
                "Name: " + member.name + "\n" +
                "Email: " + member.email + "\n" +
                "Country: " + member.country + "\n" +
                "Referral ID: " + member.referral + "\n" +
                "Joining Date: " + member.date + "\n" +
                "Status: " + member.status
            );

        });

        actionCell.appendChild(viewButton);

        if (member.member_id === "UL100001") {

    const statusButton = document.createElement("button");

    statusButton.type = "button";

    const isBlocked = member.status === "BLOCKED";

    statusButton.textContent = isBlocked
        ? "Unblock"
        : "Block";

    statusButton.className = isBlocked
        ? "admin-member-unblock-btn"
        : "admin-member-block-btn";

    statusButton.addEventListener("click", () => {

        updateTestAccountStatus(
            member.member_id,
            isBlocked ? "ACTIVE" : "BLOCKED"
        );

    });

    actionCell.appendChild(statusButton);

}

        row.appendChild(actionCell);

        ultronMemberTable.appendChild(row);

    });

}

// SEARCH AND FILTER

function filterUltronDemoMembers() {

    const search = ultronMemberSearch.value
        .trim()
        .toLowerCase();

    const status = ultronMemberStatus.value
        .toUpperCase();

    const fromDate = ultronMemberFromDate.value;

    const toDate = ultronMemberToDate.value;

    if (fromDate && toDate && fromDate > toDate) {

        ultronMemberResultCount.textContent =
            "Invalid date range.";

        ultronMemberTable.replaceChildren();

        return;

    }

    const filteredMembers =
        ultronDemoMembers.filter(member => {

            const searchableText = [
                member.id,
                member.name,
                member.email,
                member.mobile
            ].join(" ").toLowerCase();

            const matchesSearch =
                searchableText.includes(search);

            const matchesStatus =
                !status ||
                status === "ALL" ||
                member.status === status;

            const matchesFromDate =
                !fromDate ||
                member.date >= fromDate;

            const matchesToDate =
                !toDate ||
                member.date <= toDate;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesFromDate &&
                matchesToDate
            );

        });

    renderUltronDemoMembers(filteredMembers);

}

// SEARCH FORM SUBMIT

ultronMemberSearchForm.addEventListener(
    "submit",
    event => {

        event.preventDefault();

        filterUltronDemoMembers();

    }
);

// LIVE SEARCH

ultronMemberSearch.addEventListener(
    "input",
    filterUltronDemoMembers
);

// LIVE FILTERS

[
    ultronMemberStatus,
    ultronMemberFromDate,
    ultronMemberToDate
].forEach(element => {

    element.addEventListener(
        "change",
        filterUltronDemoMembers
    );

});

// RESET FILTERS

ultronMemberSearchForm.addEventListener(
    "reset",
    () => {

        setTimeout(filterUltronDemoMembers, 0);

        const selectedMember =
            document.getElementById(
                "admin-selected-member"
            );

        if (selectedMember) {

            selectedMember.value = "";

        }

    }
);

// INITIAL DEMO TABLE

renderUltronDemoMembers(ultronDemoMembers);

console.log("ULTRON V6 Admin Search & Filter Ready");

// =====================================
// ULTRON V6 - MOBILE OPTIMIZATION
// =====================================

const ultronMobileOverlay =
    document.createElement("div");

ultronMobileOverlay.className =
    "ultron-mobile-overlay";

ultronMobileOverlay.hidden = true;

ultronMobileOverlay.setAttribute(
    "aria-hidden",
    "true"
);

document.body.appendChild(
    ultronMobileOverlay
);

const ultronMobileSidebars = [

    document.getElementById(
        "dashboard-sidebar"
    ),

    document.getElementById(
        "admin-sidebar"
    )

].filter(Boolean);

function syncUltronMobileOverlay() {

    const isMobile =
        window.innerWidth <= 850;

    const hasOpenSidebar =
        ultronMobileSidebars.some(sidebar => {

            const dashboard = sidebar.closest(
                "#member-dashboard, #admin-dashboard"
            );

            return (
                sidebar.classList.contains("open") &&
                dashboard &&
                !dashboard.hidden
            );

        });

    ultronMobileOverlay.hidden =
        !(isMobile && hasOpenSidebar);

}

// CLOSE SIDEBARS ON OVERLAY CLICK

ultronMobileOverlay.addEventListener(
    "click",
    () => {

        closeDashboardSidebar();

        closeAdminSidebar();

        syncUltronMobileOverlay();

    }
);

// OBSERVE SIDEBAR STATE

const ultronSidebarObserver =
    new MutationObserver(
        syncUltronMobileOverlay
    );

ultronMobileSidebars.forEach(sidebar => {

    ultronSidebarObserver.observe(
        sidebar,
        {
            attributes: true,
            attributeFilter: ["class"]
        }
    );

});

// OBSERVE DASHBOARD VISIBILITY

[
    document.getElementById("member-dashboard"),
    document.getElementById("admin-dashboard")

].filter(Boolean).forEach(dashboard => {

    ultronSidebarObserver.observe(
        dashboard,
        {
            attributes: true,
            attributeFilter: ["hidden"]
        }
    );

});

// SCREEN RESIZE HANDLING

window.addEventListener("resize", () => {

    if (window.innerWidth > 850) {

        closeDashboardSidebar();

        closeAdminSidebar();

    }

    syncUltronMobileOverlay();

});

// INITIALIZE MOBILE OVERLAY

syncUltronMobileOverlay();

console.log("ULTRON V6 Mobile Optimization Ready");

// ULTRON ADMIN AUDIT LOGS

let adminAuditLogs = [];

async function loadAdminAuditLogs() {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    const requestToken = adminAccessToken;

    const status = document.getElementById(
        "admin-audit-status"
    );

    const refreshButton = document.getElementById(
        "admin-audit-refresh"
    );

    refreshButton.disabled = true;

    status.textContent = "Loading audit logs...";

    try {

        const response = await fetch(
            "/api/auth/admin/audit-logs",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${requestToken}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (adminAccessToken !== requestToken) {
            return;
        }

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Unable to load audit logs."
            );

        }

        adminAuditLogs = Array.isArray(data.logs)
            ? data.logs
            : [];

        updateAdminAuditStatistics();

        filterAdminAuditLogs();

    } catch (error) {

        if (adminAccessToken !== requestToken) {
            return;
        }

        adminAuditLogs = [];

        renderAdminAuditLogs([]);

        document.getElementById(
            "admin-security-total"
        ).textContent = "—";

        document.getElementById(
            "admin-security-logins"
        ).textContent = "—";

        document.getElementById(
            "admin-security-logouts"
        ).textContent = "—";

        status.textContent = "Unable to load audit logs.";

    } finally {

        if (adminAccessToken === requestToken) {

            refreshButton.disabled = false;

        }

    }

}

function renderAdminAuditLogs(logs = adminAuditLogs) {

    const tableBody = document.getElementById(
        "admin-audit-table-body"
    );

    tableBody.replaceChildren();

    if (logs.length === 0) {

        const row = tableBody.insertRow();

        const cell = row.insertCell();

        cell.colSpan = 5;

        cell.textContent = "No audit records found.";

        return;

    }

    logs.forEach(log => {

        const row = tableBody.insertRow();

        const activityTime = new Date(
            log.created_at
        ).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: false
        });

        let actionText = log.action;

        if (log.action === "TEST_ACCOUNT_STATUS_CHANGED") {

            const memberId = log.details?.member_id || "—";

            const oldStatus = log.details?.old_status || "—";

            const newStatus = log.details?.new_status || "—";

            actionText =
                `Account Status Changed | ${memberId} | ${oldStatus} → ${newStatus}`;

        }

        const values = [

            log.id,

            log.details?.admin_id || "—",

            log.details?.role || "—",

            actionText,

            activityTime

        ];

        values.forEach(value => {

            const cell = row.insertCell();

            cell.textContent = String(value);

        });

    });

}

function updateAdminAuditStatistics() {

    const total = adminAuditLogs.length;

    const logins = adminAuditLogs.filter(
        log => log.action === "ADMIN_LOGIN"
    ).length;

    const logouts = adminAuditLogs.filter(
        log => log.action === "ADMIN_LOGOUT"
    ).length;

    document.getElementById(
        "admin-security-total"
    ).textContent = total;

    document.getElementById(
        "admin-security-logins"
    ).textContent = logins;

    document.getElementById(
        "admin-security-logouts"
    ).textContent = logouts;

}

function filterAdminAuditLogs() {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    const search = document.getElementById(
        "admin-security-search"
    ).value.trim().toLowerCase();

    const eventType = document.getElementById(
        "admin-security-event"
    ).value;

    const fromDate = document.getElementById(
        "admin-security-from-date"
    ).value;

    const toDate = document.getElementById(
        "admin-security-to-date"
    ).value;

    if (fromDate && toDate && fromDate > toDate) {

        alert("Invalid date range.");

        return;

    }

    const filteredLogs = adminAuditLogs.filter(log => {

        const searchableValues = [

            log.id,

            log.details?.admin_id,

            log.details?.member_id,

            log.details?.role,

            log.details?.old_status,

            log.details?.new_status,

            log.action

        ].map(value =>
            String(value ?? "").toLowerCase()
        );

        const logDate = new Date(
            new Date(log.created_at).getTime()
            + 19800000
        ).toISOString().slice(0, 10);

        const matchesSearch =
            !search ||
            searchableValues.some(value =>
                value.includes(search)
            );

        const matchesEvent =
            eventType === "all" ||
            log.action === eventType;

        const matchesFrom =
            !fromDate || logDate >= fromDate;

        const matchesTo =
            !toDate || logDate <= toDate;

        return (
            matchesSearch &&
            matchesEvent &&
            matchesFrom &&
            matchesTo
        );

    });

    renderAdminAuditLogs(filteredLogs);

    document.getElementById(
        "admin-audit-status"
    ).textContent =
        `${filteredLogs.length} of ${adminAuditLogs.length} records shown.`;

}

// ADMIN AUDIT LOG CONTROLS

document.getElementById(
    "admin-audit-refresh"
).addEventListener("click", () => {

    loadAdminAuditLogs();

});

document.getElementById(
    "admin-security-filter-form"
).addEventListener("submit", event => {

    event.preventDefault();

    filterAdminAuditLogs();

});

document.getElementById(
    "admin-security-filter-form"
).addEventListener("reset", () => {

    setTimeout(() => {

        filterAdminAuditLogs();

    }, 0);

});

function clearAdminAuditLogs() {

    adminAuditLogs = [];

    renderAdminAuditLogs([]);

    document.getElementById(
        "admin-security-total"
    ).textContent = "—";

    document.getElementById(
        "admin-security-logins"
    ).textContent = "—";

    document.getElementById(
        "admin-security-logouts"
    ).textContent = "—";

    document.getElementById(
        "admin-audit-status"
    ).textContent = "Audit logs not loaded.";

    document.getElementById(
        "admin-security-link"
    ).hidden = true;

    document.getElementById(
        "admin-audit-refresh"
    ).disabled = false;

    document.getElementById(
        "admin-security-filter-form"
    ).reset();

}

// ULTRON ADMIN MEMBER DIRECTORY

let adminMemberRecords = [];

async function loadAdminMembers() {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    const requestToken = adminAccessToken;

    const status = document.getElementById(
        "admin-member-directory-status"
    );

    const refreshButton = document.getElementById(
        "admin-member-refresh"
    );

    if (refreshButton.disabled) return;

    refreshButton.disabled = true;

    status.textContent = "Loading member records...";

    try {

        const response = await fetch(
            "/api/auth/admin/members",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${requestToken}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (adminAccessToken !== requestToken) {
            return;
        }

        if (!response.ok || !data.success) {

            throw new Error("Member lookup failed");

        }

        adminMemberRecords = Array.isArray(data.members)
            ? data.members
            : [];

        renderAdminMembers();

        filterAdminMembers();

        await loadAdminMemberStatistics();

    } catch (error) {

        if (adminAccessToken !== requestToken) {
            return;
        }

        adminMemberRecords = [];

        renderAdminMembers([]);

        [
            "admin-member-total",
            "admin-member-active",
            "admin-member-blocked",
            "admin-member-today"
        ].forEach(id => {

            document.getElementById(id).textContent = "—";

        });

        status.textContent =
            "Unable to load member records.";

    } finally {

        if (adminAccessToken === requestToken) {

            refreshButton.disabled = false;

        }

    }

}

function renderAdminMembers(records = adminMemberRecords) {

    const tableBody = document.getElementById(
        "admin-member-table-body"
    );

    tableBody.replaceChildren();

    if (records.length === 0) {

        const row = tableBody.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 7;
        cell.textContent = "No member records found.";

        return;

    }

    records.forEach(member => {

        const row = tableBody.insertRow();

        const joiningDate = new Date(
            member.created_at
        ).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: false
        });

        const values = [
            member.member_id,
            member.full_name,
            member.country || "—",
            joiningDate,
            member.status
        ];

        values.forEach(value => {

            const cell = row.insertCell();

            cell.textContent = String(value);

        });

        const actionCell = row.insertCell();

        // VIEW DETAILS BUTTON

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.className = "admin-member-view-btn";
        viewButton.textContent = "View Details";

        viewButton.addEventListener("click", () => {

            viewAdminMemberDetails(member.member_id);

        });

        actionCell.appendChild(viewButton);

        // TEST ACCOUNT STATUS BUTTON

        if (member.member_id === "UL100001") {

            const statusButton = document.createElement("button");

            statusButton.type = "button";

            const isBlocked = member.status === "BLOCKED";

            statusButton.textContent = isBlocked
                ? "Unblock"
                : "Block";

            statusButton.className = isBlocked
                ? "admin-member-unblock-btn"
                : "admin-member-block-btn";

            statusButton.addEventListener("click", () => {

                updateTestAccountStatus(
                    member.member_id,
                    isBlocked ? "ACTIVE" : "BLOCKED"
                );

            });

            actionCell.appendChild(statusButton);

        }

    });

}

async function loadAdminMemberStatistics() {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    const requestToken = adminAccessToken;

    try {

        const response = await fetch(
            "/api/auth/admin/members/statistics",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${requestToken}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (adminAccessToken !== requestToken) {
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error("Statistics lookup failed");
        }

        const statistics = data.statistics;

        document.getElementById(
            "admin-member-total"
        ).textContent = statistics.total;

        document.getElementById(
            "admin-member-active"
        ).textContent = statistics.active;

        document.getElementById(
            "admin-member-blocked"
        ).textContent = statistics.blocked;

        document.getElementById(
            "admin-member-today"
        ).textContent = statistics.today;

    } catch (error) {

        if (adminAccessToken !== requestToken) {
            return;
        }

        [
            "admin-member-total",
            "admin-member-active",
            "admin-member-blocked",
            "admin-member-today"
        ].forEach(id => {

            document.getElementById(id).textContent = "—";

        });

        console.error("Member statistics unavailable");

    }

}

function filterAdminMembers() {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    const search = document.getElementById(
        "admin-member-search"
    ).value.trim().toLowerCase();

    const accountStatus = document.getElementById(
        "admin-member-status"
    ).value;

    const fromDate = document.getElementById(
        "admin-member-from-date"
    ).value;

    const toDate = document.getElementById(
        "admin-member-to-date"
    ).value;

    if (fromDate && toDate && fromDate > toDate) {

        alert("Invalid date range.");

        return;

    }

    const filteredMembers = adminMemberRecords.filter(member => {

        const memberId = String(
            member.member_id || ""
        ).toLowerCase();

        const fullName = String(
            member.full_name || ""
        ).toLowerCase();

        const joiningDate = new Date(
            new Date(member.created_at).getTime()
            + 19800000
        ).toISOString().slice(0, 10);

        const matchesSearch =
            !search ||
            memberId.includes(search) ||
            fullName.includes(search);

        const matchesStatus =
            accountStatus === "all" ||
            member.status === accountStatus;

        const matchesFrom =
            !fromDate || joiningDate >= fromDate;

        const matchesTo =
            !toDate || joiningDate <= toDate;

        return (
            matchesSearch &&
            matchesStatus &&
            matchesFrom &&
            matchesTo
        );

    });

    renderAdminMembers(filteredMembers);

    document.getElementById(
        "admin-member-directory-status"
    ).textContent =
        `${filteredMembers.length} of ${adminMemberRecords.length} records shown.`;

}

// ADMIN MEMBER DIRECTORY CONTROLS

document.getElementById(
    "admin-member-refresh"
).addEventListener("click", () => {

    loadAdminMembers();

});

document.getElementById(
    "admin-member-search-form"
).addEventListener("submit", event => {

    event.preventDefault();

    filterAdminMembers();

});

document.getElementById(
    "admin-member-search-form"
).addEventListener("reset", () => {

    setTimeout(() => {

        filterAdminMembers();

    }, 0);

});

function clearAdminMembers() {

    adminMemberRecords = [];

    renderAdminMembers([]);

    [
        "admin-member-total",
        "admin-member-active",
        "admin-member-blocked",
        "admin-member-today"
    ].forEach(id => {

        document.getElementById(id).textContent = "—";

    });

    document.getElementById(
        "admin-member-directory-status"
    ).textContent = "Member records not loaded.";

    document.getElementById(
        "admin-members-link"
    ).hidden = true;

    document.getElementById(
        "admin-member-refresh"
    ).disabled = false;

    document.getElementById(
        "admin-member-search-form"
    ).reset();

}

// ADMIN TEST MEMBER DETAILS

async function viewAdminMemberDetails(memberId) {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    const requestToken = adminAccessToken;

    try {

        const response = await fetch(
            `/api/auth/admin/members/details/${encodeURIComponent(memberId)}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${requestToken}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (adminAccessToken !== requestToken) {
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error("Member details unavailable");
        }

        const member = data.member;

        const formatDate = value => {

            return value
                ? new Date(value).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour12: false
                })
                : "—";

        };

        alert([
            "ULTRON — MEMBER DETAILS",
            "",
            `Member ID: ${member.member_id}`,
            `Full Name: ${member.full_name}`,
            `Country: ${member.country || "—"}`,
            `Status: ${member.status}`,
            `Joining Date: ${formatDate(member.created_at)}`,
            `Last Updated: ${formatDate(member.updated_at)}`
        ].join("\n"));

    } catch (error) {

        if (adminAccessToken !== requestToken) {
            return;
        }

        alert("Unable to load member details.");

    }

}

// LOCAL TEST ACCOUNT STATUS UPDATE

async function updateTestAccountStatus(memberId, newStatus) {

    if (
        !adminAccessToken ||
        authenticatedAdmin?.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    if (memberId !== "UL100001") {

        alert("Account management not permitted.");

        return;

    }

    if (!["ACTIVE", "BLOCKED"].includes(newStatus)) {
        return;
    }

    const requestToken = adminAccessToken;

    const action = newStatus === "BLOCKED"
        ? "Block"
        : "Unblock";

    const confirmed = confirm(
        `${action} test account ${memberId}?`
    );

    if (!confirmed) return;

    try {

        const response = await fetch(
            `/api/auth/admin/members/${encodeURIComponent(memberId)}/status`,
            {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${requestToken}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                }),
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (adminAccessToken !== requestToken) {
            return;
        }

        if (!response.ok || !data.success) {

            throw new Error("Account status update failed");

        }

        alert(data.message);

        await loadAdminMembers();

    } catch (error) {

        if (adminAccessToken !== requestToken) {
            return;
        }

        alert("Unable to update test account status.");

    }

}

// ==========================================
// ULTRON V14 - MEMBER WALLET INTEGRATION
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

let ultronWalletData = new Map();
let ultronWalletRequest = 0;
let ultronTransactionRequest = 0;

const ultronIncomeTypes = [
    "IGNITE",
    "INFINITY",
    "PULSE",
    "SYNERGY",
    "PRESTIGE"
];

// FORMAT USDT WITHOUT FLOATING POINT

function formatUltronUSDT(value) {
    const text = String(value);

    if (!/^\d+(\.\d{1,8})?$/.test(text)) {
        return "Unavailable";
    }

    const [whole, fraction = ""] = text.split(".");

    const decimal = fraction
        .padEnd(2, "0")
        .replace(/0+$/, "")
        .padEnd(2, "0");

    const formatted = whole.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        ","
    );

    return `${formatted}.${decimal} USDT`;
}

// UPDATE FINANCIAL ELEMENTS

function setUltronWalletText(selector, value) {
    memberDashboard.querySelectorAll(selector)
        .forEach(element => {
            element.textContent = value;
            element.setAttribute(
                "data-private-balance",
                ""
            );
        });
}

// RENDER AVAILABLE TRANSFER BALANCE

function renderUltronTransferBalance() {
    const selected = document.getElementById(
        "transfer-wallet"
    )?.value.toUpperCase();

    const wallet = ultronWalletData.get(selected);

    const amount = wallet
        ? formatUltronUSDT(wallet.available_balance)
        : "—";

    setUltronWalletText(
        "#wallet-transfer-form .portal-notice:first-of-type",
        `Available Balance: ${amount}`
    );

    updateBalanceVisibility();
}

// RENDER WALLET BALANCES

function renderUltronWallets() {
    const withdrawal =
        ultronWalletData.get("WITHDRAWAL");

    const deposit =
        ultronWalletData.get("DEPOSIT");

    setUltronWalletText(
        "#dashboard-home .withdrawal-overview h2",
        withdrawal
            ? formatUltronUSDT(withdrawal.balance)
            : "—"
    );

    setUltronWalletText(
        "#page-transfer .withdrawal-overview h2",
        withdrawal
            ? formatUltronUSDT(withdrawal.balance)
            : "—"
    );

    setUltronWalletText(
        "#page-withdrawal .withdrawal-overview h2",
        withdrawal
            ? formatUltronUSDT(
                withdrawal.available_balance
            )
            : "—"
    );

    setUltronWalletText(
        "#page-deposit .withdrawal-overview h2",
        deposit
            ? formatUltronUSDT(deposit.balance)
            : "—"
    );

    ultronIncomeTypes.forEach(type => {
        const wallet = ultronWalletData.get(type);

        const card = type.toLowerCase();

        const amount = wallet
            ? formatUltronUSDT(wallet.balance)
            : "—";

        setUltronWalletText(
            `#dashboard-home .${card}-card h2`,
            amount
        );

        setUltronWalletText(
            `#page-income .${card}-card .income-detail-row h2`,
            amount
        );
    });

    // Lifetime income is not implemented yet.

    setUltronWalletText(
        "#dashboard-home .total-card h2",
        "—"
    );

    renderUltronTransferBalance();

    updateBalanceVisibility();
}

// WALLET STATUS

function setUltronWalletStatus(message) {
    const element = document.getElementById(
        "ultron-wallet-status"
    );

    if (element) {
        element.textContent = message;
    }
}

// LOAD WALLET BALANCES

async function loadUltronWallets() {
    if (!memberAccessToken) return;

    const token = memberAccessToken;
    const requestId = ++ultronWalletRequest;

    ultronWalletData.clear();
    renderUltronWallets();

    setUltronWalletStatus("Loading wallet balances...");

    try {
        const response = await fetch(
            "/api/wallet/balances",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (
            token !== memberAccessToken ||
            requestId !== ultronWalletRequest
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.is_simulation !== true ||
            data.member_id !== authenticatedMember?.member_id ||
            !Array.isArray(data.wallets)
        ) {
            throw new Error("Wallet loading failed");
        }

        ultronWalletData = new Map(
            data.wallets.map(wallet => [
                wallet.wallet_type,
                wallet
            ])
        );

        renderUltronWallets();

        setUltronWalletStatus(
            "Wallet balances updated"
        );

    } catch {
        if (
            token !== memberAccessToken ||
            requestId !== ultronWalletRequest
        ) return;

        ultronWalletData.clear();
        renderUltronWallets();

        setUltronWalletStatus(
            "Wallet service unavailable. Please login again."
        );
    }
}

// TRANSACTION TABLE MESSAGE

function showUltronTransactionMessage(message) {
    const body = document.getElementById(
        "transaction-history-body"
    );

    if (!body) return;

    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 8;
    cell.textContent = message;

    row.appendChild(cell);
    body.appendChild(row);
}

// LOAD TRANSACTION HISTORY

async function loadUltronTransactions() {
    if (!memberAccessToken) return;

    const token = memberAccessToken;
    const requestId = ++ultronTransactionRequest;

    showUltronTransactionMessage(
        "Loading transactions..."
    );

    try {
        const response = await fetch(
            "/api/wallet/transactions",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (
            token !== memberAccessToken ||
            requestId !== ultronTransactionRequest
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.is_simulation !== true ||
            !Array.isArray(data.transactions)
        ) {
            throw new Error("Transaction loading failed");
        }

        const body = document.getElementById(
            "transaction-history-body"
        );

        if (!body) return;

        body.replaceChildren();

        if (data.transactions.length === 0) {
            showUltronTransactionMessage(
                "No transactions available."
            );
            return;
        }

        data.transactions.forEach(transaction => {
            const row = document.createElement("tr");

            const date = new Date(
                transaction.created_at
            ).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata"
            });

            const values = [
                transaction.id,
                date,
                transaction.reference_type,
                transaction.wallet_name,
                transaction.transaction_type,
                formatUltronUSDT(transaction.amount),
                "Completed",
                transaction.reference_id
            ];

            values.forEach((value, index) => {
                const cell = document.createElement("td");

                cell.textContent = String(value ?? "—");

                if (index === 5) {
                    cell.setAttribute(
                        "data-private-balance",
                        ""
                    );
                }

                row.appendChild(cell);
            });

            body.appendChild(row);
        });

        updateBalanceVisibility();

    } catch {
        if (
            token !== memberAccessToken ||
            requestId !== ultronTransactionRequest
        ) return;

        showUltronTransactionMessage(
            "Transaction service unavailable."
        );
    }
}

// CLEAR MEMBER WALLET INFORMATION

function clearUltronWallets() {
    ultronWalletRequest++;
    ultronTransactionRequest++;

    ultronWalletData.clear();

    renderUltronWallets();

    showUltronTransactionMessage(
        "No transactions available."
    );

    setUltronWalletStatus("—");
}

// TRANSFER WALLET SELECTION

document.getElementById(
    "transfer-wallet"
)?.addEventListener(
    "change",
    renderUltronTransferBalance
);

// INITIALIZE WALLET DISPLAY

clearUltronWallets();

console.log("ULTRON V14 Wallet Integration Ready");

// ==========================================
// ULTRON V15 - DEPOSIT INTEGRATION
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

const ultronDepositForm =
    document.getElementById("deposit-form");

const ultronDepositButton =
    document.getElementById("deposit-submit-button");

let ultronDepositHistoryRequest = 0;
let ultronDepositSubmitRequest = 0;

// DEPOSIT MESSAGE

function setUltronDepositMessage(message) {
    document.getElementById(
        "deposit-message"
    ).textContent = message;
}

// HISTORY MESSAGE

function showUltronDepositHistoryMessage(message) {

    const body = document.getElementById(
        "deposit-history-body"
    );

    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.textContent = message;

    row.appendChild(cell);
    body.appendChild(row);
}

// LOAD DEPOSIT HISTORY

async function loadUltronDepositHistory() {

    if (!memberAccessToken) return;

    const token = memberAccessToken;

    const requestId =
        ++ultronDepositHistoryRequest;

    showUltronDepositHistoryMessage(
        "Loading deposit history..."
    );

    try {

        const response = await fetch(
            "/api/deposit/history",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (
            token !== memberAccessToken ||
            requestId !== ultronDepositHistoryRequest
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.is_simulation !== true ||
            !Array.isArray(data.deposits)
        ) {
            throw new Error("History unavailable");
        }

        const body = document.getElementById(
            "deposit-history-body"
        );

        body.replaceChildren();

        if (data.deposits.length === 0) {

            showUltronDepositHistoryMessage(
                "No deposit records available."
            );

            return;
        }

        data.deposits.forEach(deposit => {

            const row = document.createElement("tr");

            const date = new Date(
                deposit.created_at
            ).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata"
            });

            const values = [
              date,
              deposit.currency,
            `${deposit.amount} ${deposit.currency}`,
              formatUltronUSDT(deposit.converted_amount),
             deposit.network,
              deposit.transaction_hash,
              deposit.status
              ];

            values.forEach((value, index) => {

                const cell =
                    document.createElement("td");

                cell.textContent =
                    String(value ?? "—");

                if (index === 2 || index === 3) {
                    cell.setAttribute(
                        "data-private-balance",
                        ""
                    );
                }

                row.appendChild(cell);
            });

            body.appendChild(row);
        });

        updateBalanceVisibility();

    } catch {

        if (
            token !== memberAccessToken ||
            requestId !== ultronDepositHistoryRequest
        ) return;

        showUltronDepositHistoryMessage(
            "Deposit history unavailable."
        );
    }
}

// SUBMIT DEPOSIT

ultronDepositForm.addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        if (!memberAccessToken) return;

        if (ultronDepositButton.disabled) return;

        const amount = document.getElementById(
            "deposit-amount"
        ).value.trim();

        const currency = document.getElementById(
    "deposit-currency"
).value;

        const address = document.getElementById(
            "deposit-wallet-address"
        ).value.trim();

        const hash = document.getElementById(
            "deposit-transaction-hash"
        ).value.trim();

        const confirmed = document.getElementById(
            "deposit-simulation-confirm"
        ).checked;

        if (!/^\d{1,16}$/.test(amount)) {

        setUltronDepositMessage(
           "Deposit amount must be a whole number."
       );

       return;
       }

      const units = BigInt(amount);

     if (units < 5n) {

      setUltronDepositMessage(
        `Minimum deposit is 5 ${currency}.`
      );

      return;
    }

        if (
    !/^sim-wallet-[0-9a-f]{40}$/.test(address) ||
    !/^sim-tx-[0-9a-f]{64}$/.test(hash)
) {

            setUltronDepositMessage(
               "Enter valid simulation wallet and transaction references."
            );

            return;
        }

        if (!confirmed) {

            setUltronDepositMessage(
                "Simulation confirmation required."
            );

            return;
        }

        const token = memberAccessToken;

        const requestId =
            ++ultronDepositSubmitRequest;

        ultronDepositButton.disabled = true;

        ultronDepositButton.textContent =
            "Submitting...";

        setUltronDepositMessage(
            "Submitting deposit..."
        );

        try {

            const response = await fetch(
                "/api/deposit/submit",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },

                    body: JSON.stringify({
                    amount,
                    currency,
                    wallet_address: address,
                    transaction_hash: hash,
                    is_simulation: true
                  })
                }
            );

            const data = await response.json();

            if (
                token !== memberAccessToken ||
                requestId !== ultronDepositSubmitRequest
            ) return;

            if (
                !response.ok ||
                !data.success ||
                data.is_simulation !== true
            ) {

                setUltronDepositMessage(
                    data.message ||
                    "Deposit submission failed."
                );

                return;
            }

            ultronDepositForm.reset();

            setUltronDepositMessage(
                "Deposit submitted successfully. " +
                "Awaiting approval."
            );

            await loadUltronDepositHistory();

        } catch {

            if (
                token !== memberAccessToken ||
                requestId !== ultronDepositSubmitRequest
            ) return;

            setUltronDepositMessage(
                "Connection error. Check deposit history " +
                "before retrying."
            );

        } finally {

            if (
                token === memberAccessToken &&
                requestId === ultronDepositSubmitRequest
            ) {

                ultronDepositButton.disabled = false;

                ultronDepositButton.textContent =
                    "Submit Deposit";
            }
        }
    }
);

// CLEAR DEPOSIT DATA ON LOGOUT

function clearUltronDepositData() {

    ultronDepositHistoryRequest++;
    ultronDepositSubmitRequest++;

    ultronDepositForm.reset();

    ultronDepositButton.disabled = false;

    ultronDepositButton.textContent =
        "Submit Deposit";

    setUltronDepositMessage("");

    showUltronDepositHistoryMessage(
        "No deposit records available."
    );
}

console.log("ULTRON V15 Deposit Integration Ready");

// ==========================================
// ULTRON MULTI-CURRENCY DEPOSIT
// FIXED 1:1 SIMULATION CONVERSION
// ==========================================

function updateUltronDepositConversion() {

    const currency = document.getElementById(
        "deposit-currency"
    ).value;

    const amountInput = document.getElementById(
        "deposit-amount"
    );

    document.getElementById(
        "deposit-amount-label"
    ).textContent =
        `Deposit Amount (${currency})`;

    amountInput.placeholder =
         `Minimum 5 ${currency} - Whole numbers only`;

    document.getElementById(
        "deposit-conversion-rate"
    ).textContent =
        `Conversion Rate: 1 ${currency} = 1 USDT`;
}

document.getElementById(
    "deposit-currency"
).addEventListener(
    "change",
    updateUltronDepositConversion
);

document.getElementById(
    "deposit-amount"
).addEventListener(
    "input",
    updateUltronDepositConversion
);

ultronDepositForm.addEventListener(
    "reset",
    () => {
        queueMicrotask(
            updateUltronDepositConversion
        );
    }
);

updateUltronDepositConversion();

console.log(
    "ULTRON Multi-Currency Deposit Ready"
);

clearUltronDepositData();


// ==========================================
// ULTRON V16 - ADMIN DEPOSIT MANAGEMENT
// SIMULATION ONLY - NO REAL FUNDS
// ==========================================

let adminDepositRecords = [];
let adminSelectedDeposit = null;
let adminDepositListRequest = 0;
let adminDepositDetailsRequest = 0;
let adminDepositReviewRequest = 0;
let adminDepositReviewBusy = false;

function adminDepositElement(id) {
    return document.getElementById(id);
}

function setAdminDepositText(id, value) {
    adminDepositElement(id).textContent = value;
}

function canManageAdminDeposits() {
    return Boolean(
        adminAccessToken &&
        authenticatedAdmin?.role === "SUPER_ADMIN" &&
        authenticatedAdmin?.status === "ACTIVE"
    );
}

// DEPOSIT TABLE MESSAGE

function showAdminDepositTableMessage(message) {

    const body = adminDepositElement(
        "admin-deposit-table-body"
    );

    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 10;
    cell.textContent = message;

    row.appendChild(cell);
    body.appendChild(row);

}

// IST DATE

function getAdminDepositISTDate(value) {

    const date = new Date(value);

    return new Date(
        date.getTime() + 330 * 60000
    ).toISOString().slice(0, 10);

}

// DEPOSIT STATISTICS

function renderAdminDepositStatistics() {

    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let total = 0n;

    for (const deposit of adminDepositRecords) {

        if (deposit.status === "PENDING") {
            pending++;
        }

        if (deposit.status === "REJECTED") {
            rejected++;
        }

        if (deposit.status === "APPROVED") {

            approved++;

            const [whole, fraction = ""] =
                String(deposit.converted_amount).split(".");

            total += BigInt(whole) * 100000000n
                + BigInt(fraction.padEnd(8, "0"));

        }

    }

    const amount =
        `${total / 100000000n}.` +
        String(total % 100000000n).padStart(8, "0");

    setAdminDepositText(
        "admin-deposit-total",
        formatUltronUSDT(amount)
    );

    setAdminDepositText(
        "admin-deposit-pending", pending
    );

    setAdminDepositText(
        "admin-deposit-approved", approved
    );

    setAdminDepositText(
        "admin-deposit-rejected", rejected
    );

}

// FILTER AND RENDER DEPOSITS

function renderAdminDepositRecords() {

    const search = adminDepositElement(
        "admin-deposit-search"
    ).value.trim().toLowerCase();

    const currency = adminDepositElement(
        "admin-deposit-currency"
    ).value.toUpperCase();

    const status = adminDepositElement(
        "admin-deposit-status"
    ).value.toUpperCase();

    const fromDate = adminDepositElement(
        "admin-deposit-from-date"
    ).value;

    const toDate = adminDepositElement(
        "admin-deposit-to-date"
    ).value;

    if (fromDate && toDate && fromDate > toDate) {

        setAdminDepositText(
            "admin-deposit-list-message",
            "Invalid date range."
        );

        showAdminDepositTableMessage(
            "Please correct the date filters."
        );

        return;

    }

    const records = adminDepositRecords.filter(deposit => {

        const date = getAdminDepositISTDate(
            deposit.created_at
        );

        const searchable = [
            deposit.id,
            deposit.member?.member_id,
            deposit.member?.full_name,
            deposit.transaction_hash,
            deposit.wallet_address
        ].join(" ").toLowerCase();

        return (
            (!search || searchable.includes(search)) &&
            (currency === "ALL" || deposit.currency === currency) &&
            (status === "ALL" || deposit.status === status) &&
            (!fromDate || date >= fromDate) &&
            (!toDate || date <= toDate)
        );

    });

    const body = adminDepositElement(
        "admin-deposit-table-body"
    );

    body.replaceChildren();

    setAdminDepositText(
        "admin-deposit-list-message",
        `Showing ${records.length} of ${adminDepositRecords.length} loaded records (latest 100).`
    );

    if (!records.length) {

        showAdminDepositTableMessage(
            "No matching deposit records."
        );

        return;

    }

    for (const deposit of records) {

        const row = document.createElement("tr");

        const values = [
            deposit.id,
            deposit.member?.member_id || "Unavailable",
            new Date(deposit.created_at).toLocaleString(
                "en-IN",
                { timeZone: "Asia/Kolkata" }
            ),
            deposit.currency,
            deposit.network,
            `${deposit.amount} ${deposit.currency}`,
            formatUltronUSDT(deposit.converted_amount),
            deposit.transaction_hash,
            deposit.status
        ];

        for (const value of values) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        }

        const actionCell = document.createElement("td");
        const button = document.createElement("button");

        button.type = "button";
        button.className = "portal-submit";
        button.textContent = "View";
        button.disabled = adminDepositReviewBusy;

        button.addEventListener("click", () => {

            loadAdminDepositDetails(deposit.id);

        });

        actionCell.appendChild(button);
        row.appendChild(actionCell);
        body.appendChild(row);

    }

}

// LOAD DEPOSITS FROM DATABASE

async function loadAdminDeposits() {

    if (!canManageAdminDeposits()) return;

    const token = adminAccessToken;
    const requestId = ++adminDepositListRequest;

    adminDepositRecords = [];

    [
        "admin-deposit-total",
        "admin-deposit-pending",
        "admin-deposit-approved",
        "admin-deposit-rejected"
    ].forEach(id => setAdminDepositText(id, "—"));

    showAdminDepositTableMessage("Loading deposits...");

    setAdminDepositText(
        "admin-deposit-list-message",
        "Loading simulation records..."
    );

    try {

        const response = await fetch(
            "/api/admin/deposits?status=ALL",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (
            token !== adminAccessToken ||
            requestId !== adminDepositListRequest
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.is_simulation !== true ||
            !Array.isArray(data.deposits) ||
            data.deposits.some(d => d.is_simulation !== true)
        ) {
            throw new Error("Deposit lookup failed");
        }

        adminDepositRecords = data.deposits;

        renderAdminDepositStatistics();
        renderAdminDepositRecords();

    } catch {

        if (
            token !== adminAccessToken ||
            requestId !== adminDepositListRequest
        ) return;

        adminDepositRecords = [];

        showAdminDepositTableMessage(
            "Deposit records unavailable."
        );

        setAdminDepositText(
            "admin-deposit-list-message",
            "Unable to load deposits."
        );

    }

}

// REVIEW BUTTON CONTROL

function updateAdminDepositReviewButtons() {

    const pending =
        canManageAdminDeposits() &&
        adminSelectedDeposit?.status === "PENDING" &&
        !adminDepositReviewBusy;

    adminDepositElement(
        "admin-deposit-approve"
    ).disabled = !pending ||
        adminSelectedDeposit?.member?.status !== "ACTIVE";

    adminDepositElement(
        "admin-deposit-reject"
    ).disabled = !pending;

    adminDepositElement(
        "admin-deposit-remarks"
    ).disabled = !pending;

}

// CLEAR SELECTED DEPOSIT

function clearAdminSelectedDeposit() {

    adminSelectedDeposit = null;

    adminDepositElement(
        "admin-selected-deposit"
    ).value = "No deposit selected";

    [
        "admin-review-member",
        "admin-review-name",
        "admin-review-member-status",
        "admin-review-currency",
        "admin-review-network",
        "admin-review-amount",
        "admin-review-converted",
        "admin-review-status"
    ].forEach(id => setAdminDepositText(id, "—"));

    [
        "admin-review-wallet",
        "admin-review-hash",
        "admin-deposit-remarks"
    ].forEach(id => {

        adminDepositElement(id).value = "";

    });

    setAdminDepositText(
        "admin-deposit-review-message", ""
    );

    updateAdminDepositReviewButtons();

}

// LOAD DEPOSIT DETAILS

async function loadAdminDepositDetails(depositId) {

    if (
        !canManageAdminDeposits() ||
        adminDepositReviewBusy
    ) return;

    const token = adminAccessToken;
    const requestId = ++adminDepositDetailsRequest;

    clearAdminSelectedDeposit();

    setAdminDepositText(
        "admin-deposit-review-message",
        "Loading deposit details..."
    );

    try {

        const response = await fetch(
            `/api/admin/deposits/${encodeURIComponent(depositId)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (
            token !== adminAccessToken ||
            requestId !== adminDepositDetailsRequest
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.is_simulation !== true ||
            data.deposit?.is_simulation !== true ||
            data.deposit.id !== depositId
        ) {
            throw new Error("Deposit details unavailable");
        }

        const deposit = data.deposit;

        adminSelectedDeposit = deposit;

        adminDepositElement(
            "admin-selected-deposit"
        ).value = deposit.id;

        const fields = {
            "admin-review-member":
                deposit.member?.member_id || "Unavailable",
            "admin-review-name":
                deposit.member?.full_name || "Unavailable",
            "admin-review-member-status":
                deposit.member?.status || "Unavailable",
            "admin-review-currency": deposit.currency,
            "admin-review-network": deposit.network,
            "admin-review-amount":
                `${deposit.amount} ${deposit.currency}`,
            "admin-review-converted":
                formatUltronUSDT(deposit.converted_amount),
            "admin-review-status": deposit.status
        };

        for (const [id, value] of Object.entries(fields)) {

            setAdminDepositText(id, value);

        }

        adminDepositElement(
            "admin-review-wallet"
        ).value = deposit.wallet_address;

        adminDepositElement(
            "admin-review-hash"
        ).value = deposit.transaction_hash;

        adminDepositElement(
            "admin-deposit-remarks"
        ).value = deposit.rejection_reason || "";

        setAdminDepositText(
            "admin-deposit-review-message",
            "Simulation record loaded."
        );

        updateAdminDepositReviewButtons();

        adminDepositElement(
            "admin-deposit-review-panel"
        ).scrollIntoView({ behavior: "smooth" });

    } catch {

        if (
            token !== adminAccessToken ||
            requestId !== adminDepositDetailsRequest
        ) return;

        clearAdminSelectedDeposit();

        setAdminDepositText(
            "admin-deposit-review-message",
            "Unable to load deposit details."
        );

    }

}

// APPROVE OR REJECT DEPOSIT

async function submitAdminDepositReview(action) {

    if (
        !canManageAdminDeposits() ||
        adminDepositReviewBusy ||
        adminSelectedDeposit?.status !== "PENDING" ||
        !["APPROVED", "REJECTED"].includes(action)
    ) return;

    const deposit = adminSelectedDeposit;

    if (
        action === "APPROVED" &&
        deposit.member?.status !== "ACTIVE"
    ) return;

    const reason = adminDepositElement(
        "admin-deposit-remarks"
    ).value.trim();

    if (
        action === "REJECTED" &&
        (!reason || reason.length > 500)
    ) {

        setAdminDepositText(
            "admin-deposit-review-message",
            "Enter a valid rejection reason."
        );

        return;

    }

    const confirmation = action === "APPROVED"
        ? `Approve ${deposit.converted_amount} simulated USDT? No real funds.`
        : "Reject this simulated deposit?";

    if (!window.confirm(confirmation)) return;

    const token = adminAccessToken;
    const requestId = ++adminDepositReviewRequest;

    adminDepositReviewBusy = true;

    updateAdminDepositReviewButtons();

    renderAdminDepositRecords();

    setAdminDepositText(
        "admin-deposit-review-message",
        "Processing deposit review..."
    );

    let resultMessage = "";

    try {

        const response = await fetch(
            `/api/admin/deposits/${encodeURIComponent(deposit.id)}/review`,
            {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    action,
                    reason: action === "REJECTED"
                        ? reason
                        : null
                })
            }
        );

        const data = await response.json();

        if (
            token !== adminAccessToken ||
            requestId !== adminDepositReviewRequest
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.is_simulation !== true ||
            data.status !== action ||
            data.deposit_id !== deposit.id
        ) {

            resultMessage =
                data.message || "Deposit review failed.";

        } else {

            resultMessage = data.message;

        }

    } catch {

        resultMessage =
            "Connection error. Check deposit status before retrying.";

    } finally {

        if (
            token === adminAccessToken &&
            requestId === adminDepositReviewRequest
        ) {

            adminDepositReviewBusy = false;

            clearAdminSelectedDeposit();

            setAdminDepositText(
                "admin-deposit-review-message",
                resultMessage
            );

            await loadAdminDeposits();

        }

    }

}

// CLEAR ADMIN DEPOSIT DATA ON LOGOUT

function clearAdminDepositData() {

    adminDepositListRequest++;
    adminDepositDetailsRequest++;
    adminDepositReviewRequest++;

    adminDepositRecords = [];
    adminDepositReviewBusy = false;

    adminDepositElement(
        "admin-deposit-filter-form"
    ).reset();

    clearAdminSelectedDeposit();

    [
        "admin-deposit-total",
        "admin-deposit-pending",
        "admin-deposit-approved",
        "admin-deposit-rejected"
    ].forEach(id => setAdminDepositText(id, "—"));

    showAdminDepositTableMessage(
        "No deposit records loaded."
    );

    setAdminDepositText(
        "admin-deposit-list-message",
        "Latest 100 simulation records"
    );

}

// DEPOSIT FILTER EVENTS

adminDepositElement(
    "admin-deposit-filter-form"
).addEventListener("submit", event => {

    event.preventDefault();

    if (!canManageAdminDeposits()) return;

    loadAdminDeposits();

});

adminDepositElement(
    "admin-deposit-filter-form"
).addEventListener("reset", () => {

    queueMicrotask(() => {

        if (canManageAdminDeposits()) {
            renderAdminDepositRecords();
        }

    });

});

// REVIEW BUTTON EVENTS

adminDepositElement(
    "admin-deposit-approve"
).addEventListener("click", () => {

    submitAdminDepositReview("APPROVED");

});

adminDepositElement(
    "admin-deposit-reject"
).addEventListener("click", () => {

    submitAdminDepositReview("REJECTED");

});

clearAdminDepositData();

console.log(
    "ULTRON V16 Admin Deposit Management Ready"
);

// ULTRON V17 - Referral ID Auto Fill

function initializeUltronReferral() {

    const params = new URLSearchParams(
        window.location.search
    );

    const referralId = (params.get("ref") || "")
        .trim()
        .toUpperCase();

    const referralInput =
        document.getElementById("referral-id");

    if (!referralInput) return;

    if (/^UL[0-9]{6}$/.test(referralId)) {

        referralInput.value = referralId;

    }
}

initializeUltronReferral();

// ULTRON V17 - Automatic Referral ID

function initializeUltronReferral() {

    const params = new URLSearchParams(
        window.location.search
    );

    const referralId = (params.get("ref") || "")
        .trim()
        .toUpperCase();

    const referralInput =
        document.getElementById("referral-id");

    if (!referralInput) return;

    if (/^UL[0-9]{6}$/.test(referralId)) {
        referralInput.value = referralId;
    }
}

initializeUltronReferral();

// ULTRON V17 - Member Referral Link

function renderUltronReferralLink(memberId) {

    const idInput =
        document.getElementById("my-referral-id");

    const linkInput =
        document.getElementById("my-referral-link");

    const copyButton =
        document.getElementById("copy-referral-link");

    const message =
        document.getElementById("referral-link-message");

    if (!idInput || !linkInput || !copyButton) return;

    const validId = /^UL[0-9]{6}$/.test(memberId || "");

    idInput.value = validId ? memberId : "";

    linkInput.value = validId
        ? `${window.location.origin}/?ref=${encodeURIComponent(memberId)}`
        : "";

    copyButton.disabled = !validId;

    if (message) {
        message.textContent = "";
    }
}

document.getElementById("copy-referral-link")
    ?.addEventListener("click", async function () {

        const linkInput =
            document.getElementById("my-referral-link");

        const message =
            document.getElementById("referral-link-message");

        if (!linkInput || !linkInput.value) return;

        try {

            await navigator.clipboard.writeText(
                linkInput.value
            );

            if (message) {
                message.textContent =
                    "Referral link copied successfully.";
            }

        } catch {

            linkInput.select();

            if (message) {
                message.textContent =
                    "Please copy the selected link manually.";
            }
        }
    });

renderUltronReferralLink("");

console.log("ULTRON V17 Referral Link Ready");

// =====================================
// ULTRON V17 - REFERRAL NETWORK
// =====================================

let ultronNetworkRequest = 0;

function setNetworkText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function showNetworkTableMessage(id, message) {

    const body = document.getElementById(id);

    if (!body) return;

    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = id === "network-level-table-body" ? 5 : 4;
    cell.textContent = message;

    row.appendChild(cell);
    body.appendChild(row);
}

function appendNetworkRow(body, values) {

    const row = document.createElement("tr");

    values.forEach(value => {

        const cell = document.createElement("td");

        cell.textContent = String(value ?? "—");

        row.appendChild(cell);

    });

    body.appendChild(row);
}

function clearUltronNetwork() {

    ultronNetworkRequest++;

    setNetworkText("network-direct-members", "—");
    setNetworkText("network-total-members", "—");
    setNetworkText("network-active-members", "—");
   setNetworkText("network-blocked-members", "—");

setNetworkText("network-direct-business", "— USDT");

setNetworkText("network-total-business", "— USDT");

setNetworkText("network-lifetime-business", "— USDT");
setNetworkText("network-root-name", "—");

    setNetworkText("network-root-id", "—");
    setNetworkText("network-root-avatar", "U");

    setNetworkText("network-status-message", "");

    setNetworkText(
        "network-tree-members",
        "Network not loaded."
    );

    showNetworkTableMessage(
        "network-level-table-body",
        "Network not loaded."
    );

    showNetworkTableMessage(
        "network-direct-table-body",
        "Network not loaded."
    );
}

async function loadUltronNetwork() {

    clearUltronNetwork();

    if (!memberAccessToken || !authenticatedMember) {
        return;
    }

    const requestId = ultronNetworkRequest;
    const token = memberAccessToken;
    const member = authenticatedMember;

    setNetworkText(
        "network-status-message",
        "Loading network..."
    );

    try {

        const response = await fetch("/api/network", {
            method: "GET",
            cache: "no-store",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (
            requestId !== ultronNetworkRequest ||
            token !== memberAccessToken
        ) return;

        if (
            !response.ok ||
            !data.success ||
            data.member_id !== member.member_id ||
            !Array.isArray(data.levels) ||
            !Array.isArray(data.members)
        ) {
            throw new Error("Network unavailable");
        }

        setNetworkText(
            "network-direct-members",
            data.direct_members
        );

        setNetworkText(
            "network-total-members",
            data.total_members
        );

        setNetworkText(
            "network-active-members",
            data.active_members
        );

       setNetworkText(
    "network-blocked-members",
    data.blocked_members
);

// TEAM BUSINESS SUMMARY

setNetworkText(
    "network-direct-business",
    formatUltronUSDT(data.direct_business)
);

setNetworkText(
    "network-total-business",
    formatUltronUSDT(data.total_team_business)
);

setNetworkText(
    "network-lifetime-business",
    formatUltronUSDT(data.lifetime_team_business)
);

        setNetworkText(
            "network-root-name",
            member.full_name
        );

        setNetworkText(
            "network-root-id",
            member.member_id
        );

        setNetworkText(
            "network-root-avatar",
            member.full_name.trim().charAt(0).toUpperCase()
        );

        // Level-wise Statistics

        const levelBody = document.getElementById(
            "network-level-table-body"
        );

        levelBody.replaceChildren();

        data.levels.forEach(level => {

       appendNetworkRow(levelBody, [
        `Level ${level.level}`,
        level.total_members,
        level.active_members,
        level.blocked_members,
        formatUltronUSDT(level.simulated_business)
       ]);

   });

        // Direct Members

        const directMembers = data.members.filter(
            item => item.network_level === 1
        );

        const directBody = document.getElementById(
            "network-direct-table-body"
        );

        directBody.replaceChildren();

        if (!directMembers.length) {

            showNetworkTableMessage(
                "network-direct-table-body",
                "No direct members available."
            );

        } else {

            directMembers.forEach(item => {

                const date = new Date(item.created_at);

                const joiningDate = Number.isNaN(date.getTime())
                    ? "—"
                    : date.toLocaleDateString("en-GB", {
                        timeZone: "Asia/Kolkata",
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                    });

                appendNetworkRow(directBody, [
                    item.member_id,
                    item.full_name,
                    joiningDate,
                    item.status
                ]);

            });
        }

        // Direct Network Tree

        const tree = document.getElementById(
            "network-tree-members"
        );

        tree.replaceChildren();

        if (!directMembers.length) {

            tree.textContent =
                "No direct members available.";

        } else {

            directMembers.forEach(item => {

                const card = document.createElement("div");

                card.className = "network-member-card";

                const name = document.createElement("h3");
                name.textContent = item.full_name;

                const id = document.createElement("p");
                id.textContent = item.member_id;

                const status = document.createElement("span");

                status.textContent = item.status;

                status.className = item.status === "ACTIVE"
                    ? "network-member-active"
                    : "network-member-blocked";

                card.append(name, id, status);

                tree.appendChild(card);

            });
        }

        setNetworkText(
            "network-status-message",
            "Network updated successfully."
        );

    } catch (error) {

        if (
            requestId !== ultronNetworkRequest ||
            token !== memberAccessToken
        ) return;

        clearUltronNetwork();

        setNetworkText(
            "network-status-message",
            "Unable to load network data."
        );
    }
}

clearUltronNetwork();

console.log("ULTRON V17 Network System Ready");

// =====================================
// ULTRON V17 - ADMIN NETWORK MANAGEMENT
// =====================================

let adminNetworkRequest = 0;

let adminNetworkData = null;

function setAdminNetworkText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }
}

function setAdminNetworkTableMessage(
    id,
    columns,
    message
) {

    const body = document.getElementById(id);

    if (!body) return;

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = columns;

    cell.textContent = message;

    row.appendChild(cell);

    body.replaceChildren(row);
}

function clearAdminNetworkData() {

    adminNetworkRequest++;

    adminNetworkData = null;

    setAdminNetworkText("admin-network-total", "—");

    setAdminNetworkText("admin-network-active", "—");

    setAdminNetworkText("admin-network-direct", "—");

    setAdminNetworkText("admin-network-blocked", "—");

    setAdminNetworkText("admin-network-direct-business", "— USDT");

    setAdminNetworkText("admin-network-total-business", "— USDT");

    setAdminNetworkText("admin-network-lifetime-business", "— USDT");

    setAdminNetworkText("admin-network-root-avatar", "U");

    setAdminNetworkText(
        "admin-network-root-name",
        "Member Not Selected"
    );

    setAdminNetworkText(
        "admin-network-root-id",
        "No Member ID"
    );

    setAdminNetworkText(
        "admin-network-root-sponsor",
        "Sponsor ID: —"
    );

    setAdminNetworkText(
        "admin-network-root-status",
        "Status: —"
    );

    const tree = document.getElementById(
        "admin-network-tree-members"
    );

    if (tree) {

        tree.className = "tree-empty";

        tree.textContent =
            "Search a Member ID to view network.";

    }

    setAdminNetworkTableMessage(
        "admin-network-level-table-body",
        5,
        "Search a Member ID to view statistics."
     );

    setAdminNetworkTableMessage(
        "admin-network-table-body",
        6,
        "Search a Member ID to view network members."
    );

    setAdminNetworkText(
        "admin-network-status-message",
        ""
    );

    const memberInput = document.getElementById(
    "admin-network-member"
);

         const levelInput = document.getElementById(
        "admin-network-level"
       );

        if (memberInput) {

        memberInput.value = "";

        }

if (levelInput) {

    levelInput.value = "all";

}

    const button = document.getElementById(
        "admin-network-search-button"
    );

    if (button) {

        button.disabled = false;

    }
}

async function loadAdminMemberNetwork(memberId) {

    memberId = String(memberId || "")
        .trim()
        .toUpperCase();

    if (
        !adminAccessToken ||
        !authenticatedAdmin ||
        authenticatedAdmin.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    if (!/^UL[0-9]{6}$/.test(memberId)) {

        setAdminNetworkText(
            "admin-network-status-message",
            "Please enter a valid Member ID."
        );

        return;
    }

    const selectedLevel = document.getElementById(
        "admin-network-level"
    ).value;

    clearAdminNetworkData();

    const requestId = adminNetworkRequest;

    const requestToken = adminAccessToken;

    const memberInput = document.getElementById(
        "admin-network-member"
    );

    const levelInput = document.getElementById(
        "admin-network-level"
    );

    const button = document.getElementById(
        "admin-network-search-button"
    );

    memberInput.value = memberId;

    levelInput.value = selectedLevel;

    button.disabled = true;

    setAdminNetworkText(
        "admin-network-status-message",
        "Loading member network..."
    );

    try {

        const response = await fetch(
            `/api/admin/network/${encodeURIComponent(memberId)}`,
            {
                method: "GET",

                cache: "no-store",

                headers: {
                    Authorization: `Bearer ${requestToken}`
                }
            }
        );

        const data = await response.json();

        if (
            requestId !== adminNetworkRequest ||
            requestToken !== adminAccessToken
        ) {
            return;
        }

        if (response.status === 404) {

            throw new Error("Member not found.");

        }

        if (
            response.status === 401 ||
            response.status === 403
        ) {

            throw new Error("Admin access denied.");

        }

        if (
            !response.ok ||
            !data.success ||
            !data.member ||
            data.member.member_id !== memberId ||
            !data.statistics ||
            !Array.isArray(data.levels) ||
            !Array.isArray(data.members)
        ) {

            throw new Error(
                "Unable to load member network."
            );

        }

        adminNetworkData = data;

        renderAdminMemberNetwork();

        setAdminNetworkText(
            "admin-network-status-message",
            "Network loaded successfully."
        );

    } catch (error) {

        if (
            requestId !== adminNetworkRequest ||
            requestToken !== adminAccessToken
        ) {
            return;
        }

        clearAdminNetworkData();

        memberInput.value = memberId;

        levelInput.value = selectedLevel;

        setAdminNetworkText(
            "admin-network-status-message",
            error.message
        );

    } finally {

        if (
            requestId === adminNetworkRequest &&
            requestToken === adminAccessToken
        ) {

            button.disabled = false;

        }
    }
}

function appendAdminNetworkRow(body, values) {

    const row = document.createElement("tr");

    values.forEach(value => {

        const cell = document.createElement("td");

        cell.textContent = String(value ?? "—");

        row.appendChild(cell);

    });

    body.appendChild(row);
}


function renderAdminMemberNetwork() {

    if (!adminNetworkData) return;

    const {
        member,
        statistics,
        levels,
        members
    } = adminNetworkData;

    // NETWORK STATISTICS

    setAdminNetworkText(
        "admin-network-total",
        statistics.total_members
    );

    setAdminNetworkText(
        "admin-network-active",
        statistics.active_members
    );

    setAdminNetworkText(
        "admin-network-direct",
        statistics.direct_members
    );

    setAdminNetworkText(
        "admin-network-blocked",
        statistics.blocked_members
    );

    // ADMIN TEAM BUSINESS SUMMARY

setAdminNetworkText(
    "admin-network-direct-business",
    formatUltronUSDT(adminNetworkData.direct_business)
);

setAdminNetworkText(
    "admin-network-total-business",
    formatUltronUSDT(adminNetworkData.total_team_business)
);

setAdminNetworkText(
    "admin-network-lifetime-business",
    formatUltronUSDT(adminNetworkData.lifetime_team_business)
);

    // SELECTED MEMBER

    setAdminNetworkText(
        "admin-network-root-avatar",
        (member.full_name || "U")
            .charAt(0)
            .toUpperCase()
    );

    setAdminNetworkText(
        "admin-network-root-name",
        member.full_name
    );

    setAdminNetworkText(
        "admin-network-root-id",
        member.member_id
    );

    setAdminNetworkText(
        "admin-network-root-sponsor",
        "Sponsor ID: " +
        (member.referral_id || "Root Member")
    );

    setAdminNetworkText(
        "admin-network-root-status",
        "Status: " + member.status
    );

    // LEVEL-WISE STATISTICS

    const levelBody = document.getElementById(
        "admin-network-level-table-body"
    );

    levelBody.replaceChildren();

    levels.forEach(level => {

        appendAdminNetworkRow(levelBody, [

            "Level " + level.level,

            level.total_members,

            level.active_members,

            level.blocked_members,

            formatUltronUSDT(level.simulated_business)

        ]);

    });

    // NETWORK LEVEL FILTER

    const selectedLevel = document.getElementById(
        "admin-network-level"
    ).value;

    const filteredMembers = members.filter(item =>

        selectedLevel === "all" ||

        String(item.network_level) === selectedLevel

    );

    // NETWORK MEMBER DIRECTORY

    const memberBody = document.getElementById(
        "admin-network-table-body"
    );

    memberBody.replaceChildren();

    if (filteredMembers.length === 0) {

        setAdminNetworkTableMessage(

            "admin-network-table-body",

            6,

            "No network members found."

        );

    } else {

        filteredMembers.forEach(item => {

            const joiningDate = new Date(
                item.created_at
            ).toLocaleDateString("en-GB", {

                timeZone: "Asia/Kolkata"

            });

            appendAdminNetworkRow(memberBody, [

                item.member_id,

                item.full_name,

                item.referral_id || "—",

                "Level " + item.network_level,

                joiningDate,

                item.status

            ]);

        });

    }

    // NETWORK TREE - DIRECT MEMBERS

    const tree = document.getElementById(
        "admin-network-tree-members"
    );

    tree.replaceChildren();

    const directMembers = members.filter(
        item => item.network_level === 1
    );

    if (directMembers.length === 0) {

        tree.className = "tree-empty";

        tree.textContent =
            "No direct members available.";

        return;
    }

    tree.className = "network-tree-members";

    directMembers.forEach(item => {

        const card = document.createElement("div");

        card.className = "network-member-card";

        const name = document.createElement("h3");

        name.textContent = item.full_name;

        const id = document.createElement("p");

        id.textContent = item.member_id;

        const status = document.createElement("span");

        status.className = item.status === "ACTIVE"

            ? "network-status active"

            : "network-status blocked";

        status.textContent = item.status;

        card.append(name, id, status);

        tree.appendChild(card);

    });
}

// ADMIN NETWORK SEARCH EVENT

document.getElementById(
    "admin-network-search-form"
)?.addEventListener("submit", function (event) {

    event.preventDefault();

    const memberId = document.getElementById(
        "admin-network-member"
    ).value.trim().toUpperCase();

    loadAdminMemberNetwork(memberId);

});


// ADMIN NETWORK LEVEL FILTER

document.getElementById(
    "admin-network-level"
)?.addEventListener("change", function () {

    if (
        !adminAccessToken ||
        !authenticatedAdmin ||
        authenticatedAdmin.role !== "SUPER_ADMIN"
    ) {
        return;
    }

    if (adminNetworkData) {

        renderAdminMemberNetwork();

    }

});


// ADMIN NETWORK RESET EVENT

document.getElementById(
    "admin-network-search-form"
)?.addEventListener("reset", function (event) {

    if (!event.isTrusted) return;

    event.preventDefault();

    clearAdminNetworkData();

});

console.log("ULTRON V17 Admin Network Ready");