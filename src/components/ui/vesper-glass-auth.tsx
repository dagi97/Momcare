"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

export type VesperGlassAuthProps = {
  eyebrow: string;
  title: ReactNode;
  description: string;
  children: ReactNode;
  className?: string;
};

/** Frosted glass auth card in MomCare's cream, forest, gold, and clay palette. */
export default function VesperGlassAuth({ eyebrow, title, description, children, className = "" }: VesperGlassAuthProps) {
  const stageRef = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const stage = stageRef.current;
    if (!stage || event.pointerType === "touch") return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    stage.style.setProperty("--vg-yaw", `${(x - 0.5) * 7}deg`);
    stage.style.setProperty("--vg-pitch", `${(0.5 - y) * 5}deg`);
    stage.style.setProperty("--vg-light-x", `${x * 100}%`);
    stage.style.setProperty("--vg-light-y", `${y * 100}%`);
  }

  function handlePointerLeave() {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty("--vg-yaw", "0deg");
    stage.style.setProperty("--vg-pitch", "0deg");
    stage.style.setProperty("--vg-light-x", "27%");
    stage.style.setProperty("--vg-light-y", "33%");
  }

  return (
    <div
      ref={stageRef}
      className="vg-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <style>{glassStyles}</style>
      <section className={`mc-glass-card vg-card ${className}`.trim()}>
        <GlassOptics />
        <div className="vg-content">
          <header className="mc-auth-card-head vg-head">
            <p className="vg-emblem"><MomCareGlyph /><span>MomCare</span></p>
            <p className="mc-auth-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="mc-auth-description">{description}</p>
          </header>
          {children}
        </div>
      </section>
    </div>
  );
}

function GlassOptics() {
  return (
    <div className="vg-optics" aria-hidden="true">
      <svg className="vg-defs" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="vg-facet-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgba(255,255,255,.5)" />
            <stop offset="1" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <path className="vg-facet-line" d="M0 18 L100 8 L100 22 L0 30 Z" fill="url(#vg-facet-a)" />
        <path className="vg-facet-line" d="M0 62 L100 74 L100 82 L0 70 Z" fill="url(#vg-facet-a)" opacity=".6" />
      </svg>
      <div className="vg-glass-wash" />
      <svg className="vg-rim" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        <path d="M15 0 H100 V84 L84 100 H0 V15 Z" stroke="rgba(201,130,155,.5)" strokeWidth=".6" />
        <path d="M15 1.2 H99 V83 L83 99 H1.2 V15 Z" stroke="rgba(255,255,255,.65)" strokeWidth=".4" />
      </svg>
      <span className="vg-shard vg-shard-top" />
      <span className="vg-shard vg-shard-bottom" />
      <div className="vg-glass-glare" />
    </div>
  );
}

function MomCareGlyph() {
  return <svg viewBox="0 0 40 36" fill="currentColor"><circle cx="18" cy="17" r="10" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="25" cy="23" r="5" /></svg>;
}

const glassStyles = `
.vg-stage{--vg-yaw:0deg;--vg-pitch:0deg;--vg-light-x:27%;--vg-light-y:33%;position:relative;width:min(100%,580px);min-width:0;perspective:1200px;perspective-origin:center;color:#352F38}
.vg-card{position:relative;width:100%;isolation:isolate;overflow:hidden;clip-path:polygon(15% 0,100% 0,100% 84%,84% 100%,0 100%,0 15%);transform:rotateX(var(--vg-pitch)) rotateY(var(--vg-yaw));transform-style:preserve-3d;transition:transform 240ms cubic-bezier(.2,.72,.25,1);border:1px solid rgba(238, 242, 246,.95);border-radius:26px 26px 26px 7px;background:linear-gradient(145deg,rgba(255,255,255,.94),rgba(255,245,249,.88) 45%,rgba(244,247,251,.92));box-shadow:0 30px 70px rgba(58, 20, 48,.2),0 4px 14px rgba(58, 20, 48,.08),inset 0 1px rgba(255,255,255,1);backdrop-filter:blur(20px) saturate(113%)}
.vg-optics,.vg-defs,.vg-rim,.vg-blur-defs{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.vg-optics{z-index:-1;overflow:hidden}.vg-defs,.vg-blur-defs{overflow:visible}.vg-defs path:first-of-type{opacity:.55}.vg-facet-line{fill:none;stroke:rgba(251,207,232,.18);stroke-width:1}.vg-glass-wash{position:absolute;inset:0;background:radial-gradient(ellipse at var(--vg-light-x) var(--vg-light-y),rgba(255,255,255,.5),transparent 42%),linear-gradient(125deg,rgba(255,255,255,.4),transparent 34%,rgba(185,79,120,.3) 72%,rgba(201,130,155,.12));mix-blend-mode:screen}.vg-rim{overflow:visible}.vg-shard{position:absolute;width:62px;height:62px;pointer-events:none;filter:drop-shadow(0 5px 12px rgba(58, 20, 48,.18))}.vg-shard:before,.vg-shard:after{position:absolute;content:"";background:linear-gradient(140deg,rgba(238, 82, 126,.35),rgba(57,126,171,.2) 60%,transparent);clip-path:polygon(0 0,100% 0,0 100%)}.vg-shard:before{inset:0}.vg-shard:after{inset:8px;opacity:.65}.vg-shard-top{top:0;left:0}.vg-shard-bottom{right:0;bottom:0;transform:rotate(180deg)}.vg-glass-glare{position:absolute;inset:-35%;z-index:-1;transform:translate(calc((50% - var(--vg-light-x)) * .2),calc((50% - var(--vg-light-y)) * .2)) rotate(-20deg);background:linear-gradient(90deg,transparent 42%,rgba(189, 206, 221,.12) 48%,rgba(255,255,255,.22) 50%,rgba(179, 198, 215,.1) 53%,transparent 60%);pointer-events:none}.vg-content{position:relative;z-index:2;padding:30px clamp(22px,3vw,40px) 28px}.vg-head{text-align:center}.vg-emblem{display:inline-flex;align-items:center;gap:7px;margin-bottom:12px;color:#B94F78}.vg-emblem svg{width:24px;height:22px}.vg-emblem span{font-size:9px;font-weight:800;letter-spacing:.22em;text-transform:uppercase}.vg-head .mc-auth-eyebrow{color:#B94F78}.vg-head h1{color:#352F38}.vg-head .mc-auth-description{color:#817780}
@media(hover:none),(prefers-reduced-motion:reduce){.vg-card{transform:none;transition:none}}
`;
