import { useState } from "react";
import "./App.css";
import AnimatedBackground from "./components/AnimatedBackground";
import IntroScreen from "./components/IntroScreen";
import MainMenu from "./components/MainMenu";
import Modal from "./components/Modal";
import ToggleSwitch from "./components/ToggleSwitch";
import Gameplay from "./game/Gameplay";

type ModalName = "how" | "settings" | "credits" | null;
type Screen = "intro" | "menu" | "game";

function App() {
  const [screen, setScreen] = useState<Screen>("intro");
  const [activeModal, setActiveModal] = useState<ModalName>(null);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [animationEnabled, setAnimationEnabled] = useState(true);

  const closeModal = () => setActiveModal(null);

  const enterFullscreen = async () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    }
  };

  return (
    <main className={`app-shell ${animationEnabled ? "" : "animations-reduced"}`}>
      {screen === "intro" && <IntroScreen onComplete={() => setScreen("menu")} />}

      {screen === "menu" && (
        <>
          <AnimatedBackground variant="menu" animationsEnabled={animationEnabled} />
          <MainMenu onStartGame={() => setScreen("game")} onOpenModal={setActiveModal} />
        </>
      )}

      {screen === "game" && (
        <Gameplay
          musicEnabled={musicEnabled}
          sfxEnabled={sfxEnabled}
          onReturnToMenu={() => setScreen("menu")}
        />
      )}

      <Modal title="How to Play" isOpen={activeModal === "how"} onClose={closeModal}>
        <div className="modal-copy">
          <p>Defend the network vault from quantum threats.</p>
          <p>Build compute nodes to stop attackers.</p>
          <p>Earn simulated QUIP Credits through useful work tasks.</p>
          <p>Protect wallets before Q-Day.</p>
          <p>Survive waves and keep the network secure.</p>
        </div>
      </Modal>

      <Modal title="Settings" isOpen={activeModal === "settings"} onClose={closeModal}>
        <div className="settings-panel">
          <ToggleSwitch
            label="Music"
            checked={musicEnabled}
            onChange={setMusicEnabled}
          />
          <ToggleSwitch label="SFX" checked={sfxEnabled} onChange={setSfxEnabled} />
          <ToggleSwitch
            label="Animation"
            checked={animationEnabled}
            onChange={setAnimationEnabled}
          />
          <button className="fullscreen-button" type="button" onClick={enterFullscreen}>
            Fullscreen
          </button>
        </div>
      </Modal>

      <Modal title="Credits" isOpen={activeModal === "credits"} onClose={closeModal}>
        <div className="credits-copy">
          <p>Quip: Quantum Interlock Defense</p>
          <p>Inspired by Quip Network</p>
          <p>Fan-made concept experience</p>
          <p>Created by BossWhatsNew</p>
        </div>
      </Modal>
    </main>
  );
}

export default App;
