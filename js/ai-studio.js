/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — AI Creative Studio
 *
 * Mode 1 (Instant Studio — Free, Offline, No API Key):
 *   Real HTML5 Canvas image processing, artistic filters, traditional South Indian / Telugu
 *   festive frames, and customizable Telugu blessing greeting cards.
 *
 * Mode 2 (Optional Generative AI — Bring Your Own Gemini API Key):
 *   Calls the official Google Gemini generateContent image-generation endpoint directly
 *   from the user's browser using their own optional API key (stored only in localStorage).
 */
(function () {
  const GEMINI_KEY_STORAGE = "cf_gemini_api_key";
  const GEMINI_MODEL_STORAGE = "cf_gemini_model";
  const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash-image";

  function drawOrnateCorner(ctx, x, y, sx, sy, color, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.lineCap = "round";

    // Outer corner L-line
    ctx.beginPath();
    ctx.moveTo(0, size);
    ctx.lineTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.stroke();

    // Inner lotus-kolam curve
    ctx.beginPath();
    ctx.moveTo(size * 0.22, size * 0.72);
    ctx.quadraticCurveTo(size * 0.22, size * 0.22, size * 0.72, size * 0.22);
    ctx.stroke();

    // Small diamond dot
    ctx.beginPath();
    ctx.arc(size * 0.3, size * 0.3, Math.max(2, size * 0.075), 0, Math.PI * 2);
    ctx.fill();

    // Outer petal ticks
    ctx.beginPath();
    ctx.arc(size * 0.92, size * 0.08, Math.max(1.5, size * 0.05), 0, Math.PI * 2);
    ctx.arc(size * 0.08, size * 0.92, Math.max(1.5, size * 0.05), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMarigoldDots(ctx, w, h, inset) {
    const step = Math.max(22, Math.round(Math.min(w, h) / 22));
    const r = Math.max(4.5, Math.round(step * 0.28));
    const colors = ["#E67E22", "#F5B041", "#D35400", "#F9C74F"];

    let idx = 0;
    const dot = (x, y) => {
      ctx.beginPath();
      ctx.fillStyle = colors[idx % colors.length];
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(123, 30, 38, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      idx += 1;
    };

    for (let x = inset; x <= w - inset; x += step) {
      dot(x, inset);
      dot(x, h - inset);
    }
    for (let y = inset + step; y <= h - inset - step; y += step) {
      dot(inset, y);
      dot(w - inset, y);
    }
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = current + " " + words[i];
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  /**
   * Renders a photo (or pure heritage greeting card if img is null) onto the given canvas.
   */
  function renderStudioCanvas(canvas, img, options) {
    const opts = Object.assign(
      {
        filterCss: "none",
        brightness: 100,
        contrast: 100,
        saturate: 100,
        vignette: 20,
        frame: "gold",
        text: "",
        subText: "",
        textPosition: "bottom",
        textSize: 100,
      },
      options || {}
    );

    // Determine output dimensions
    const maxEdge = 1280;
    let baseW = 1080;
    let baseH = 810;
    if (img && img.naturalWidth && img.naturalHeight) {
      const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
      baseW = Math.max(480, Math.round(img.naturalWidth * scale));
      baseH = Math.max(360, Math.round(img.naturalHeight * scale));
    }

    const isPolaroid = opts.frame === "polaroid";
    const padSide = isPolaroid ? Math.round(baseW * 0.06) : opts.frame === "maroon" ? Math.round(baseW * 0.045) : 0;
    const padTop = isPolaroid ? Math.round(baseW * 0.06) : padSide;
    const padBottom = isPolaroid ? Math.round(baseH * 0.22) : padSide;

    const totalW = baseW + padSide * 2;
    const totalH = baseH + padTop + padBottom;
    canvas.width = totalW;
    canvas.height = totalH;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, totalW, totalH);

    // Outer frame background
    if (isPolaroid) {
      ctx.fillStyle = "#FCF9F4";
      ctx.fillRect(0, 0, totalW, totalH);
      ctx.strokeStyle = "#E4D7C5";
      ctx.lineWidth = Math.max(2, totalW * 0.004);
      ctx.strokeRect(1, 1, totalW - 2, totalH - 2);
    } else if (opts.frame === "maroon") {
      const grad = ctx.createLinearGradient(0, 0, totalW, totalH);
      grad.addColorStop(0, "#5E141C");
      grad.addColorStop(0.5, "#7B1E26");
      grad.addColorStop(1, "#4B0F16");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, totalW, totalH);
    }

    // Draw image area
    ctx.save();
    ctx.beginPath();
    ctx.rect(padSide, padTop, baseW, baseH);
    ctx.clip();

    if (img) {
      const parts = [];
      if (opts.filterCss && opts.filterCss !== "none") parts.push(opts.filterCss);
      if (opts.brightness !== 100) parts.push(`brightness(${opts.brightness}%)`);
      if (opts.contrast !== 100) parts.push(`contrast(${opts.contrast}%)`);
      if (opts.saturate !== 100) parts.push(`saturate(${opts.saturate}%)`);
      ctx.filter = parts.length ? parts.join(" ") : "none";
      ctx.drawImage(img, padSide, padTop, baseW, baseH);
      ctx.filter = "none";
    } else {
      // Pure Telugu heritage greeting card background
      const bgGrad = ctx.createRadialGradient(
        padSide + baseW * 0.5,
        padTop + baseH * 0.42,
        baseW * 0.06,
        padSide + baseW * 0.5,
        padTop + baseH * 0.5,
        Math.max(baseW, baseH) * 0.72
      );
      bgGrad.addColorStop(0, "#9E2A32");
      bgGrad.addColorStop(0.55, "#6D1720");
      bgGrad.addColorStop(1, "#3A0C11");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(padSide, padTop, baseW, baseH);

      // Subtle decorative gold lotus mandala rings
      const cx = padSide + baseW / 2;
      const cy = padTop + baseH * 0.44;
      ctx.strokeStyle = "rgba(229, 191, 112, 0.22)";
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(baseW, baseH) * (0.12 + i * 0.09), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(229, 191, 112, 0.14)";
      const petals = 12;
      for (let p = 0; p < petals; p += 1) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((p * Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.ellipse(0, -Math.min(baseW, baseH) * 0.18, Math.min(baseW, baseH) * 0.032, Math.min(baseW, baseH) * 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "rgba(244, 211, 138, 0.65)";
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(baseW, baseH) * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft vignette
    if (opts.vignette > 0) {
      const vigAlpha = Math.min(0.75, (opts.vignette / 100) * 0.68);
      const vg = ctx.createRadialGradient(
        padSide + baseW / 2,
        padTop + baseH / 2,
        Math.min(baseW, baseH) * 0.28,
        padSide + baseW / 2,
        padTop + baseH / 2,
        Math.max(baseW, baseH) * 0.72
      );
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, `rgba(28, 12, 10, ${vigAlpha})`);
      ctx.fillStyle = vg;
      ctx.fillRect(padSide, padTop, baseW, baseH);
    }

    ctx.restore();

    // Frame ornaments
    if (opts.frame === "gold") {
      const m1 = Math.max(12, Math.round(Math.min(totalW, totalH) * 0.024));
      const m2 = m1 + Math.max(8, Math.round(Math.min(totalW, totalH) * 0.013));
      ctx.strokeStyle = "#D4A64A";
      ctx.lineWidth = Math.max(3, Math.round(Math.min(totalW, totalH) * 0.006));
      ctx.strokeRect(m1, m1, totalW - m1 * 2, totalH - m1 * 2);
      ctx.strokeStyle = "rgba(244, 216, 152, 0.8)";
      ctx.lineWidth = Math.max(1.5, Math.round(Math.min(totalW, totalH) * 0.0025));
      ctx.strokeRect(m2, m2, totalW - m2 * 2, totalH - m2 * 2);

      const cs = Math.max(34, Math.round(Math.min(totalW, totalH) * 0.085));
      drawOrnateCorner(ctx, m1 + 2, m1 + 2, 1, 1, "#E8C374", cs);
      drawOrnateCorner(ctx, totalW - m1 - 2, m1 + 2, -1, 1, "#E8C374", cs);
      drawOrnateCorner(ctx, m1 + 2, totalH - m1 - 2, 1, -1, "#E8C374", cs);
      drawOrnateCorner(ctx, totalW - m1 - 2, totalH - m1 - 2, -1, -1, "#E8C374", cs);
    } else if (opts.frame === "maroon") {
      ctx.strokeStyle = "#E0B65E";
      ctx.lineWidth = Math.max(2, Math.round(Math.min(totalW, totalH) * 0.004));
      ctx.strokeRect(padSide - 6, padTop - 6, baseW + 12, baseH + 12);
      const cs = Math.max(28, Math.round(Math.min(totalW, totalH) * 0.065));
      const cm = Math.max(8, Math.round(padSide * 0.25));
      drawOrnateCorner(ctx, cm, cm, 1, 1, "#E8C374", cs);
      drawOrnateCorner(ctx, totalW - cm, cm, -1, 1, "#E8C374", cs);
      drawOrnateCorner(ctx, cm, totalH - cm, 1, -1, "#E8C374", cs);
      drawOrnateCorner(ctx, totalW - cm, totalH - cm, -1, -1, "#E8C374", cs);
    } else if (opts.frame === "marigold") {
      const inset = Math.max(14, Math.round(Math.min(totalW, totalH) * 0.025));
      ctx.strokeStyle = "rgba(123, 30, 38, 0.72)";
      ctx.lineWidth = Math.max(12, Math.round(Math.min(totalW, totalH) * 0.032));
      ctx.strokeRect(inset, inset, totalW - inset * 2, totalH - inset * 2);
      drawMarigoldDots(ctx, totalW, totalH, inset);
    } else if (isPolaroid) {
      ctx.strokeStyle = "rgba(184, 134, 45, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(padSide, padTop, baseW, baseH);
    }

    // Telugu blessing / text overlay
    const mainText = (opts.text || "").trim();
    const subText = (opts.subText || "").trim();
    if (mainText || subText) {
      const scaleFactor = (opts.textSize || 100) / 100;
      const fontSize = Math.max(22, Math.round(Math.min(baseW, baseH) * 0.062 * scaleFactor));
      const subFontSize = Math.max(14, Math.round(fontSize * 0.52));

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxTextW = baseW * 0.86;
      ctx.font = `700 ${fontSize}px "Noto Serif Telugu", "Noto Sans Telugu", Georgia, serif`;
      const mainLines = wrapCanvasText(ctx, mainText, maxTextW);

      const lineHeight = fontSize * 1.38;
      const blockH =
        mainLines.length * lineHeight + (subText ? subFontSize * 1.7 : 0);

      if (isPolaroid) {
        // Draw cleanly inside the keepsake bottom margin
        const areaCenterY = padTop + baseH + padBottom / 2;
        ctx.fillStyle = "#5B161D";
        let y = areaCenterY - blockH / 2 + lineHeight / 2;
        mainLines.forEach((line) => {
          ctx.fillText(line, totalW / 2, y);
          y += lineHeight;
        });
        if (subText) {
          ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`;
          ctx.fillStyle = "#8C6521";
          ctx.fillText(subText, totalW / 2, y + subFontSize * 0.25);
        }
      } else {
        // Soft translucent gradient ribbon behind text for crisp readability
        const isTop = opts.textPosition === "top";
        const isCenter = opts.textPosition === "center" || !img;
        const margin = Math.max(28, Math.round(baseH * 0.06));
        let centerY;
        if (isCenter && !opts.textPositionOverride) {
          centerY = padTop + baseH * 0.5;
        } else if (isTop) {
          centerY = padTop + margin + blockH / 2;
        } else {
          centerY = padTop + baseH - margin - blockH / 2;
        }

        if (img) {
          const bandH = blockH + Math.round(fontSize * 1.5);
          const bandTop = isTop ? padTop : padTop + baseH - bandH;
          if (isCenter && !opts.textPositionOverride) {
            ctx.fillStyle = "rgba(38, 12, 14, 0.48)";
            ctx.fillRect(padSide, centerY - bandH / 2, baseW, bandH);
          } else {
            const bg = ctx.createLinearGradient(
              0,
              isTop ? padTop : padTop + baseH,
              0,
              isTop ? padTop + bandH : bandTop
            );
            bg.addColorStop(0, "rgba(28, 10, 12, 0.78)");
            bg.addColorStop(1, "rgba(28, 10, 12, 0)");
            ctx.fillStyle = bg;
            ctx.fillRect(padSide, bandTop, baseW, bandH);
          }
        }

        let y = centerY - blockH / 2 + lineHeight / 2;
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = "#FDF4DF";
        ctx.font = `700 ${fontSize}px "Noto Serif Telugu", "Noto Sans Telugu", Georgia, serif`;
        mainLines.forEach((line) => {
          ctx.fillText(line, totalW / 2, y);
          y += lineHeight;
        });
        if (subText) {
          ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`;
          ctx.fillStyle = "#E8C374";
          ctx.fillText(subText, totalW / 2, y + subFontSize * 0.25);
        }
        ctx.restore();
      }
    }
  }

  function canvasToBlob(canvas, type = "image/jpeg", quality = 0.92) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    });
  }

  function getSavedGeminiKey() {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || "";
    } catch {
      return "";
    }
  }

  function saveGeminiKey(key) {
    try {
      if (key) localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    } catch {
      // ignore storage errors
    }
  }

  function getSavedGeminiModel() {
    try {
      return localStorage.getItem(GEMINI_MODEL_STORAGE) || DEFAULT_GEMINI_MODEL;
    } catch {
      return DEFAULT_GEMINI_MODEL;
    }
  }

  function saveGeminiModel(model) {
    try {
      localStorage.setItem(GEMINI_MODEL_STORAGE, (model || DEFAULT_GEMINI_MODEL).trim());
    } catch {
      // ignore
    }
  }

  function fileToBase64Parts(fileOrBlob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const commaIdx = result.indexOf(",");
        if (commaIdx === -1) return reject(new Error("Could not read image data."));
        const mimeMatch = result.slice(0, commaIdx).match(/data:(.*?);base64/);
        resolve({
          mimeType: mimeMatch ? mimeMatch[1] : fileOrBlob.type || "image/jpeg",
          data: result.slice(commaIdx + 1),
        });
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(fileOrBlob);
    });
  }

  /**
   * Calls Google Gemini generateContent endpoint with responseModalities ["IMAGE", "TEXT"].
   * Returns a Blob of the generated image.
   */
  async function generateWithGemini({ apiKey, model, prompt, sourceBlob }) {
    const cleanKey = (apiKey || "").trim();
    if (!cleanKey) {
      throw new Error("Please enter your Gemini API key first.");
    }
    const cleanModel = (model || DEFAULT_GEMINI_MODEL).trim();
    const parts = [];

    if (sourceBlob) {
      const inline = await fileToBase64Parts(sourceBlob);
      parts.push({
        inlineData: {
          mimeType: inline.mimeType,
          data: inline.data,
        },
      });
    }
    parts.push({ text: prompt });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cleanModel
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": cleanKey,
      },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseModalities: ["IMAGE", "TEXT"],
        },
      }),
    });

    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message =
        (json && json.error && json.error.message) ||
        `Gemini API request failed (HTTP ${response.status}).`;
      throw new Error(message);
    }

    const candidates = json.candidates || [];
    for (const candidate of candidates) {
      const cParts = (candidate.content && candidate.content.parts) || [];
      for (const p of cParts) {
        const inline = p.inlineData || p.inline_data;
        if (inline && inline.data) {
          const mime = inline.mimeType || inline.mime_type || "image/png";
          const res = await fetch(`data:${mime};base64,${inline.data}`);
          return res.blob();
        }
      }
    }

    throw new Error(
      "The model did not return an image. Try a clearer prompt or switch to a supported image model (such as gemini-2.5-flash-image)."
    );
  }

  window.CF_AI = {
    renderStudioCanvas,
    canvasToBlob,
    getSavedGeminiKey,
    saveGeminiKey,
    getSavedGeminiModel,
    saveGeminiModel,
    DEFAULT_GEMINI_MODEL,
    generateWithGemini,
  };
})();
