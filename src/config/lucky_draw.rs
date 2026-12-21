use std::hint::black_box;

use laravel::config::Section;

pub const UNLOCKED_SESSION_KEY: &str = "draw_unlocked";

#[derive(Debug, Clone, Section)]
pub struct LuckyDraw {
    /// Activation code / PIN required to unlock spinning and admin controls.
    #[env("DRAW_PIN")]
    pub pin: Option<String>,
}

impl LuckyDraw {
    pub fn configured_pin(&self) -> Option<&str> {
        self.pin.as_deref().map(str::trim).filter(|pin| !pin.is_empty())
    }

    pub fn is_lock_required(&self) -> bool {
        // Fail closed in production so an unset DRAW_PIN never leaves controls wide open.
        self.configured_pin().is_some() || laravel::config().app.env.is_production()
    }

    pub fn verify_pin(&self, candidate: &str) -> bool {
        let Some(expected) = self.configured_pin() else {
            return false;
        };

        constant_time_eq(candidate.trim().as_bytes(), expected.as_bytes())
    }
}

fn constant_time_eq(left: &[u8], right: &[u8]) -> bool {
    let max_len = left.len().max(right.len());
    let mut diff: usize = left.len() ^ right.len();

    for i in 0..max_len {
        let a = left.get(i).copied().unwrap_or(0);
        let b = right.get(i).copied().unwrap_or(0);
        diff |= black_box((a ^ b) as usize);
    }

    diff == 0
}
