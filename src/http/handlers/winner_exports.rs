use laravel::http::Download;

use crate::models::Winner;
use crate::support::spreadsheet;

pub async fn show() -> laravel::Result<Download> {
    let mut winners = Winner::query()
        .with((Winner::prize, Winner::employee))
        .order_by(Winner::id.asc())
        .get()
        .await?;
    winners.sort_by_key(|w| std::cmp::Reverse(w.prize.position));

    let rows = winners
        .iter()
        .enumerate()
        .map(|(i, w)| {
            vec![
                (i + 1).to_string(),
                w.prize.title.clone(),
                w.prize.product.clone(),
                w.prize.price.to_string(),
                w.employee.code.clone(),
                w.employee.name.clone(),
                w.employee.department.clone(),
                w.created_at.to_string(),
                if w.absent { "Vắng mặt (huỷ)" } else { "Hợp lệ" }.to_string(),
            ]
        })
        .collect();

    let headers = [
        ("STT", 6.0),
        ("Giải", 18.0),
        ("Phần thưởng", 52.0),
        ("Trị giá", 14.0),
        ("Mã NV", 14.0),
        ("Họ và tên", 28.0),
        ("Phòng ban", 20.0),
        ("Thời gian", 28.0),
        ("Trạng thái", 16.0),
    ];
    let bytes = spreadsheet::build("KetQua", &headers, rows)?;

    Ok(Download::new("ket-qua-quay-so-ASGL.xlsx", bytes))
}
