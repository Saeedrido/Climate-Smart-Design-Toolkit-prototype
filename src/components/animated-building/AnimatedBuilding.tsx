// Full-page real skyscraper background for the login page.
// Real looping architectural video (bright daylight) for a "live" feel,
// with a slow cinematic drift and soft glass-light sweep. Poster image fallback.
const SKY_VIDEO_URL =
  'https://videos.pexels.com/video-files/3255275/3255275-uhd_2560_1440_25fps.mp4'
const SKY_POSTER_URL =
  'https://images.unsplash.com/photo-1479839672679-a46483c0e7c8?auto=format&fit=crop&w=1800&q=80'

export function AnimatedBuilding() {
  return (
    <div className="login-showcase login-showcase--bg" aria-hidden="true">
      <div className="login-showcase__glow login-showcase__glow--a" />
      <div className="login-showcase__glow login-showcase__glow--b" />

      <div className="login-showcase__float login-showcase__float--bg">
        <div className="login-showcase__sway login-showcase__sway--bg">
          <div className="login-showcase__media">
            <video
              className="login-showcase__image login-showcase__image--bg"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster={SKY_POSTER_URL}
            >
              <source src={SKY_VIDEO_URL} type="video/mp4" />
            </video>
            <div className="login-showcase__shine" />
            <div className="login-showcase__shine login-showcase__shine--soft" />
          </div>
        </div>
      </div>

      <div className="login-showcase__overlay login-showcase__overlay--full" />
      <div className="login-showcase__overlay login-showcase__overlay--bottom" />
    </div>
  )
}
