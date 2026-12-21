use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Prize {
    pub id: i64,
    pub position: i64,
    pub title: String,
    pub product: String,
    pub quantity: i64,
    pub price: i64,
    #[default]
    pub art: String,
    pub image: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
