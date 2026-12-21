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
