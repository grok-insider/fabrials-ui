// Written by scripts/theme-rs.mjs from packages/ui/src/tokens.css: change the sheet and run the script.

use crate::{Oklch, oklch, oklcha};

/// The colours of one theme, by role. Each says which token of the web it is.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ThemePalette {
    pub dark: bool,
    /// The ground of a window. `--background`
    pub page: Oklch,
    /// The rail beside it. `--sidebar`
    pub sidebar: Oklch,
    /// A plate, one step from the page. `--card`
    pub surface: Oklch,
    /// Half way from a plate to a chosen row: a row under the pointer.
    pub raised: Oklch,
    /// A chosen row, a quiet solid fill. `--accent`
    pub active: Oklch,
    /// What floats: a menu, a dialog, a dictation pill. `--popover`
    pub overlay: Oklch,
    /// A well: a field, an editor. `--fui-field`
    pub sunken: Oklch,
    /// The chosen part of a track. `--fui-segment`
    pub segment: Oklch,
    /// The edge of what floats. `--border`
    pub border: Oklch,
    /// A hairline between groups. `--fui-separator`
    pub separator: Oklch,
    /// The edge of a field and of an outline button. `--fui-control-border`
    pub control_border: Oklch,
    /// 3:1 on every ground: a check box, a radio, a switch, a field under the pointer. `--fui-control-border-strong`
    pub control_border_strong: Oklch,
    /// Ink over whatever is below: something under the pointer, a quiet button at rest. `--fui-fill`
    pub hover: Oklch,
    /// One step more: something held, a quiet button under the pointer. `--fui-fill-hover`
    pub press: Oklch,
    /// The last step: a quiet button while it is held. `--fui-fill-press`
    pub hold: Oklch,
    /// Words. `--foreground`
    pub ink: Oklch,
    /// Words that can wait. `--muted-foreground`
    pub ink_muted: Oklch,
    /// Stormlight as a fill: a checked control, a selection. `--brand`
    pub brand: Oklch,
    /// Stormlight as ink: a link, the focus ring. `--brand-ink`
    pub brand_ink: Oklch,
    /// Ink on a Stormlight fill. `--brand-foreground`
    pub on_brand: Oklch,
    /// A state, as ink or as a small mark. `--fui-success-ink`
    pub success: Oklch,
    /// A state, as ink or as a small mark. `--fui-warning-ink`
    pub warning: Oklch,
    /// A state, as ink or as a small mark. `--fui-danger-ink`
    pub danger: Oklch,
    /// Words in the light of what is alive. `--fui-light-ink`
    pub light_ink: Oklch,
    /// What covers the window under a dialog. `--fui-scrim`
    pub scrim: Oklch,
    /// The filament, for what is alive now and only while it is: its body, its hot core and its cool tail. A light that runs
    /// goes third, first, second. `--fui-light-1` to `-3`
    pub light: [Oklch; 3],
}

/// The dark theme.
pub const CARBON: ThemePalette = ThemePalette {
    dark: true,
    page: oklch(0.115, 0.0, 0.0),
    sidebar: oklch(0.145, 0.0, 0.0),
    surface: oklch(0.178, 0.0, 0.0),
    raised: oklch(0.2115, 0.0, 0.0),
    active: oklch(0.245, 0.0, 0.0),
    overlay: oklch(0.209, 0.0, 0.0),
    sunken: oklch(0.145, 0.0, 0.0),
    segment: oklch(0.32, 0.0, 0.0),
    border: oklcha(1.0, 0.0, 0.0, 0.1),
    separator: oklcha(1.0, 0.0, 0.0, 0.08),
    control_border: oklcha(1.0, 0.0, 0.0, 0.16),
    control_border_strong: oklch(0.53, 0.0, 0.0),
    hover: oklcha(0.955, 0.0, 0.0, 0.09),
    press: oklcha(0.955, 0.0, 0.0, 0.14),
    hold: oklcha(0.955, 0.0, 0.0, 0.2),
    ink: oklch(0.955, 0.0, 0.0),
    ink_muted: oklch(0.68, 0.0, 0.0),
    brand: oklch(0.776, 0.098, 258.0),
    brand_ink: oklch(0.82, 0.102, 256.0),
    on_brand: oklch(0.145, 0.0, 0.0),
    success: oklch(0.8, 0.085, 168.0),
    warning: oklch(0.84, 0.095, 82.0),
    danger: oklch(0.76, 0.115, 24.0),
    light_ink: oklch(0.82, 0.11, 72.0),
    scrim: oklcha(0.0, 0.0, 0.0, 0.72),
    light: [
        oklch(0.82, 0.11, 72.0),
        oklch(0.96, 0.045, 86.0),
        oklch(0.58, 0.12, 54.0),
    ],
};

/// The light theme.
pub const PAPER: ThemePalette = ThemePalette {
    dark: false,
    page: oklch(0.988, 0.0, 0.0),
    sidebar: oklch(0.968, 0.0, 0.0),
    surface: oklch(0.968, 0.0, 0.0),
    raised: oklch(0.949, 0.0, 0.0),
    active: oklch(0.93, 0.0, 0.0),
    overlay: oklch(1.0, 0.0, 0.0),
    sunken: oklch(1.0, 0.0, 0.0),
    segment: oklch(1.0, 0.0, 0.0),
    border: oklcha(0.0, 0.0, 0.0, 0.12),
    separator: oklcha(0.0, 0.0, 0.0, 0.09),
    control_border: oklcha(0.0, 0.0, 0.0, 0.2),
    control_border_strong: oklch(0.6, 0.0, 0.0),
    hover: oklcha(0.14, 0.0, 0.0, 0.06),
    press: oklcha(0.14, 0.0, 0.0, 0.1),
    hold: oklcha(0.14, 0.0, 0.0, 0.15),
    ink: oklch(0.14, 0.0, 0.0),
    ink_muted: oklch(0.46, 0.0, 0.0),
    brand: oklch(0.517, 0.163, 260.0),
    brand_ink: oklch(0.481, 0.154, 260.0),
    on_brand: oklch(0.99, 0.0, 0.0),
    success: oklch(0.46, 0.085, 168.0),
    warning: oklch(0.48, 0.1, 70.0),
    danger: oklch(0.49, 0.15, 24.0),
    light_ink: oklch(0.5, 0.13, 50.0),
    scrim: oklcha(0.12, 0.0, 0.0, 0.28),
    light: [
        oklch(0.6, 0.13, 58.0),
        oklch(0.5, 0.13, 50.0),
        oklch(0.84, 0.09, 76.0),
    ],
};

/// Corners, in logical pixels.
pub mod radii {
    /// The square of 6 px that says a state beside its word.
    pub const MARK: f32 = 1.0;
    pub const KEY: f32 = 2.0;
    pub const TAG: f32 = 2.0;
    pub const CHECK: f32 = 2.0;
    pub const THUMB: f32 = 2.0;
    pub const BAR: f32 = 2.0;
    pub const PLATE: f32 = 4.0;
    pub const POSTER: f32 = 4.0;
    pub const COVER: f32 = 4.0;
    pub const CONTROL: f32 = 6.0;
    pub const MENU: f32 = 6.0;
    pub const DIALOG: f32 = 8.0;
}

/// Heights of a control, in logical pixels. A finger needs `LARGE`.
pub mod heights {
    pub const SMALL: f32 = 32.0;
    pub const DEFAULT: f32 = 40.0;
    pub const LARGE: f32 = 44.0;
}

/// Times, in seconds. Under reduced motion only the fade of what comes over the window is left.
pub mod motion {
    /// A colour, a press, anything that leaves.
    pub const FAST: f32 = 0.1;
    /// What fades in.
    pub const BASE: f32 = 0.15;
    /// What changes place or size.
    pub const SLOW: f32 = 0.24;
    /// The settling time of a critically damped spring: a size that follows live data.
    pub const SPRING: f32 = 0.3;
    /// One beat of what repeats while something works; the light of what is alive takes two.
    pub const LOOP: f32 = 1.6;
}
