use laravel::inertia;
use laravel::prelude::*;

use crate::models::{Prize, Winner};

#[laravel::input]
#[validate(anyone)]
pub struct NewDrawReset {
    /// Resets only this prize's results; without it, every result is cleared.
    #[validate(exists(Prize::id))]
    prize_id: Option<i64>,
}

pub async fn store(Valid(reset): Valid<NewDrawReset>) -> laravel::Result<Redirect> {
    let message = match reset.prize_id {
        Some(id) => {
            let prize = Prize::find_or_fail(id).await?;
            let deleted = Winner::query().filter(Winner::prize_id.eq(id)).delete().await?;
            format!("Đã reset {}: xoá {deleted} kết quả, có thể quay lại", prize.title)
        }
        None => {
            let deleted = Winner::query().delete().await?;
            format!("Đã xoá toàn bộ {deleted} kết quả quay số")
        }
    };

    inertia::flash("toast", message)?;

    Ok(Redirect::back())
}
