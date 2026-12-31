// Full-page real skyscraper background for the login page.
// Clear daylight architectural video (glass office tower), no white wash overlays.
const SKY_VIDEO_URL =
  'https://videos.pexels.com/video-files/7578552/7578552-uhd_2560_1440_30fps.mp4'
const SKY_POSTER_URL =
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=1800&q=80'

export function AnimatedBuilding() {
  return (
    <div className="login-showcase login-showcase--bg" aria-hidden="true">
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
          </div>
        </div>
      </div>
    </div>
  )
}
