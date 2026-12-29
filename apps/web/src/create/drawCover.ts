import { brandMarkPath } from "../brand";
export const templates = [
  "Classic Library",
  "Mountain Tales",
  "Minimalist",
  "Midnight Edition",
] as const;
export type Template = (typeof templates)[number];

export async function drawCover(
  title: string,
  author: string,
  style: Template,
  branded: boolean,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1800;
  const c = canvas.getContext("2d")!;
  const [paper, ink, accent] = {
    "Classic Library": ["#203e34", "#fff4da", "#e4c085"],
    "Mountain Tales": ["#f6e8c6", "#173d39", "#a54027"],
    Minimalist: ["#f8f4e9", "#242f2a", "#ab412b"],
    "Midnight Edition": ["#11192e", "#fff2d0", "#e1bb78"],
  }[style];
  c.fillStyle = paper;
  c.fillRect(0, 0, 1200, 1800);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.strokeStyle = accent;
  c.fillStyle = accent;
  c.lineWidth = 3;
  function disk(x: number, y: number, r: number) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  const mountain = style === "Mountain Tales",
    minimal = style === "Minimalist";
  if (mountain) {
    c.fillStyle = "#df804e";
    disk(810, 1020, 184);
    const ridges = [
      [1090, 960, 1100, 900, 1010, 880, 1050, 970, 1100],
      [1170, 1110, 1020, 1130, 1240, 1140, 1090, 1190, 1080],
      [1220, 1260, 1210, 1190, 1290, 1250, 1180, 1230, 1170],
      [1310, 1330, 1320, 1340, 1350, 1310, 1290, 1260, 1250],
    ];
    ridges.forEach((points, i) => {
      c.fillStyle = ["#b9b899", "#66887b", "#39635b", "#173d39"][i];
      c.beginPath();
      c.moveTo(0, 1800);
      points.forEach((y, x) => c.lineTo(x * 150, y));
      c.lineTo(1200, 1800);
      c.fill();
    });
  } else if (minimal) {
    c.fillRect(110, 170, 175, 16);
    c.fillRect(915, 1580, 175, 16);
  } else {
    for (const inset of [52, 67])
      c.strokeRect(inset, inset, 1200 - 2 * inset, 1800 - 2 * inset);
    if (style === "Midnight Edition") {
      for (let i = 1; i < 58; i++)
        disk(110 + ((i * 283) % 975), 120 + ((i * i * 73) % 290), 1 + (i % 4));
      disk(600, 290, 96);
      c.fillStyle = paper;
      disk(642, 260, 88);
    } else {
      c.font = "italic 110px Georgia,serif";
      c.fillText("❧", 600, 295);
    }
    c.fillStyle = accent;
    c.fillRect(470, 1235, 260, 3);
  }
  function typeset(
    text: string,
    mid: number,
    height: number,
    max: number,
    color: string,
  ) {
    const family = minimal ? "Arial,sans-serif" : "Georgia,serif";
    c.fillStyle = color;
    for (let size = max; size >= 12; size -= 2) {
      c.font = (max > 70 ? "bold " : "") + size + "px " + family;
      const lines: string[] = [];
      let line = "";
      for (const word of text.trim().split(/\s+/)) {
        const next = line ? line + " " + word : word;
        if (c.measureText(next).width <= 956) {
          line = next;
          continue;
        }
        if (line) lines.push(line);
        line = "";
        for (const ch of word) {
          if (c.measureText(line + ch).width > 956) {
            lines.push(line);
            line = "";
          }
          line += ch;
        }
      }
      if (line) lines.push(line);
      const step = size * 1.26;
      if (lines.length * step > height) continue;
      lines.forEach((line, i) =>
        c.fillText(line, 600, mid + (i - (lines.length - 1) / 2) * step, 960),
      );
      return;
    }
    throw Error("Cover text is too long.");
  }
  typeset(title, mountain ? 440 : 800, mountain ? 640 : 720, 106, ink);
  typeset(
    author,
    mountain ? 1470 : 1420,
    mountain ? 200 : 280,
    54,
    mountain ? paper : ink,
  );
  if (branded) {
    const logo = new Image();
    logo.src = brandMarkPath;
    await logo.decode();
    c.drawImage(logo, 469, 1613, 62, (62 * logo.height) / logo.width);
    c.font = "32px Georgia,serif";
    c.fillStyle = mountain ? paper : ink;
    c.textAlign = "left";
    c.fillText("Fuzzy Yeti", 548, 1646);
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("Cover unavailable"))),
      "image/jpeg",
      0.93,
    ),
  );
}
