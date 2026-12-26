//! The Fabrials look for native apps: the colours of both themes by role, corners, control heights and times.
//!
//! `tokens.rs` is written from the token sheet of `@fabrials/ui`, so an app draws the same greys as the web. The crate has no
//! dependencies: an app turns an [`Oklch`] into the colour of whatever draws it.

mod tokens;
pub use tokens::*;

/// A colour in OKLCH, with alpha from 0 to 1.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Oklch {
    pub l: f32,
    pub c: f32,
    pub h: f32,
    pub a: f32,
}

impl Oklch {
    pub const fn new(l: f32, c: f32, h: f32) -> Self {
        Self { l, c, h, a: 1.0 }
    }

    pub const fn with_alpha(l: f32, c: f32, h: f32, a: f32) -> Self {
        Self { l, c, h, a }
    }

    pub const fn alpha(self, a: f32) -> Self {
        Self { a, ..self }
    }
}

pub const fn oklch(l: f32, c: f32, h: f32) -> Oklch {
    Oklch::new(l, c, h)
}

pub const fn oklcha(l: f32, c: f32, h: f32, a: f32) -> Oklch {
    Oklch::with_alpha(l, c, h, a)
}

pub const fn palette(dark: bool) -> ThemePalette {
    if dark { CARBON } else { PAPER }
}

/// The faces, by the names they are installed under.
pub mod families {
    pub const SANS: &str = "IBM Plex Sans";
    pub const MONO: &str = "IBM Plex Mono";
    pub const PAIR: (&str, &str) = (SANS, MONO);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greys_have_no_hue() {
        for theme in [CARBON, PAPER] {
            for grey in [
                theme.page,
                theme.sidebar,
                theme.surface,
                theme.raised,
                theme.active,
                theme.overlay,
                theme.sunken,
                theme.segment,
                theme.border,
                theme.separator,
                theme.control_border,
                theme.control_border_strong,
                theme.hover,
                theme.press,
                theme.hold,
                theme.ink,
                theme.ink_muted,
                theme.on_brand,
                theme.scrim,
            ] {
                assert_eq!(grey.c, 0.0, "{grey:?}");
            }
        }
    }

    #[test]
    fn a_veil_gets_stronger_as_the_answer_does() {
        for theme in [CARBON, PAPER] {
            assert!(theme.hover.a < theme.press.a && theme.press.a < theme.hold.a);
        }
    }

    #[test]
    fn a_theme_is_chosen_by_whether_it_is_dark() {
        assert_eq!(palette(true), CARBON);
        assert_eq!(palette(false), PAPER);
        const { assert!(CARBON.dark && !PAPER.dark) };
    }
}
