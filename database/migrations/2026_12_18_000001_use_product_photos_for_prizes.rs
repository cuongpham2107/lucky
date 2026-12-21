use laravel::db::{self, Transaction};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    for art in ["phone", "purifier", "airfryer", "cooker", "earbuds"] {
        let image = format!("/img/prizes/{art}.png");

        db::query!(tx, "UPDATE prizes SET image = {image} WHERE art = {art} AND image IS NULL")
            .update()
            .await?;
    }

    Ok(())
}
