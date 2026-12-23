use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model]
pub struct Employee {
    pub id: i64,
    pub code: String,
    #[default]
    pub name: String,
    #[default]
    pub department: String,
    #[default]
    pub sort_order: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[factory(Employee)]
pub struct EmployeeFactory;

impl EmployeeFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Employee> {
        create!(Employee {
            code: format!("{:05}", fake.unique().number(1..1_001_u32)),
            name: fake.name(),
            department: "Kho vận",
        })
    }
}
