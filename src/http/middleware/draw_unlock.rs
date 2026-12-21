use laravel::config::Section;
use laravel::http::{Method, Next, middleware};
use laravel::prelude::*;

use crate::config::lucky_draw::{LuckyDraw, UNLOCKED_SESSION_KEY};

#[middleware]
pub async fn require_draw_unlock(
    lucky: Section<LuckyDraw>,
    session: Session,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    if !lucky.is_lock_required() || session.get::<bool>(UNLOCKED_SESSION_KEY).unwrap_or(false) {
        return Ok(next.run(request).await);
    }

    if request.method() == Method::GET && request.path() == "/admin" {
        return Ok(Redirect::to("/?unlock=1&next=/admin").into_response());
    }

    laravel::abort!(403, "Cần nhập mã kích hoạt để thực hiện thao tác này.");
}
