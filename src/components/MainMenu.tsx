import { useEffect, useState } from "react";
import LogoEmblem from "./LogoEmblem";
import MenuButton from "./MenuButton";
import { loadProgress, type StoredProgress } from "../game/progressStore";

type MainMenuProps = {
  onStartGame: () => void;
  onOpenModal: (modal: "how" | "settings" | "credits") => void;
};

function MainMenu({ onStartGame, onOpenModal }: MainMenuProps) {
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  return (
    <section className="main-menu">
      <div className="menu-card">
        <LogoEmblem size="menu" floating pulse />
        <div className="menu-heading">
          <p className="menu-brand">Quip Network</p>
          <h1>Quip: Quantum Interlock Defense</h1>
          <p>Protect the network before Q-Day.</p>
        </div>
        <div className="menu-progress" aria-label="Saved progress">
          <div>
            <span>Best Score</span>
            <strong>{progress.bestScore.toLocaleString()}</strong>
          </div>
          <div>
            <span>Highest Wave</span>
            <strong>{progress.highestWave || "-"}</strong>
          </div>
        </div>
        <nav className="button-stack" aria-label="Main menu">
          <MenuButton delay={0} onClick={onStartGame}>
            Start Game
          </MenuButton>
          <MenuButton delay={1} onClick={() => onOpenModal("how")}>
            How to Play
          </MenuButton>
          <MenuButton delay={2} onClick={() => onOpenModal("settings")}>
            Settings
          </MenuButton>
          <MenuButton delay={3} onClick={() => onOpenModal("credits")}>
            Credits
          </MenuButton>
        </nav>
      </div>
      <footer className="menu-footer">Created by BossWhatsNew</footer>
    </section>
  );
}

export default MainMenu;
