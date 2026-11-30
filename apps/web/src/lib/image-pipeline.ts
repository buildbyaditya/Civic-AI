export type VisualHintScenario =
  | "pothole"
  | "burning"
  | "gvp"
  | "dust"
  | "water_leak"
  | "drainage"
  | "dirty_water"
  | "general";

export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
  width: number;
  height: number;
  exifStripped: true;
  visualHint: VisualHintScenario;
}

/**
 * Compresses captured/uploaded photos in-browser via HTML5 Canvas to <=1280px WebP/JPEG,
 * strips raw EXIF metadata, and extracts lightweight color/filename cues for local auto-fill fallback.
 */
export async function compressAndStripExif(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<CompressedImageResult> {
  const originalBytes = file.size;
  const imgUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });

    let { naturalWidth: w, naturalHeight: h } = img;
    if (w > maxDimension || h > maxDimension) {
      const ratio = Math.min(maxDimension / w, maxDimension / h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.drawImage(img, 0, 0, w, h);

    const nameLower = file.name.toLowerCase();
    let visualHint: VisualHintScenario = "general";
    if (/dirty.?water|sewage|sludge|contaminat|brown.?water|gutter/.test(nameLower)) visualHint = "dirty_water";
    else if (/drain|nallah|nala|clog|chok|flood|waterlog|stormwater/.test(nameLower)) visualHint = "drainage";
    else if (/water|leak|pipe|burst|tap|main|pipeline/.test(nameLower)) visualHint = "water_leak";
    else if (/pothole|road|crater|asphalt|street/.test(nameLower)) visualHint = "pothole";
    else if (/burn|fire|smoke|smog|chimney/.test(nameLower)) visualHint = "burning";
    else if (/dust|sand|cement|construct|rubble|debris/.test(nameLower)) visualHint = "dust";
    else if (/garbage|trash|waste|dump|bin|litter|dirty/.test(nameLower)) visualHint = "gvp";
    else {
      const sample = ctx.getImageData(
        Math.floor(w * 0.25),
        Math.floor(h * 0.25),
        Math.max(1, Math.floor(w * 0.5)),
        Math.max(1, Math.floor(h * 0.5))
      ).data;
      let rSum = 0,
        gSum = 0,
        bSum = 0,
        warmFirePx = 0,
        darkRoadPx = 0,
        blueWaterPx = 0;
      const step = 40;
      let count = 0;
      for (let i = 0; i < sample.length; i += step) {
        const r = sample[i],
          g = sample[i + 1],
          b = sample[i + 2];
        rSum += r;
        gSum += g;
        bSum += b;
        count++;
        if (r > 195 && g > 95 && b < 90) warmFirePx++;
        if (r < 85 && g < 85 && b < 95 && Math.abs(r - b) < 18) darkRoadPx++;
        if (b > r + 24 && b > 120) blueWaterPx++;
      }
      if (count > 0) {
        const avgR = rSum / count,
          avgG = gSum / count,
          avgB = bSum / count;
        if (warmFirePx / count > 0.04) visualHint = "burning";
        else if (blueWaterPx / count > 0.14) visualHint = "water_leak";
        else if (darkRoadPx / count > 0.36) visualHint = "pothole";
        else if (avgR > avgB + 22 && avgG > avgB + 10) visualHint = "dust";
        else visualHint = "gvp";
      }
    }

    let dataUrl = canvas.toDataURL("image/webp", quality);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }

    const base64Len = dataUrl.length - (dataUrl.indexOf(",") + 1);
    const compressedBytes = Math.round((base64Len * 3) / 4);
    const savingsPct = Math.max(
      0,
      Math.round(((originalBytes - compressedBytes) / Math.max(1, originalBytes)) * 100)
    );

    return {
      dataUrl,
      originalBytes,
      compressedBytes,
      savingsPct,
      width: w,
      height: h,
      exifStripped: true,
      visualHint,
    };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export type SampleScenario =
  | "water_leak"
  | "drainage"
  | "dirty_water"
  | "gvp"
  | "burning"
  | "pothole"
  | "dust";

/**
 * Generates crisp synthetic field sample frames for instant 1-tap demo of auto-fill reporting.
 */
export function generateSampleEvidenceCanvas(
  scenario: SampleScenario
): { dataUrl: string; label: string; originalBytes: number; compressedBytes: number } {
  if (typeof document === "undefined") {
    return { dataUrl: "", label: scenario, originalBytes: 4200000, compressedBytes: 118000 };
  }
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 600;
  const ctx = c.getContext("2d");
  if (!ctx) {
    return { dataUrl: "", label: scenario, originalBytes: 4200000, compressedBytes: 118000 };
  }

  if (scenario === "water_leak") {
    // Street curb with ruptured municipal water pipe spraying clean water across asphalt
    ctx.fillStyle = "#525B66";
    ctx.fillRect(0, 0, 960, 600);
    ctx.fillStyle = "#D6D3CB";
    ctx.fillRect(0, 0, 960, 140);
    ctx.fillStyle = "#A8A29E";
    ctx.fillRect(0, 138, 960, 20);
    // Exposed iron pipeline collar near curb
    ctx.fillStyle = "#334155";
    ctx.fillRect(360, 150, 160, 44);
    ctx.fillStyle = "#475569";
    ctx.fillRect(410, 142, 60, 60);
    // Pressurized water jet + spreading street pool
    const pool = ctx.createRadialGradient(440, 390, 25, 440, 390, 280);
    pool.addColorStop(0, "rgba(56, 189, 248, 0.85)");
    pool.addColorStop(0.55, "rgba(14, 116, 144, 0.65)");
    pool.addColorStop(1, "rgba(15, 76, 129, 0.05)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(440, 395, 310, 135, 0.04, 0, Math.PI * 2);
    ctx.fill();
    // Spray streaks
    ctx.strokeStyle = "rgba(224, 242, 254, 0.9)";
    ctx.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(440, 194);
      ctx.quadraticCurveTo(440 + i * 35, 255, 440 + i * 62, 345);
      ctx.stroke();
    }
    // Parked scooter plate silhouette for privacy redaction demo
    ctx.fillStyle = "#334155";
    ctx.fillRect(720, 145, 145, 98);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(762, 206, 62, 20);
  } else if (scenario === "drainage") {
    // Concrete roadside stormwater drain choked with plastic bottles and silt
    ctx.fillStyle = "#64748B";
    ctx.fillRect(0, 0, 960, 600);
    ctx.fillStyle = "#CBD5E1";
    ctx.fillRect(0, 0, 960, 150);
    // Stormwater trench channel
    ctx.fillStyle = "#292524";
    ctx.fillRect(0, 250, 960, 150);
    // Iron drain grate bars
    ctx.fillStyle = "#44403C";
    for (let x = 220; x <= 680; x += 48) {
      ctx.fillRect(x, 255, 16, 140);
    }
    // Backed-up murky stormwater + trapped plastic debris
    ctx.fillStyle = "rgba(120, 113, 108, 0.82)";
    ctx.fillRect(0, 315, 960, 95);
    const debris = ["#E2E8F0", "#38BDF8", "#F59E0B", "#94A3B8", "#D6D3D1"];
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = debris[i % debris.length];
      ctx.beginPath();
      ctx.ellipse(210 + i * 34, 305 + (i % 3) * 24, 24, 12, (i % 4) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#1E293B";
    ctx.beginPath();
    ctx.arc(765, 342, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(740, 368, 50, 102);
  } else if (scenario === "dirty_water") {
    // Overflowing manhole / sewage discharge flooding residential lane with dark dirty water
    ctx.fillStyle = "#57534E";
    ctx.fillRect(0, 0, 960, 600);
    ctx.fillStyle = "#E7E5E4";
    ctx.fillRect(0, 0, 960, 130);
    // Spreading contaminated dark brown/olive effluent
    const effluent = ctx.createRadialGradient(460, 360, 30, 460, 380, 340);
    effluent.addColorStop(0, "#3F3A28");
    effluent.addColorStop(0.55, "#5C5338");
    effluent.addColorStop(1, "rgba(68, 64, 60, 0.25)");
    ctx.fillStyle = effluent;
    ctx.beginPath();
    ctx.ellipse(460, 385, 360, 165, 0, 0, Math.PI * 2);
    ctx.fill();
    // Open / lifted cast-iron sewer manhole ring
    ctx.fillStyle = "#1C1917";
    ctx.beginPath();
    ctx.ellipse(455, 320, 88, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#A8A29E";
    ctx.stroke();
    // Foam rings
    ctx.strokeStyle = "rgba(231, 229, 228, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(455, 330, 130, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#1E293B";
    ctx.beginPath();
    ctx.arc(765, 342, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(740, 368, 50, 102);
  } else if (scenario === "pothole") {
    ctx.fillStyle = "#4B5563";
    ctx.fillRect(0, 0, 960, 600);
    ctx.fillStyle = "#D1D5DB";
    ctx.fillRect(0, 0, 960, 110);
    ctx.fillStyle = "#9CA3AF";
    ctx.fillRect(0, 108, 960, 18);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let x = 40; x < 920; x += 170) {
      ctx.fillRect(x, 220, 95, 12);
    }
    ctx.fillStyle = "#1F2937";
    ctx.beginPath();
    ctx.ellipse(455, 385, 195, 92, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#6B7280";
    ctx.stroke();
    const puddle = ctx.createRadialGradient(450, 395, 15, 455, 390, 155);
    puddle.addColorStop(0, "#78716C");
    puddle.addColorStop(0.65, "#44403C");
    puddle.addColorStop(1, "#1C1917");
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(455, 396, 150, 62, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#334155";
    ctx.fillRect(720, 145, 145, 98);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(762, 206, 62, 20);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, 350);
    if (scenario === "burning") {
      sky.addColorStop(0, "#64748B");
      sky.addColorStop(1, "#CBD5E1");
    } else if (scenario === "dust") {
      sky.addColorStop(0, "#C7B299");
      sky.addColorStop(1, "#E5D8C5");
    } else {
      sky.addColorStop(0, "#94A3B8");
      sky.addColorStop(1, "#E2E8F0");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 350);

    ctx.fillStyle = "#64748B";
    ctx.fillRect(0, 300, 960, 80);
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 380, 960, 220);
    ctx.fillStyle = "#E2E8F0";
    for (let x = 0; x < 960; x += 80) ctx.fillRect(x, 372, 42, 10);

    if (scenario === "burning") {
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.ellipse(440, 445, 190, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const rg = ctx.createRadialGradient(
          420 + i * 26,
          260 - i * 28,
          12,
          430 + i * 28,
          250 - i * 24,
          120 + i * 16
        );
        rg.addColorStop(0, "rgba(71, 85, 105, 0.78)");
        rg.addColorStop(1, "rgba(148, 163, 184, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(430 + i * 28, 250 - i * 24, 130 + i * 16, 0, Math.PI * 2);
        ctx.fill();
      }
      const fg = ctx.createRadialGradient(440, 422, 8, 440, 422, 76);
      fg.addColorStop(0, "#FEF08A");
      fg.addColorStop(0.45, "#F97316");
      fg.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(440, 422, 76, 0, Math.PI * 2);
      ctx.fill();
    } else if (scenario === "gvp") {
      ctx.fillStyle = "#0F766E";
      ctx.fillRect(280, 290, 170, 145);
      const bagColors = ["#E2E8F0", "#1E293B", "#2563EB", "#94A3B8", "#D97706", "#334155"];
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = bagColors[i % bagColors.length];
        ctx.beginPath();
        ctx.ellipse(250 + i * 26, 438 + (i % 3) * 14, 34, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "#A88968";
      ctx.beginPath();
      ctx.moveTo(180, 470);
      ctx.quadraticCurveTo(410, 260, 660, 470);
      ctx.closePath();
      ctx.fill();
      const haze = ctx.createRadialGradient(480, 310, 30, 480, 310, 290);
      haze.addColorStop(0, "rgba(214, 188, 156, 0.72)");
      haze.addColorStop(1, "rgba(214, 188, 156, 0)");
      ctx.fillStyle = haze;
      ctx.fillRect(150, 80, 680, 420);
    }

    ctx.fillStyle = "#1E293B";
    ctx.beginPath();
    ctx.arc(765, 342, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(740, 368, 50, 102);
  }

  return {
    dataUrl: c.toDataURL("image/webp", 0.82),
    label: scenario,
    originalBytes: 4480000,
    compressedBytes: 114000,
  };
}
