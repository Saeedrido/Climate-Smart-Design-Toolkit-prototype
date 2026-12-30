// Full-page real-photo skyscraper background for the login page.
// Only the building visual is shown (no extra copy). Subtle motion keeps it alive:
// gentle vertical float, slow sway/roll, and a moving light shine.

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
    </div>
  )
}
