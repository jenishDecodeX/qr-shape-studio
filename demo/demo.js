const { QRShapeStudio, getAvailableShapes } = window.QRShapeStudioLib;
const $ = (id) => document.getElementById(id);

const state = { dot: "heart", frame: "rounded-square", centre: "circle", logo: undefined };
let qr;

function options() {
  const size = Number($("size").value);
  const grad = $("gradType").value;
  const end = $("gradEnd").value;
  return {
    type: "canvas",
    width: size,
    height: size,
    margin: Number($("margin").value),
    shape: $("frameShape").value,
    data: $("data").value || " ",
    image: state.logo,
    qrOptions: { errorCorrectionLevel: $("ecl").value },
    imageOptions: { imageSize: Number($("logoSize").value), margin: Number($("logoMargin").value), crossOrigin: "anonymous" },
    dotsOptions: {
      type: state.dot,
      color: $("dotColor").value,
      scale: Number($("scale").value),
      gradient: grad
        ? { type: grad, rotation: (Number($("gradRot").value) * Math.PI) / 180, colorStops: [{ offset: 0, color: $("dotColor").value }, { offset: 1, color: end }] }
        : undefined
    },
    cornersSquareOptions: { type: state.frame, color: $("frameColor").value },
    cornersDotOptions: { type: state.centre, color: $("centreColor").value },
    backgroundOptions: { color: $("bgColor").value }
  };
}

function render() {
  try {
    if (!qr) {
      qr = new QRShapeStudio(options());
      qr.append($("qr"));
    } else {
      qr.update(options());
    }
    report();
  } catch (e) {
    $("report").textContent = String(e.message || e);
  }
}

function report() {
  const r = qr.getScannability();
  const items = r.issues.map((i) => `<li><strong>${i.severity}</strong>: ${escapeHtml(i.message)}</li>`).join("");
  $("report").innerHTML =
    `Scannability <span class="badge ${r.level}">${r.level}</span> · recommended error correction <strong>${r.recommendedErrorCorrectionLevel}</strong>` +
    (r.contrast ? ` · contrast ${r.contrast.toFixed(1)}:1` : "") +
    (items ? `<ul>${items}</ul>` : "");
}

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function picker(containerId, category, key) {
  const box = $(containerId);
  for (const s of getAvailableShapes(category)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "shape";
    b.setAttribute("aria-pressed", String(s.name === state[key]));
    const icon = window.shapeIcon(category, s.name);
    if (icon) b.appendChild(icon);
    b.append(s.label + (s.source === "qr-code-styling" ? " (std)" : ""));
    b.addEventListener("click", () => {
      state[key] = s.name;
      box.querySelectorAll(".shape").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    });
    box.appendChild(b);
  }
}

picker("dot-shapes", "dot", "dot");
picker("frame-shapes", "cornerSquare", "frame");
picker("centre-shapes", "cornerDot", "centre");

for (const id of ["data", "ecl", "size", "margin", "frameShape", "scale", "dotColor", "frameColor", "centreColor", "bgColor", "gradType", "gradEnd", "gradRot", "logoSize", "logoMargin"]) {
  $(id).addEventListener("input", render);
}
$("logo").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state.logo = reader.result;
    $("ecl").value = "H"; // logos cover modules: use the highest error correction
    render();
  };
  reader.readAsDataURL(file);
});
$("clearLogo").addEventListener("click", () => {
  state.logo = undefined;
  $("logo").value = "";
  render();
});
document.querySelectorAll("[data-ext]").forEach((b) =>
  b.addEventListener("click", () => qr.download({ name: `qr-${state.dot}`, extension: b.dataset.ext }))
);

render();
