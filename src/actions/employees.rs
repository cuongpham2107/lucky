use laravel::db;
use laravel::model::row;
use rand::RngExt;

use crate::actions::draws::DRAWING;
use crate::models::{Employee, Winner};
use crate::support::roster::RosterRow;

/// Replaces the roster while keeping everyone who has already won, so results survive a re-upload...
pub async fn sync(rows: Vec<RosterRow>) -> laravel::Result<()> {
    let _guard = DRAWING.lock().await;
    let codes: Vec<String> = rows.iter().map(|r| r.code.clone()).collect();

    for (chunk_idx, chunk) in rows.chunks(500).enumerate() {
        let base = chunk_idx * 500;
        let batch = chunk.iter().enumerate().map(|(i, r)| {
            row!(Employee {
                code: r.code.clone(),
                name: r.name.clone(),
                department: r.department.clone(),
                sort_order: (base + i + 1) as i64
            })
        });

        Employee::upsert(
            batch,
            [Employee::code],
            (Employee::name, Employee::department, Employee::sort_order),
        )
        .await?;
    }

    let winners = Winner::query().pluck(Winner::employee_id).await?;
    Employee::query()
        .filter(Employee::code.is_not_in(codes) & Employee::id.is_not_in(winners))
        .delete()
        .await?;

    Ok(())
}

/// Assigns a uniformly random permutation (1..=N) to `employees.sort_order` using CSPRNG Fisher–Yates...
pub async fn shuffle() -> laravel::Result<usize> {
    let _guard = DRAWING.lock().await;
    let mut ids = Employee::query()
        .order_by(Employee::id.asc())
        .pluck(Employee::id)
        .await?;

    if ids.is_empty() {
        return Ok(0);
    }

    shuffle_all(&mut ids);
    let count = ids.len();

    db::transaction(async move |tx| {
        for (index, id) in ids.into_iter().enumerate() {
            let order = (index + 1) as i64;
            db::query!(tx, "UPDATE employees SET sort_order = {order} WHERE id = {id}")
                .update()
                .await?;
        }

        Ok(())
    })
    .await?;

    Ok(count)
}

/// Full unbiased Fisher–Yates shuffle: every permutation has exact probability 1/N!.
fn shuffle_all(ids: &mut [i64]) {
    let mut rng = rand::rng();

    for i in (1..ids.len()).rev() {
        let j = rng.random_range(0..=i);
        ids.swap(i, j);
    }
}
