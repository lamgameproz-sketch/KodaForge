const RELEASE_ASSET = "https://github.com/lamgameproz-sketch/KodaForge/releases/download/v1.0.0/KodaForge-Setup-v1.0.0.exe"

const releases = [
  {
    version: "v1.0.0",
    name: "KodaForge 1.0",
    date: "22/12/2026",
    size: "263 MB",
    file: RELEASE_ASSET,
    sha256: "097CA4B3A9B3694754FDF9DEAB4AC09925F06DE07783A7B56D56EACBAADD6DBA",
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
