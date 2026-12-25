(function () {
  const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vS-54yEIeVp3hF1-G8fp1k5GPqzL69wOvLuKQYKAoXZCxdBz4-ejB4QmdYGvTRptq_B_Vyji2zJq0t9/pub?gid=0&single=true&output=csv";

  function toDirectImageUrl(url) {
    const m = url.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]+)/);
    return m ? `https://lh3.googleusercontent.com/d/${m[1]}` : url;
  }

  function parseCsv(text) {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i], next = text[i + 1];
      if (inQuotes) {
        if (char === '"' && next === '"') { field += '"'; i++; }
        else if (char === '"') inQuotes = false;
        else field += char;
      } else if (char === '"') inQuotes = true;
      else if (char === ",") { row.push(field); field = ""; }
      else if (char === "\n" || char === "\r") {
        if (field !== "" || row.length) { row.push(field); rows.push(row); }
        row = []; field = "";
        if (char === "\r" && next === "\n") i++;
      } else field += char;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  fetch(SHEET_CSV_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`Sheet fetch failed: ${res.status}`);
      return res.text();
    })
    .then((csvText) => {
      const rows = parseCsv(csvText);
      if (!rows.length) return;
      const head = rows[0].map((h) => h.trim().toLowerCase());
      const spotIdx = head.indexOf("spot");
      const linkIdx = head.indexOf("photo link");
      if (spotIdx === -1 || linkIdx === -1) return;

      const photoMap = {};
      rows.slice(1).forEach((r) => {
        const spot = (r[spotIdx] || "").trim().toLowerCase();
        const link = (r[linkIdx] || "").trim();
        if (spot && link) photoMap[spot] = toDirectImageUrl(link);
      });

      document.querySelectorAll("[data-photo-spot]").forEach((el) => {
        const url = photoMap[el.dataset.photoSpot.toLowerCase()];
        if (!url) return;
        if (el.tagName === "IMG") {
          const backup = el.getAttribute("src");
          el.onerror = () => {
            el.onerror = null;
            if (backup) el.src = backup;
            else el.removeAttribute("src"); // hides the empty tile
          };
          el.src = url;
        } else {
          // CSS keeps the dark overlay on top of the photo
          el.style.setProperty("--photo", `url("${encodeURI(url)}")`);
        }
      });
    })
    .catch((err) => console.warn(err));
})();
