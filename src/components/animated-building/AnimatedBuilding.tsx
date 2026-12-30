// Full-page real-photo skyscraper background for the login page.
// Uses a real architectural photograph with subtle motion to feel alive:
// gentle vertical float, slow sway/roll, and a moving light shine.
// No fake 3D — real image with restrained cinematic motion.

const SKY_SCRAPER_URL =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=80'

export function AnimatedBuilding() {
  return (
    <div className="login-showcase login-showcase--bg" aria-hidden="true">
      {/* Ambient glow */}
      <div className="login-showcase__glow login-showcase__glow--a" />
      <div className="login-showcase__glow login-showcase__glow--b" />

      {/* Moving building image (oversized so edges don't show during motion) */}
      <div className="login-showcase__float login-showcase__float--bg">
        <div className="login-showcase__sway login-showcase__sway--bg">
          <div className="login-showcase__media">
            <img
              src={SKY_SCRAPER_URL}
              alt="Modern glass skyscraper"
              className="login-showcase__image login-showcase__image--bg"
              loading="eager"
              decoding="async"
            />
            {/* Glass sheen / shine sweep */}
            <div className="login-showcase__shine" />
            <div className="login-showcase__shine login-showcase__shine--soft" />
          </div>
        </div>
      </div>

      {/* Depth overlays for readability */}
      <div className="login-showcase__overlay login-showcase__overlay--full" />
      <div className="login-showcase__overlay login-showcase__overlay--bottom" />
      <div className="login-showcase__overlay login-showcase__overlay--left-fade" />

      {/* Company badge (top-right so it doesn't clash with the left login card) */}
      <div className="login-showcase__badge login-showcase__badge--right">
        <div className="login-showcase__badge-mark" />
        <div>
          <p className="login-showcase__badge-name">Apex Tower</p>
          <p className="login-showcase__badge-sub">Climate-Smart Architecture</p>
        </div>
      </div>

      {/* Live status pill */}
      <div className="login-showcase__pill login-showcase__pill--right">
        <span className="login-showcase__pill-dot" />
        Live building environment
      </div>

      {/* Foreground copy (right side) */}
      <div className="login-showcase__copy login-showcase__copy--right">
        <p className="login-showcase__eyebrow">Design with climate intelligence</p>
        <h2 className="login-showcase__headline">
          Buildings that perform
          <span className="login-showcase__headline-accent"> beautifully.</span>
        </h2>
        <p className="login-showcase__sub">
          Analyse heat, solar exposure, and ventilation on real 3D building models.
        </p>
      </div>
    </div>
  )
}
