use app::models::{Employee, Prize, Winner};
use laravel::http::client::Attachment;
use laravel::testing::prelude::*;
use serde_json::json;

async fn prize(title: &str) -> Prize {
    Prize::query()
        .filter(Prize::title.eq(title))
        .first()
        .await
        .unwrap()
        .unwrap()
}

#[laravel::test]
async fn the_lucky_draw_page_renders(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("LuckyDraw")
        .has("prizes")
        .has("winners");
}

#[laravel::test]
async fn a_draw_never_exceeds_the_prize_quantity_or_repeats_a_winner(app: Application) {
    Employee::factory().count(30).create().await.unwrap();
    let kk = prize("Giải Khuyến Khích").await;
    let ba = prize("Giải Ba").await;

    app.post("/draws").json(json!({ "prize_id": kk.id, "count": 50 })).await;
    app.post("/draws").json(json!({ "prize_id": ba.id, "count": 4 })).await;

    let winners = Winner::all().await.unwrap();
    let mut employees: Vec<i64> = winners.iter().map(|w| w.employee_id).collect();
    employees.sort();
    employees.dedup();

    assert_eq!(winners.iter().filter(|w| w.prize_id == kk.id).count(), 8);
    assert_eq!(winners.iter().filter(|w| w.prize_id == ba.id).count(), 4);
    assert_eq!(employees.len(), 12);
}

#[laravel::test]
async fn an_exhausted_prize_cannot_be_drawn_again(app: Application) {
    Employee::factory().count(5).create().await.unwrap();
    let db = prize("Giải Đặc Biệt").await;

    app.post("/draws").json(json!({ "prize_id": db.id, "count": 1 })).await;
    app.post("/draws")
        .json(json!({ "prize_id": db.id, "count": 1 }))
        .await
        .assert_status(422);

    assert_eq!(Winner::query().count().await.unwrap(), 1);
}

#[laravel::test]
async fn an_absent_winner_frees_the_slot_but_cannot_win_again(app: Application) {
    Employee::factory().count(2).create().await.unwrap();
    let db = prize("Giải Đặc Biệt").await;

    app.post("/draws").json(json!({ "prize_id": db.id, "count": 1 })).await;
    let first = Winner::query().first().await.unwrap().unwrap();

    app.post(format!("/winners/{}/absence", first.id)).await;
    app.post("/draws").json(json!({ "prize_id": db.id, "count": 1 })).await;

    let second = Winner::query()
        .filter(Winner::absent.eq(false))
        .first()
        .await
        .unwrap()
        .unwrap();
    assert_ne!(second.employee_id, first.employee_id);

    app.delete(format!("/winners/{}/absence", first.id))
        .json(json!({}))
        .await
        .assert_status(422);
}

#[laravel::test]
async fn importing_a_roster_keeps_existing_winners(app: Application) {
    let employees = Employee::factory().count(3).create().await.unwrap();
    let db = prize("Giải Đặc Biệt").await;
    app.post("/draws").json(json!({ "prize_id": db.id, "count": 1 })).await;

    app.post("/employee-imports")
        .attach("file", Attachment::from_path("tests/fixtures/roster.csv"))
        .await;

    let codes = Employee::query().pluck(Employee::code).await.unwrap();
    assert!(codes.contains(&"NEW1".to_string()) && codes.contains(&"NEW2".to_string()));
    assert_eq!(
        codes.len(),
        3,
        "two new employees plus the existing winner: {codes:?} from {employees:?}"
    );
}

#[laravel::test]
async fn resetting_a_prize_clears_only_its_results_so_it_can_be_drawn_again(app: Application) {
    Employee::factory().count(10).create().await.unwrap();
    let special = prize("Giải Đặc Biệt").await;
    let first = prize("Giải Nhất").await;
    for p in [&special, &first] {
        app.post("/draws").json(json!({ "prize_id": p.id, "count": 1 })).await;
    }

    app.post("/draw-resets")
        .json(json!({ "prize_id": special.id }))
        .await
        .assert_redirect();

    let left = Winner::query().get().await.unwrap();
    assert_eq!(left.len(), 1);
    assert_eq!(left[0].prize_id, first.id);

    app.post("/draws")
        .json(json!({ "prize_id": special.id, "count": 1 }))
        .await
        .assert_redirect();
}
