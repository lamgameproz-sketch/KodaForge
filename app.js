const RELEASE_ASSET = "https://github.com/lamgameproz-sketch/KodaForge/releases/download/v1.0.0/KodaForge-Setup-v1.0.0.exe"

const releases = [
  {
    version: "v1.0.0",
    name: "KodaForge 1.0",
    date: "22/12/2026",
    size: "263 MB",
    file: RELEASE_ASSET,
    sha256: "D57620D091EC307AF5AD63F16EFEB49BBCDAFA7298CC4B9C0D8F1085E5EBC749",
  },
]

const list = document.querySelector("#version-list")

if (list) {
  list.innerHTML = releases
    .map(
      (release) => `
        <div class="version-row">
          <div><strong>${release.name}</strong><small>${release.version} · ${release.date}</small></div>
          <div class="file">Windows 64-bit · ${release.size}</div>
          <a href="${release.file}" title="SHA-256: ${release.sha256}" download>Tải xuống</a>
        </div>
      `,
    )
    .join("")
}

const latest = releases[0]
for (const id of ["download-latest", "download-card"]) {
  const link = document.querySelector(`#${id}`)
  if (link) link.href = latest.file
}
