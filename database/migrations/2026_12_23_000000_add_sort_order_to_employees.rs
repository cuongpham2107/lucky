use laravel::db::{self, Transaction};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("employees", |table| {
            table.big_integer("sort_order").default(0);
        })
        .await?;

    db::query!(tx, "UPDATE employees SET sort_order = id WHERE sort_order = 0")
        .update()
        .await?;

    Ok(())
}
