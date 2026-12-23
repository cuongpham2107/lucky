use laravel::inertia;
use laravel::prelude::*;

use crate::actions;

pub async fn store() -> laravel::Result<Redirect> {
    let count = actions::employees::shuffle().await?;

    if count == 0 {
        inertia::flash("toast", "Chưa có nhân viên nào để xáo trộn")?;
    } else {
        inertia::flash("toast", format!("Đã xáo trộn ngẫu nhiên {count} nhân viên"))?;
    }

    Ok(Redirect::back())
}
