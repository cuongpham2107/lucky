use laravel::inertia;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions::draws::{self, Outcome};
use crate::models::Prize;

#[laravel::input]
#[validate(anyone)]
pub struct NewDraw {
    #[validate(required, exists(Prize::id))]
    prize_id: i64,
    #[validate(required, min_value(1), max_value(100))]
    count: i64,
}

pub async fn store(Valid(draw): Valid<NewDraw>) -> laravel::Result<Redirect> {
    let prize = Prize::find_or_fail(draw.prize_id).await?;

    match draws::draw(&prize, draw.count as usize).await? {
        Outcome::Drawn(winners) => inertia::flash("drawn", winners)?,
        Outcome::PrizeExhausted => invalid!(prize_id => format!("{} đã quay hết", prize.title)),
        Outcome::NobodyLeft => invalid!(prize_id => "Không còn nhân viên nào đủ điều kiện quay"),
    }

    Ok(Redirect::back())
}
