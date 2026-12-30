// Real-photo skyscraper showcase for the login page.
// Uses a real architectural photograph (Unsplash) with subtle motion to feel alive:
// gentle vertical float, slow sway/roll, and a moving light shine.
// No fake 3D — just a real image with restrained cinematic motion.

const SKY_SCRAPER_URL =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80'

export function AnimatedBuilding() {
  return (
    <div className="login-showcase" aria-hidden="true">
      {/* Ambient sky / glow behind the building */}
      <div className="login-showcase__sky" />
      <div className="login-showcase__glow login-showcase__glow--a" />
      <div className="login-showcase__glow login-showcase__glow--b" />

      {/* Moving building frame */}
      <div className="login-showcase__float">
        <div className="login-showcase__sway">
          <figure className="login-showcase__frame">
            <img
              src={SKY_SCRAPER_URL}
              alt="Modern glass skyscraper"
              className="login-showcase__image"
              loading="eager"
              decoding="async"
            />
            {/* Glass sheen / shine sweep */}
            <div className="login-showcase__shine" />
            <div className="login-showcase__shine login-showcase__shine--soft" />
            {/* Depth overlays so it blends into the page */}
            <div className="login-showcase__overlay login-showcase__overlay--top" />
            <div className="login-showcase__overlay login-showcase__overlay--bottom" />
            <div className="login-showcase__overlay login-showcase__overlay--left" />

            {/* Company badge */}
            <div className="login-showcase__badge">
              <div className="login-showcase__badge-mark" />
              <div>
                <p className="login-showcase__badge-name">Apex Tower</p>
                <p className="login-showcase__badge-sub">Climate-Smart Architecture</p>
              </div>
            </div>

            {/* Live status pill */}
            <div className="login-showcase__pill">
              <span className="login-showcase__pill-dot" />
              Live building environment
            </div>
          </figure>
        </div>
      </div>

      {/* Foreground copy */}
      <div className="login-showcase__copy">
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
