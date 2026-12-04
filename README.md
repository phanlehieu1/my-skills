# my-skills

Kho lưu trữ cá nhân các **AI Agent Skills** tái sử dụng cho Antigravity, Codex, và Claude Code.

## Cấu trúc thư mục

```text
my-skills/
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

## Cách sử dụng cho dự án mới

### 1. Copy cục bộ vào dự án (Project-local — khuyến nghị)
```powershell
git clone https://github.com/phanlehieu1/my-skills.git
Copy-Item -Recurse my-skills\skills\stick-figure-3d-film <du-an-moi>\.agents\skills\
```

### 2. Hoặc cài qua `skills` CLI (nếu đã đăng nhập GitHub)
```powershell
npx skills add https://github.com/phanlehieu1/my-skills --skill stick-figure-3d-film
```

Sau khi chép vào `.agents/skills/`, chỉ cần nhắc tên skill trong hội thoại (ví dụ: *"Dùng skill `stick-figure-3d-film` làm video 2 phút về ..."*), agent sẽ tự động đọc và chạy đúng quy trình.
