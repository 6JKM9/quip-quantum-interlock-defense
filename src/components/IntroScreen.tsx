import { useEffect } from "react";
import AnimatedBackground from "./AnimatedBackground";
import LogoEmblem from "./LogoEmblem";

type IntroScreenProps = {
  onComplete: () => void;
};

function IntroScreen({ onComplete }: IntroScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 4300);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <section className="intro-screen">
      <AnimatedBackground variant="intro" />
      <div className="intro-content">
        <LogoEmblem size="hero" floating pulse />
        <div className="intro-text">
          <p className="brand-reveal">Quip Network</p>
          <h1>Quantum Interlock Defense</h1>
          <p className="intro-tagline">Think fast. Think together.</p>
          <p className="loading-text">Initializing quantum network</p>
        </div>
      </div>
      <button className="skip-intro" type="button" onClick={onComplete}>
        Skip Intro
      </button>
    </section>
  );
}

export default IntroScreen;
