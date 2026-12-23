use laravel::model::create;
use rand::RngExt;
use tokio::sync::Mutex;

use crate::models::{Employee, Prize, Winner};

/// Serializes draws and roster shuffles so concurrent clicks never race or hand out the same slot twice...
pub(crate) static DRAWING: Mutex<()> = Mutex::const_new(());

pub enum Outcome {
    Drawn(Vec<Winner>),
    PrizeExhausted,
    NobodyLeft,
}

pub async fn draw(prize: &Prize, count: usize) -> laravel::Result<Outcome> {
    let _guard = DRAWING.lock().await;

    let remaining = remaining_slots(prize).await?;
    if remaining == 0 {
        return Ok(Outcome::PrizeExhausted);
    }

    let already_drawn = Winner::query().pluck(Winner::employee_id).await?;
    let mut pool = Employee::query()
        .filter(Employee::id.is_not_in(already_drawn))
        .order_by(Employee::sort_order.asc())
        .order_by(Employee::id.asc())
        .pluck(Employee::id)
        .await?;
    if pool.is_empty() {
        return Ok(Outcome::NobodyLeft);
    }

    let picks = count.clamp(1, remaining).min(pool.len());
    shuffle_front(&mut pool, picks);

    let mut ids = Vec::with_capacity(picks);
    for &employee_id in &pool[..picks] {
        let winner = create!(Winner {
            prize_id: prize.id,
            employee_id
        })
        .await?;
        ids.push(winner.id);
    }

    let winners = Winner::query()
        .with(Winner::employee)
        .filter(Winner::id.is_in(ids))
        .order_by(Winner::id.asc())
        .get()
        .await?;

    Ok(Outcome::Drawn(winners))
}

pub async fn remaining_slots(prize: &Prize) -> laravel::Result<usize> {
    let awarded = Winner::query()
        .filter(Winner::prize_id.eq(prize.id) & Winner::absent.eq(false))
        .count()
        .await?;

    Ok((prize.quantity as usize).saturating_sub(awarded as usize))
}

/// Partial Fisher–Yates: moves `picks` uniformly random ids to the front...
fn shuffle_front(pool: &mut [i64], picks: usize) {
    let mut rng = rand::rng();

    for i in 0..picks {
        let j = rng.random_range(i..pool.len());
        pool.swap(i, j);
    }
}
