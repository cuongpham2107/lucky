use laravel::config::Section;
use laravel::inertia;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::config::lucky_draw::{LuckyDraw, UNLOCKED_SESSION_KEY};

#[laravel::input]
#[validate(anyone)]
pub struct UnlockDraw {
    #[validate(required, max_length(64))]
    pin: String,
    #[validate(max_length(32))]
    next: Option<String>,
}

pub async fn store(
    lucky: Section<LuckyDraw>,
    session: Session,
    input: ValidRequest<UnlockDraw>,
) -> laravel::Result<Redirect> {
    let (form, request) = input.into_parts();
    let throttle_key = format!("draw-lock:{}", request.ip());

    if let Err(too_many) = rate_limit::attempt(&throttle_key, Limit::per_minute(5)).await? {
        let seconds = too_many.retry_after().as_secs().max(1);
        invalid!(pin => format!("Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau {seconds} giây."));
    }

    if !lucky.verify_pin(&form.pin) {
        invalid!(pin => "Mã kích hoạt không đúng.");
    }

    rate_limit::clear(&throttle_key).await?;
    session.regenerate()?;
    session.put(UNLOCKED_SESSION_KEY, true);
    inertia::flash("toast", "Đã kích hoạt quyền quay số")?;

    let target = match form.next.as_deref() {
        Some("/admin") => "/admin",
        _ => "/",
    };

    Ok(Redirect::to(target))
}

pub async fn destroy(session: Session) -> laravel::Result<Redirect> {
    session.invalidate()?;
    inertia::flash("toast", "Đã khóa quyền quay số")?;

    Ok(Redirect::to("/"))
}
