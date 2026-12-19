[English](README.md) | **Tiếng Việt**

# my-skills

Kho lưu trữ cá nhân các **AI Agent Skills** tái sử dụng cho Antigravity, Codex, và Claude Code.

## Cấu trúc thư mục

```text
my-skills/
├── README.md                 # Tài liệu chính (Tiếng Anh)
├── README.vi.md              # Tài liệu Tiếng Việt
├── LICENSE                   # Giấy phép MIT
└── skills/
    └── <skill-name>/
        ├── SKILL.md          # Quy trình & hướng dẫn kích hoạt chính
        ├── references/       # Tài liệu kỹ thuật, checklist, nguồn tài nguyên
        ├── scripts/          # Script CLI hỗ trợ tự động hóa
        └── resources/        # Module / template sẵn sàng tái sử dụng
```

## Danh sách Skills hiện có

| Skill | Mô tả | Đường dẫn |
|---|---|---|
| `stick-figure-3d-film` | Quy trình khép kín sản xuất phim hoạt hình người que 3D bằng Three.js, render song song Playwright SwiftShader chuẩn HD `yuv420p` Rec.709, nhép miệng theo biên độ thoại thật, nhạc nền & SFX thật 100% miễn phí (CC0/CC-BY) có `sidechaincompress` ducking, và vòng kiểm định mù (Blind QA) với `watch` + `rea-video` + `shot-director`. | [`skills/stick-figure-3d-film/`](./skills/stick-figure-3d-film/SKILL.md) |
| `comic-explainer-2d-film` | Quy trình Audio-First sản xuất phim hoạt hình 2D kể chuyện/tiểu sử chuẩn Full HD `1920×1080` 30fps `yuv420p` Rec.709: sinh thoại ElevenLabs `eleven_v4` (hoặc MP3 cục bộ) khóa cứng timeline + lip-sync khẩu hình thật 30fps, 3 biến thể Host độc lập (không đạo kênh), 2 chế độ tia sét (VS 7 đỉnh & sét bão 9-frame có F3 Dark Dip/F4 Re-strike), vệt chém 4 lớp `smear_slash`, render/patch song song có HTTP server nhúng, và hòa âm 3 hồi BGM `sidechaincompress` + SFX không clipping. | [`skills/comic-explainer-2d-film/`](./skills/comic-explainer-2d-film/SKILL.md) |

## Cách sử dụng cho dự án mới

### 1. Copy cục bộ vào dự án (Project-local — khuyến nghị)

**Windows (PowerShell):**

```powershell
git clone https://github.com/phanlehieu1/my-skills.git
Copy-Item -Recurse my-skills\skills\stick-figure-3d-film <du-an-moi>\.agents\skills\
Copy-Item -Recurse my-skills\skills\comic-explainer-2d-film <du-an-moi>\.agents\skills\
```

**macOS / Linux (Bash):**

```bash
git clone https://github.com/phanlehieu1/my-skills.git
mkdir -p <du-an-moi>/.agents/skills
cp -r my-skills/skills/stick-figure-3d-film <du-an-moi>/.agents/skills/
cp -r my-skills/skills/comic-explainer-2d-film <du-an-moi>/.agents/skills/
```

### 2. Hoặc cài qua `skills` CLI

**Windows (PowerShell) & macOS / Linux (Bash):**

```bash
npx skills add https://github.com/phanlehieu1/my-skills --skill stick-figure-3d-film
npx skills add https://github.com/phanlehieu1/my-skills --skill comic-explainer-2d-film
```

Sau khi chép vào `.agents/skills/`, chỉ cần nhắc tên skill trong hội thoại (ví dụ: *"Dùng skill `stick-figure-3d-film` làm video 2 phút về ..."*), agent sẽ tự động đọc và chạy đúng quy trình.

## Giấy phép

Phát hành theo giấy phép [MIT](./LICENSE).
