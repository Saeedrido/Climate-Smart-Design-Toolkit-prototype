// Full-page real skyscraper background for the login page.
// Uses a real looping architectural video (bright daylight) for a "live" feel,
// with a subtle cinematic drift and soft glass-light sweep. Poster image fallback.
const SKY_VIDEO_URL =
  'https://videos.pexels.com/video-files/3141208/3141208-hd_1920_1080_25fps.mp4'
const SKY_POSTER_URL =
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=1800&q=80'

export function AnimatedBuilding() {
  return (
    <div className="login-showcase login-showcase--bg" aria-hidden="true">
      {/* Ambient glow */}
      <div className="login-showcase__glow login-showcase__glow--a" />
      <div className="login-showcase__glow login-showcase__glow--b" />

      {/* Moving building video (oversized so edges don't show during motion) */}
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
