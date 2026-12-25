# KodaForge Download

Trang tải chính thức của KodaForge.

- Installer Windows x64: `KodaForge-Setup-v1.0.0.exe` (GitHub Release asset)
- CLI, UI, model-provider integration and application systems are based on OpenCode's MIT-licensed open-source project; the Windows installer bundles the official CLI build.
- Inbox is the default interface layout for new KodaForge profiles; a user-saved layout is respected.
- Dữ liệu app: `com.kodaforge.desktop`
- Website: EdgeOne Pages, source repository on GitHub

## Release

Installer binary được upload dưới GitHub Release asset vì GitHub giới hạn file git thường ở 100 MB. Folder `.exe/` giữ catalog phiên bản và link/checksum để website liệt kê các bản tải.

- File: `KodaForge-Setup-v1.0.0.exe` (276.164.979 bytes)
- SHA-256: `D57620D091EC307AF5AD63F16EFEB49BBCDAFA7298CC4B9C0D8F1085E5EBC749`

## Deploy EdgeOne Pages

- Import repository `lamgameproz-sketch/KodaForge`.
- Production branch: `main`.
- Framework preset: Static/Other; build command để trống; output directory `.`.
- Không cần cài dependencies hay chạy build vì trang dùng HTML/CSS/JS thuần.
- Installer tải từ GitHub Release, nên Pages chỉ phục vụ trang và metadata nhẹ.

## Hiệu ứng lễ hội

- Chọn nhanh ở thanh nổi góc dưới trái: **Giáng sinh**, **Tết**, **Trung thu**, **Tắt**; lựa chọn được lưu trong trình duyệt.
- **Giáng sinh:** tuyết rơi nhiều lớp, dây đèn phía trên, bóng tuyết lăn trên nền tuyết và lớn dần, nhảy xếp thành người tuyết có mũ, khăn, mũi cà rốt rồi tan đi để làm lại.
- **Tết:** đèn lồng đung đưa hai bên, hoa đào/hoa mai rơi, bụi vàng lấp lánh và pháo hoa thưa.
- **Trung thu:** trăng rằm phát sáng, đèn trời bay lên, đom đóm và cánh hoa vàng.
- Tôn trọng `prefers-reduced-motion` (chỉ hiển thị cảnh tĩnh, không chạy animation); có thể ép chế độ khi xem thử bằng `?festival=noel`, `?festival=tet`, `?festival=trungthu`, `?festival=off`.

## Development

Website là HTML/CSS/JS thuần, không cần build. Mã hiệu ứng nằm trong `festive/`.

## Bản quyền

KodaForge dựa trên OpenCode Desktop theo MIT License. OpenCode và các thương hiệu liên quan thuộc chủ sở hữu tương ứng; KodaForge là bản phân phối độc lập với branding riêng.
