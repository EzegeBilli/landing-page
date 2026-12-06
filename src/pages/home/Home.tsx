import AboutNetwork from "../../components/pages/home-comps/about-network/AboutNetwork";
import CallToAction from "../../components/pages/home-comps/call-to-action/CallToAction";
import FeaturedAlumni from "../../components/pages/home-comps/featured-alumni/FeaturedAlumni";
import Hero from "../../components/pages/home-comps/hero/Hero";
import Spotlight from "../../components/pages/home-comps/spotlight/Spotlight";
import StatsBar from "../../components/pages/home-comps/stats-bar/StatsBar";
import UpcomingEvents from "../../components/pages/home-comps/upcoming-events/UpcomingEvents";

// "Pioneers of Maritime Excellence" (featured alumni) is hidden for now. Set to true to show it again.
const SHOW_FEATURED_ALUMNI = false;

const Home = () => {
  return (
    <div>
      <Hero />
      <StatsBar />
      <AboutNetwork />
      <Spotlight />
      {SHOW_FEATURED_ALUMNI && <FeaturedAlumni />}
      <UpcomingEvents />
      <CallToAction />
    </div>
  );
};

export default Home;
