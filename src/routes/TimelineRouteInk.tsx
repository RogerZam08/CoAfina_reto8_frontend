import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { animate, motion, useMotionValue, useScroll, useTransform, type MotionValue } from 'motion/react';
import { backOut } from '../../lib/timeline-boom';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const boom = backOut(3.5);
const expoOut = (u: number) => 1 - (2 ** (-10 * u) * (1 - u) + (1 - u) ** 6 * u);

export function useRouteClock(target: RefObject<HTMLDivElement | null>, reduced: boolean | null) {
  const { scrollYProgress } = useScroll({ target, offset: ['start 0.7', 'end 0.7'], trackContentSize: true });
  const visual = useMotionValue(0);
  const furthest = useMotionValue(0);
  useEffect(() => {
    visual.set(reduced ? 1 : scrollYProgress.get());
    const latch = (q: number) => furthest.set(Math.max(furthest.get(), q));
    latch(visual.get());
    const off = visual.on('change', latch);
    let tween: ReturnType<typeof animate> | undefined;
    const unsubscribe = scrollYProgress.on('change', q => {
      if (reduced) return;
      tween?.stop();
      tween = animate(visual, q, { duration: 1.2, ease: expoOut });
    });
    return () => { unsubscribe(); off(); tween?.stop(); };
  }, [reduced, visual, scrollYProgress, furthest]);
  return { visual, furthest };
}

export function useEncounter(clock: MotionValue<number>, index: number, count: number, lag: number) {
  const start = (count > 1 ? Math.max(0, index / (count - 1) - 0.04) : 0) + lag;
  const scale = useTransform(clock, q => boom(clamp((1.12 * q - start) / 0.14)));
  const opacity = useTransform(scale, clamp);
  return { scale, opacity };
}

export function TimelineRouteInk({ clock, reduced }: { clock: MotionValue<number>; reduced: boolean | null }) {
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();
  const [geometry, setGeometry] = useState({ d: '', stops: [] as { y: number; color: string }[] });
  const length = useTransform(clock, q => clamp(1.12 * q));
  const opacity = useTransform(length, n => Number(n > 0));
  useLayoutEffect(() => {
    const root = svg.current!.parentElement!;
    const chapters = Array.from(root.querySelectorAll<HTMLElement>('section[data-ink]'));
    const measure = () => {
      const width = root.clientWidth;
      const height = root.offsetHeight;
      const stops = chapters.flatMap(section => {
        const color = section.dataset.ink!;
        return [section.offsetTop, section.offsetTop + section.offsetHeight].map(y => ({ y: y / height, color }));
      });
      let d = '';
      let previousX = 0;
      let previousY = 0;
      chapters.forEach((section, index) => {
        // T-055: las anclas móviles (24/44 px) dejan sitio a la estación de cada época (.timeline-station).
        const x = width < 1024 ? (index % 2 ? 44 : 24) : width * (index % 2 ? 0.57 : 0.43);
        const y = section.offsetTop + 65;
        const bend = (y - previousY) * 0.42;
        d += index ? ` C ${previousX} ${previousY + bend}, ${x} ${y - bend}, ${x} ${y}` : `M ${x} 0 L ${x} ${y}`;
        const exitX = width < 1024 ? 34 : width * 0.5;
        previousX = exitX;
        previousY = section.offsetTop + section.offsetHeight - (index === chapters.length - 1 ? 8 : 120);
        const span = previousY - y;
        d += ` C ${x} ${y + span * 0.42}, ${exitX} ${previousY - span * 0.42}, ${exitX} ${previousY}`;
        if (width >= 1024 && index < chapters.length - 1) {
          const edge = width * (index % 2 ? 0.28 : 0.72);
          const turnY = section.offsetTop + section.offsetHeight;
          d += ` C ${exitX} ${previousY + 70}, ${edge} ${turnY - 50}, ${edge} ${turnY}`;
          previousX = edge;
          previousY = turnY;
        }
      });
      setGeometry({ d, stops });
    };
    measure();
    const observer = new ResizeObserver(measure);
    chapters.forEach(el => observer.observe(el));
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  return (
    <svg ref={svg} aria-hidden="true" className="timeline-ink" fill="none">
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="100%" gradientUnits="userSpaceOnUse">
        {geometry.stops.map(({ y, color }, i) => <stop key={i} offset={y} stopColor={color} />)}
      </linearGradient></defs>
      <g stroke={`url(#${id})`} strokeLinecap="round" strokeLinejoin="round">
        <path d={geometry.d} opacity=".25" />
        <motion.path d={geometry.d} style={{ pathLength: length, opacity: reduced ? 1 : opacity }} />
      </g>
    </svg>
  );
}
