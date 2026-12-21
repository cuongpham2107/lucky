use laravel::model::row;

use crate::models::{Employee, Winner};
use crate::support::roster::RosterRow;

/// Replaces the roster while keeping everyone who has already won, so results survive a re-upload...
pub async fn sync(rows: Vec<RosterRow>) -> laravel::Result<()> {
    let codes: Vec<String> = rows.iter().map(|r| r.code.clone()).collect();

    for chunk in rows.chunks(500) {
        let batch = chunk.iter().map(|r| {
            row!(Employee {
                code: r.code.clone(),
                name: r.name.clone(),
                department: r.department.clone()
            })
        });

        Employee::upsert(batch, [Employee::code], [Employee::name, Employee::department]).await?;
    }

    let winners = Winner::query().pluck(Winner::employee_id).await?;
    Employee::query()
        .filter(Employee::code.is_not_in(codes) & Employee::id.is_not_in(winners))
        .delete()
        .await?;

    Ok(())
}
