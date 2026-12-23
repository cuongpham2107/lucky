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

fn locked_app() -> Application {
    app::testing::configure().with_env("DRAW_PIN", "ASGL2026").create()
}

#[laravel::test(app = locked_app)]
async fn a_locked_app_blocks_draws_and_redirects_admin_until_unlocked_with_the_pin(app: Application) {
    Employee::factory().count(5).create().await.unwrap();
    let db = prize("Giải Đặc Biệt").await;

    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .has("draw_lock_required")
        .has("draw_unlocked");

    app.get("/admin").await.assert_redirect_to("/?unlock=1&next=/admin");

    app.post("/draws")
        .json(json!({ "prize_id": db.id, "count": 1 }))
        .await
        .assert_status(403);

    app.post("/draw-locks")
        .json(json!({ "pin": "wrong-pin", "next": "/admin" }))
        .await
        .assert_status(422);

    let unlocked = app
        .post("/draw-locks")
        .json(json!({ "pin": "ASGL2026", "next": "/admin" }))
        .await;
    unlocked.assert_redirect_to("/admin");

    app.get("/admin").with_cookies_from(&unlocked).await.assert_ok();

    app.post("/draws")
        .with_cookies_from(&unlocked)
        .json(json!({ "prize_id": db.id, "count": 1 }))
        .await
        .assert_redirect();
    assert_eq!(Winner::query().count().await.unwrap(), 1);

    let locked = app.delete("/draw-locks").with_cookies_from(&unlocked).await;
    locked.assert_redirect_to("/");

    app.post("/draws")
        .with_cookies_from(&locked)
        .json(json!({ "prize_id": db.id, "count": 1 }))
        .await
        .assert_status(403);

    app.post("/draws")
        .with_cookies_from(&unlocked)
        .json(json!({ "prize_id": db.id, "count": 1 }))
        .await
        .assert_status(403);
}

#[laravel::test(app = locked_app)]
async fn unlock_attempts_are_rate_limited_after_five_failures(app: Application) {
    for _ in 0..5 {
        app.post("/draw-locks")
            .json(json!({ "pin": "bad" }))
            .await
            .assert_status(422);
    }

    app.post("/draw-locks")
        .json(json!({ "pin": "ASGL2026" }))
        .await
        .assert_status(422);
}

#[laravel::test]
async fn shuffling_assigns_a_complete_permutation_and_preserves_every_employee(app: Application) {
    let created = Employee::factory().count(40).create().await.unwrap();
    let mut expected_ids: Vec<i64> = created.iter().map(|e| e.id).collect();
    expected_ids.sort();

    app.post("/employee-shuffles")
        .json(json!({}))
        .await
        .assert_redirect();

    let shuffled = Employee::query()
        .order_by(Employee::sort_order.asc())
        .order_by(Employee::id.asc())
        .get()
        .await
        .unwrap();

    let orders: Vec<i64> = shuffled.iter().map(|e| e.sort_order).collect();
    assert_eq!(orders, (1..=40_i64).collect::<Vec<_>>());

    let shuffled_ids: Vec<i64> = shuffled.iter().map(|e| e.id).collect();
    let mut sorted_ids = shuffled_ids.clone();
    sorted_ids.sort();
    assert_eq!(sorted_ids, expected_ids);
    assert_ne!(shuffled_ids, expected_ids, "40-item Fisher-Yates shuffle should permute order");

    let kk = prize("Giải Khuyến Khích").await;
    app.post("/draws")
        .json(json!({ "prize_id": kk.id, "count": 3 }))
        .await
        .assert_redirect();
    assert_eq!(Winner::query().count().await.unwrap(), 3);
}

#[laravel::test(app = locked_app)]
async fn a_locked_app_blocks_shuffles_until_unlocked_with_the_pin(app: Application) {
    Employee::factory().count(10).create().await.unwrap();

    app.post("/employee-shuffles")
        .json(json!({}))
        .await
        .assert_status(403);

    let unlocked = app
        .post("/draw-locks")
        .json(json!({ "pin": "ASGL2026", "next": "/" }))
        .await;
    unlocked.assert_redirect_to("/");

    app.post("/employee-shuffles")
        .with_cookies_from(&unlocked)
        .json(json!({}))
        .await
        .assert_redirect();
}

#[laravel::test]
async fn shuffling_and_drawing_produce_unbiased_uniform_distribution(_app: Application) {
    let employees = Employee::factory().count(4).create().await.unwrap();
    let special = prize("Giải Đặc Biệt").await;
    let mut counts = std::collections::HashMap::<i64, usize>::new();
    for e in &employees {
        counts.insert(e.id, 0);
    }

    for _ in 0..400 {
        app::actions::employees::shuffle().await.unwrap();
        let outcome = app::actions::draws::draw(&special, 1).await.unwrap();
        let winner_id = match outcome {
            app::actions::draws::Outcome::Drawn(ws) => ws[0].employee_id,
            _ => panic!("expected a drawn winner"),
        };
        *counts.get_mut(&winner_id).unwrap() += 1;
        Winner::query().delete().await.unwrap();
    }

    // Expected = 100 per employee (sigma ~ 8.66). Allowing [55, 145] (>5 sigma) catches any bias without flaking.
    for (id, count) in counts {
        assert!(
            (55..=145).contains(&count),
            "employee {id} won {count}/400 times — outside unbiased range"
        );
    }
}
