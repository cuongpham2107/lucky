use laravel::inertia::{self, Page, props};

use crate::models::{Employee, Prize, Winner};

pub async fn show() -> laravel::Result<Page> {
    let prizes = Prize::query().order_by(Prize::position.asc()).get().await?;
    let winners = Winner::query()
        .with(Winner::employee)
        .order_by(Winner::id.asc())
        .get()
        .await?;
    let employees = Employee::query()
        .order_by(Employee::sort_order.asc())
        .order_by(Employee::id.asc())
        .get()
        .await?;

    Ok(inertia::render("LuckyDraw", props! { prizes, winners, employees }))
}
