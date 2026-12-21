use laravel::http::Download;

use crate::support::spreadsheet;

pub async fn show() -> laravel::Result<Download> {
    let rows = [
        ["00001", "Nguyễn Văn An", "Kho vận"],
        ["00002", "Trần Thị Bình", "Kế toán"],
        ["00735", "Lê Minh Châu", "Kinh doanh"],
    ]
    .iter()
    .map(|r| r.iter().map(|c| c.to_string()).collect())
    .collect();

    let bytes = spreadsheet::build(
        "DanhSach",
        &[("Mã NV", 14.0), ("Họ và tên", 28.0), ("Phòng ban", 20.0)],
        rows,
    )?;

    Ok(Download::new("mau-danh-sach-nhan-vien.xlsx", bytes))
}
