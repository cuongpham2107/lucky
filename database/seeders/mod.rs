use laravel::db::seeder;

use crate::models::Employee;

/// Seeds demo employees for a rehearsal: `laravel db:seed`...
#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    Employee::factory().count(300).create().await?;

    Ok(())
}
