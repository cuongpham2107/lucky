use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

use crate::config::lucky_draw::{LuckyDraw, UNLOCKED_SESSION_KEY};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let config = laravel::config();
        let lock_required = config.section::<LuckyDraw>().is_lock_required();
        let unlocked = !lock_required
            || request
                .session()
                .ok()
                .and_then(|session| session.get::<bool>(UNLOCKED_SESSION_KEY))
                .unwrap_or(false);

        Ok(props! {
            name => config.app.name.clone(),
            draw_lock_required => lock_required,
            draw_unlocked => unlocked,
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
