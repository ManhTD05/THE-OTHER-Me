document.querySelectorAll(".journey-link").forEach(link => {
  link.addEventListener("click", () => {
    link.setAttribute("data-visited", "");
  });
});
