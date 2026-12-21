use laravel::http::UploadedFile;
use laravel::inertia;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions;
use crate::support::roster;

#[laravel::input]
#[validate(anyone)]
pub struct EmployeeImport {
    #[validate(required, extensions("xlsx", "xls", "xlsm", "ods", "csv"), max_kilobytes(15360))]
    file: UploadedFile,
}

pub async fn store(Valid(import): Valid<EmployeeImport>) -> laravel::Result<Redirect> {
    let name = import.file.client_name().to_string();
    let bytes = import.file.bytes().await?;

    let roster = match roster::parse(&name, bytes) {
        Ok(roster) if !roster.rows.is_empty() => roster,
        Ok(_) => invalid!(file => "Không đọc được mã nhân viên nào từ file"),
        Err(message) => invalid!(file => message),
    };

    let count = roster.rows.len();
    actions::employees::sync(roster.rows).await?;

    let skipped = if roster.skipped > 0 {
        format!(" (bỏ qua {} dòng trùng/trống)", roster.skipped)
    } else {
        String::new()
    };
    inertia::flash("toast", format!("Đã nhập {count} nhân viên từ “{name}”{skipped}"))?;

    Ok(Redirect::back())
}
