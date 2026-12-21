use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{Prize, Winner};

#[laravel::input(fills = Prize)]
#[validate(anyone)]
pub struct EditPrize {
    #[validate(required, max_length(100))]
    pub title: String,
    #[validate(required, max_length(255))]
    pub product: String,
    #[validate(required, min_value(1), max_value(500))]
    pub quantity: i64,
    #[validate(required, min_value(0))]
    pub price: i64,
    #[validate(max_length(500))]
    pub image: Option<String>,
}

pub async fn update(mut prize: Prize, Valid(input): Valid<EditPrize>) -> laravel::Result<Redirect> {
    let awarded = Winner::query()
        .filter(Winner::prize_id.eq(prize.id) & Winner::absent.eq(false))
        .count()
        .await?;

    if input.quantity < awarded as i64 {
        invalid!(quantity => format!("Đã có {awarded} người trúng giải này"));
    }

    update!(prize { ..input }).await?;

    Ok(Redirect::back())
}
