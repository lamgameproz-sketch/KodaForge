# KodaForge Download

Trang tải chính thức của KodaForge.

- Installer Windows x64: `KodaForge-Setup-v1.0.0.exe` (GitHub Release asset)
- CLI, UI, model-provider integration and application systems are based on OpenCode's MIT-licensed open-source project; the Windows installer bundles the official CLI build.
- Inbox is the default interface layout for new KodaForge profiles; a user-saved layout is respected.
- Dữ liệu app: `com.kodaforge.desktop`
- Website: EdgeOne Pages, source repository on GitHub

## Release

Installer binary được upload dưới GitHub Release asset vì GitHub giới hạn file git thường ở 100 MB. Folder `.exe/` giữ catalog phiên bản và link/checksum để website liệt kê các bản tải.

## Deploy EdgeOne Pages

- Import repository `lamgameproz-sketch/KodaForge`.
- Production branch: `main`.
- Framework preset: Static/Other; build command để trống; output directory `.`.
- Không cần cài dependencies hay chạy build vì trang dùng HTML/CSS/JS thuần.
- Installer tải từ GitHub Release, nên Pages chỉ phục vụ trang và metadata nhẹ.

## Development

Website là HTML/CSS/JS thuần, không cần build.

## Bản quyền

KodaForge dựa trên OpenCode Desktop theo MIT License. OpenCode và các thương hiệu liên quan thuộc chủ sở hữu tương ứng; KodaForge là bản phân phối độc lập với branding riêng.
