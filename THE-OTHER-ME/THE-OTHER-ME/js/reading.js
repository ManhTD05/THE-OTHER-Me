window.MASK_DATA = [
    {
        "name": "Người mạnh mẽ",
        "title": "Bạn không cần gồng mình mọi lúc.",
        "question": "Nếu hôm nay mệt mỏi, bạn có thể nhờ ai hỗ trợ?"
    },
    {
        "name": "Người tử tế",
        "title": "Lòng tốt cũng cần ranh giới.",
        "question": "Có lời từ chối nào bạn muốn nói một cách tử tế?"
    },
    {
        "name": "Người hoàn hảo",
        "title": "Bạn không cần hoàn hảo mới có giá trị.",
        "question": "Điều gì bạn có thể làm đủ tốt thay vì hoàn hảo?"
    },
    {
        "name": "Người vui vẻ",
        "title": "Bạn được phép không vui.",
        "question": "Bạn muốn chia sẻ cảm xúc thật với ai?"
    },
    {
        "name": "Người độc lập",
        "title": "Độc lập không có nghĩa là một mình.",
        "question": "Bạn có thể cho phép mình nhận sự hỗ trợ nào?"
    }
];
const loader = document.querySelector("#loader");
const root = document.documentElement;

// Reserve the native scrollbar width for the page behind the full-bleed intro.
// Overlay scrollbars report zero, so mobile and macOS need no compensation.
function measureEntryScrollbar() {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;left:-9999px;top:0;width:100px;height:100px;overflow:scroll;visibility:hidden;";
    document.body.appendChild(probe);
    const width = probe.offsetWidth - probe.clientWidth;
    probe.remove();
    root.style.setProperty("--entry-scrollbar-width", `${width}px`);
}
measureEntryScrollbar();
window.addEventListener("resize", () => {
    if (!loader.hidden) measureEntryScrollbar();
}, { passive: true });
const pageParts = Array.from(document.body.children).filter(el => el !== loader && el.tagName !== "SCRIPT");
document.documentElement.classList.add("js");
history.scrollRestoration = "manual";
if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
window.scrollTo(0, 0);
loader.classList.add("is-running");
document.body.classList.add("intro-lock");
pageParts.forEach(el => el.inert = true);
document.documentElement.classList.add("intro-running");
document.documentElement.classList.remove("intro-pending");
loader.focus({ preventScroll: true });
window.addEventListener("pageshow", () => {
    if (!loader.hidden)
        window.scrollTo(0, 0);
});
const magazine = document.querySelector("#magazine");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let transitionFallback;
let entering = false;
function enter() {
    if (loader.hidden)
        return;
    clearTimeout(transitionFallback);
    loader.hidden = true;
    loader.classList.remove("is-running", "entering");
    document.body.classList.remove("intro-lock");
    pageParts.forEach(el => el.inert = false);
    document.documentElement.classList.remove("intro-running");
    document.documentElement.classList.add("intro-done");
    // Reset the entry position before the next paint, after releasing the lock.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    magazine.focus({ preventScroll: true });
    progress();
    positionMask();
}
function beginTransition() {
    if (loader.hidden || entering)
        return;
    entering = true;
    if (reducedMotion.matches) {
        enter();
        return;
    }
    // The cover settles while the intro fades, not after it disappears.
    magazine.classList.add("opened");
    loader.classList.add("entering");
    // Safety net only: normal completion follows the actual CSS animation.
    transitionFallback = setTimeout(enter, 760);
}
loader.addEventListener("animationend", event => {
    if (event.target === loader && event.animationName === "open-curtain")
        enter();
});
reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && entering)
        enter();
});
// Decode the opening art, including the CSS backgrounds. Keep later images lazy.
const openingArt = Array.from(document.querySelectorAll("#loader img, #magazine img"));
const backgroundArt = ["assets/photos/curtain.webp", "assets/art/portrait.webp", "assets/art/closed.webp"].map(src => {
    const image = new Image();
    image.src = src;
    return image;
});
const ready = Promise.allSettled([
    ...openingArt.concat(backgroundArt).map(image => image.decode()),
    document.fonts.ready
]);
// Preload in the background, but do not block the visitor after they interact.
let requested = false;
ready.catch(() => { });
function requestEntry() {
    if (requested || entering || loader.hidden)
        return;
    requested = true;
    loader.classList.add("entry-requested");
    requestAnimationFrame(beginTransition);
}
loader.addEventListener("click", requestEntry);
document.querySelector("#introEnter")?.addEventListener("click", requestEntry);
// Consume the gesture that opens the intro, including its remaining inertia.
// A new wheel gesture after a short quiet period scrolls the page normally.
let lastEntryWheel = -Infinity;
const wheelQuietPeriod = 180;
window.addEventListener("wheel", event => {
    const now = performance.now();
    if (!loader.hidden || now - lastEntryWheel < wheelQuietPeriod) {
        if (event.cancelable) event.preventDefault();
        lastEntryWheel = now;
        if (!loader.hidden && (Math.abs(event.deltaY) > 2 || Math.abs(event.deltaX) > 2)) {
            requestEntry();
        }
    }
}, { capture: true, passive: false });
let dragStart = null;
loader.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0)
        return;
    dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
loader.addEventListener("pointermove", event => {
    if (!dragStart || dragStart.id !== event.pointerId)
        return;
    if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) >= 36)
        requestEntry();
});
for (const type of ["pointerup", "pointercancel"])
    loader.addEventListener(type, () => {
        dragStart = null;
    });
loader.addEventListener("keydown", event => {
    if (["Enter", " ", "ArrowDown", "PageDown", "Escape"].includes(event.key)) {
        event.preventDefault();
        requestEntry();
    }
});
// Avoid running the decorative orbit while the cover is outside the viewport.
if ("IntersectionObserver" in window)
    new IntersectionObserver(([entry]) => {
        magazine.classList.toggle("orbit-paused", !entry.isIntersecting);
    }).observe(magazine);
const menu = document.querySelector("#chapterMenu");
const nav = document.querySelector("#chapterLinks");
const links = Array.from(nav.querySelectorAll("a"));
function showMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
}
menu.onclick = () => showMenu(!nav.classList.contains("open"));
links.forEach(link => link.onclick = () => showMenu(false));
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !loader.hidden)
        requestEntry();
    if (event.key === "Escape" && nav.classList.contains("open")) {
        showMenu(false);
        menu.focus();
    }
});
const chapters = links.map(a => document.querySelector(a.hash));
function progress() {
    const i = chapters.reduce((current, chapter, j) => chapter.getBoundingClientRect().top <= 150 ? j : current, -1);
    links.forEach((a, j) => a.setAttribute("aria-current", String(i === j)));
    document.querySelector("#chapterNow").textContent = links[i]?.textContent || "Hành trình";
    document.querySelector("#navCount").textContent = String(i + 1).padStart(2, "0") + " / 07";
    document.querySelector(".reading-progress").style.width = 100 * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) + "%";
}
addEventListener("scroll", progress, { passive: true });
addEventListener("resize", progress);
progress();
// The original mask control stays reachable while the chapter bar is folded.
const navBar = document.querySelector("#mainNav");
const navMask = document.querySelector("#navToggleMask");
function positionMask() {
    const available = scrollY >= Math.max(0, magazine.offsetHeight - 80) && loader.hidden;
    navMask.hidden = !available;
}
navMask.addEventListener("click", () => {
    const folded = document.body.classList.toggle("nav-folded");
    showMenu(false);
    navBar.inert = folded;
    navMask.setAttribute("aria-expanded", String(!folded));
    navMask.setAttribute("aria-label", folded ? "Hiện thanh điều hướng" : "Ẩn thanh điều hướng");
});
addEventListener("scroll", positionMask, { passive: true });
addEventListener("resize", positionMask);
positionMask();
