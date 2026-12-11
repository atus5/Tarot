import type { CSSProperties } from "react";

const snowPositions = [2, 6, 11, 16, 21, 24, 29, 33, 38, 42, 47, 51, 55, 59, 64, 69, 73, 78, 81, 85, 88, 92, 96, 99];

export function ChristmasSnowfall() {
  return (
    <div className="christmas-snowfall" aria-hidden="true">
      {snowPositions.map((left, index) => {
        const crystal = index % 2 === 0;
        const duration = 10 + (index * 7) % 12;
        const size = crystal ? 9 + (index % 5) * 2 : 3 + index % 3;
        const style = {
          "--snow-left": `${left}%`,
          "--snow-size": `${size}px`,
          "--snow-duration": `${duration}s`,
          "--snow-delay": `${-((index * 13 + 6) % duration)}s`,
          "--snow-drift": index % 4 < 2 ? "24px" : "-28px",
        } as CSSProperties;

        return (
          <span className={crystal ? "christmas-flake noel-pixel-flake" : "christmas-flake"}
            key={left} style={style} />
        );
      })}
    </div>
  );
}
