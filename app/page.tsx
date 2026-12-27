import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import CaptchaBreak from "@/components/CaptchaBreak";
// The "The product" block (CAPTCHA struck out, then APACT) is hidden; restore this import and <Apact /> below to bring it back.
// import Apact from "@/components/Apact";
import Shift from "@/components/Shift";
// "How ELAH works" is hidden for now; restore this import and <AccessFlow /> below to bring it back.
// import AccessFlow from "@/components/AccessFlow";
import Verifies from "@/components/Verifies";
import LiveDemos from "@/components/LiveDemos";
import ShowOnLiveLink from "@/components/ShowOnLiveLink";
import CTA from "@/components/CTA";
import SmoothScroll from "@/components/motion/SmoothScroll";
import TaskTicker from "@/components/TaskTicker";
import VisitStory from "@/components/VisitStory";
import PolicyBoard from "@/components/PolicyBoard";
import XrayBand from "@/components/XrayBand";
// The FAQ is hidden for now; restore this import, <Faq /> below and the "Questions" footer link in CTA to bring it back.
// import Faq from "@/components/Faq";

export default function Home() {
  return (
    <main className="landing min-h-screen overflow-x-clip bg-bg text-ink">
      <SmoothScroll />
      <Navigation />
      <div id="content" tabIndex={-1} />
      <Hero />
      <TaskTicker />
      <CaptchaBreak />
      {/* <Apact /> */}
      <Shift />
      <VisitStory />
      {/* <AccessFlow /> */}
      <Verifies />
      <PolicyBoard />
      <XrayBand />
      <ShowOnLiveLink>
        <LiveDemos />
      </ShowOnLiveLink>
      {/* <Faq /> */}
      <CTA />
    </main>
  );
}
