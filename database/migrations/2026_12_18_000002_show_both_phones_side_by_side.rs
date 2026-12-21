use laravel::db::{self, Transaction};

/// The phone photo was recomposed with the two handsets touching; a new file name keeps browsers from showing the cached one.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    db::query!(tx, "UPDATE prizes SET image = '/img/prizes/phone-pair.png' WHERE image = '/img/prizes/phone.png'")
        .update()
        .await?;

    Ok(())
}
