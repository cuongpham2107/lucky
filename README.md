# ASGL Lucky Draw · Year End Party 2026

Ứng dụng quay số trúng thưởng cho tiệc cuối năm ASG Logistics.
**Laravel for Rust** (backend) + **Inertia + React + TypeScript** (frontend), SQLite.

## Chạy

```sh
npm install
laravel migrate          # tạo DB + 5 giải mặc định (16 phần quà, 30.212.000 ₫)
npm run build            # build giao diện
laravel serve --host=0.0.0.0 --port=8000   # hoặc: cargo run --release -- serve --host=0.0.0.0
```

Khi dev: `laravel dev` (server + Vite hot reload).

- Màn hình trình chiếu: `http://<ip-máy>:8000/`
- Quản trị: `http://<ip-máy>:8000/admin`
- Không cần đăng nhập: ai mở được trang trong mạng LAN đều quay số và vào /admin được.

Diễn tập với 300 nhân viên giả: `laravel migrate:fresh --seed`. Trước giờ G: `laravel migrate:fresh` rồi upload danh sách thật.

## Quy trình đêm tiệc

1. Vào **/admin**, upload Excel nhân viên (cột *Mã NV*, *Họ và tên*, *Phòng ban*; có file mẫu để tải).
2. Mở **/** trên máy chiếu: trang mở sẵn ở chế độ trình chiếu, bấm một lần bất kỳ để vào toàn màn hình (phím `F` để bật/tắt).
3. Bấm **Quay số** hoặc phím `Space`. Phím `↑`/`↓` đổi giải. Mỗi lần quay chọn ra 1 người; giải có nhiều suất thì quay lần lượt. Sau khi trúng, màn chúc mừng giữ nguyên cho đến khi bấm **Quay tiếp** (hoặc `Space`); `Esc` để đóng mà không quay.
4. Người trúng vắng mặt: vào /admin, bấm **Huỷ (vắng mặt)**, rồi quay lại. Người đó không được quay trúng nữa.
5. Cuối tiệc: **Xuất kết quả Excel**.

Mỗi người chỉ trúng tối đa 1 giải. Kết quả được bốc ngẫu nhiên trên server rồi lưu ngay vào DB, nên tải lại trang không làm mất kết quả.
Ảnh sản phẩm là minh hoạ SVG vẽ lại. Muốn dùng ảnh thật thì đặt file vào `public/img/` rồi nhập đường dẫn ở mục *Cấu hình giải thưởng*.

## Test

```sh
cargo test && npm run check
```

## Nhạc

- `public/audio/nhac-nen.mp3`: nhạc nền, file do Ban tổ chức cung cấp.
- `public/audio/quay-so.mp3` (không bắt buộc): nhạc khi quay số. Hiện không dùng, app phát tiếng trống tự tạo bằng code.

Muốn đổi nhạc thì thay file cùng tên rồi tải lại trang. Xoá file thì app quay về nhạc và trống tự tạo bằng code.

## Triển khai bằng Docker lên máy chủ có domain

Gồm 2 container: `app` (ứng dụng) và `caddy` (nhận HTTPS cho domain, tự xin và gia hạn chứng chỉ Let's Encrypt).
Dữ liệu (SQLite: nhân viên, kết quả quay) nằm trong volume `app-storage`, không mất khi build lại.

**Chuẩn bị:** máy chủ Linux đã cài Docker, mở cổng 80 và 443, bản ghi DNS `A` của domain trỏ về IP máy chủ.

```bash
git clone https://github.com/cuongpham2107/lucky.git && cd lucky
cp .env.production.example .env.production
nano .env.production            # sửa DOMAIN và APP_URL thành domain thật (phải khớp nhau)

docker compose build
# tạo APP_KEY rồi dán vào .env.production
docker compose run --rm --no-deps --entrypoint asgl-lucky-draw app key:generate --show

docker compose up -d
docker compose logs -f app      # thấy "Server running" là xong
```

Mở `https://<domain>`, vào `/admin` để upload danh sách nhân viên. Container tự chạy migration mỗi lần khởi động; bản production không tạo 300 nhân viên mẫu.

**Cập nhật phiên bản mới:** `git pull && docker compose up -d --build`.

**Sao lưu dữ liệu:**

```bash
docker compose cp app:/app/storage/app/database.sqlite ./backup-$(date +%F).sqlite
```

**Lưu ý:**

- Ứng dụng không có đăng nhập: ai có địa chỉ đều quay số, reset và sửa danh sách được. Nên chỉ chia sẻ domain cho người điều khiển, hoặc chặn `/admin` bằng mật khẩu ở Caddy (`basic_auth`).
- Ở chế độ production, ứng dụng chỉ trả lời đúng tên miền trong `APP_URL`; truy cập bằng IP sẽ nhận lỗi 400.
