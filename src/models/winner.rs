use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Employee, Prize};

#[model]
pub struct Winner {
    pub id: i64,
    pub prize_id: i64,
    pub employee_id: i64,
    /// An absent winner forfeits the prize, freeing the slot for a redraw...
    #[default]
    pub absent: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub prize: BelongsTo<Prize>,
    #[belongs_to]
    pub employee: BelongsTo<Employee>,
}
