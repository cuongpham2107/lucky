use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions::draws;
use crate::models::{Prize, Winner};

pub async fn store(mut winner: Winner) -> laravel::Result<Redirect> {
    update!(winner { absent: true }).await?;

    Ok(Redirect::back())
}

pub async fn destroy(mut winner: Winner) -> laravel::Result<Redirect> {
    let prize = Prize::find_or_fail(winner.prize_id).await?;

    if draws::remaining_slots(&prize).await? == 0 {
        invalid!(winner => format!("{} đã đủ người, không thể khôi phục", prize.title));
    }

    update!(winner { absent: false }).await?;

    Ok(Redirect::back())
}
