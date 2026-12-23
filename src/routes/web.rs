use laravel::prelude::*;

use crate::http::handlers::{
    admin, draw_locks, draw_resets, draws, employee_imports, employee_shuffles, employee_templates, lucky_draw, prizes,
    winner_absences, winner_exports,
};
use crate::http::middleware::require_draw_unlock;

pub fn routes(route: &mut Router) {
    route.get("/", lucky_draw::show);
    route.post("/draw-locks", draw_locks::store);
    route.delete("/draw-locks", draw_locks::destroy);

    route.middleware(require_draw_unlock).group(|route| {
        route.get("/admin", admin::show);
        route.post("/draws", draws::store);
        route.post("/draw-resets", draw_resets::store);
        route.post("/employee-imports", employee_imports::store);
        route.post("/employee-shuffles", employee_shuffles::store);
        route.get("/employee-template", employee_templates::show);
        route.put("/prizes/{prize}", prizes::update);
        route.post("/winners/{winner}/absence", winner_absences::store);
        route.delete("/winners/{winner}/absence", winner_absences::destroy);
        route.get("/winner-export", winner_exports::show);
    });

    route.fallback(async || laravel::abort(404));
}
