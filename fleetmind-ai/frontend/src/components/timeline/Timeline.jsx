import Car from "../../assets/Car.png";
import "./timeline.css";
import React, {
    useMemo,
    useRef,
    useEffect,
    useState
} from "react";
import {
  Play,
  Pause,
  RotateCcw,
  MapPin,
  Flag
} from "lucide-react";

const ROAD_PATH = `
M70 250
C140 130,240 130,310 250
S470 370,560 210
S720 40,820 180
C910 250,1000 225,1080 150

`;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}


export default function Timeline({
  currentStep,
  setCurrentStep,
  totalSteps,
  timeline,
  playing,
  setPlaying,
  resetSimulation
}) {

  const checkpoints = useMemo(() => [
    { x: 70, y: 250 },
    { x: 220, y: 150 },
    { x: 390, y: 300 },
    { x: 560, y: 210 },
    { x: 730, y: 90 },
    { x: 930, y: 225 },
    { x: 1080, y: 150 }
  ], []);

  const progress =
    clamp(
    currentStep / (totalSteps - 1),
    0,
    1
  );
  

  const pathRef = useRef(null);
  const [pathLength, setPathLength] = useState(0);

  const [carPosition, setCarPosition] = useState({
    x:70,
    y:250
  });
  const [carAngle,setCarAngle] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(progress);

useEffect(() => {
    let frame;

    const duration = 700;
    const start = performance.now();
    const from = displayProgress;
    const to = progress;

    function animate(now) {
        const t = Math.min((now - start) / duration, 1);

        // Ease In Out
        const eased =
            t < 0.5
                ? 2 * t * t
                : 1 - Math.pow(-2 * t + 2, 2) / 2;

        setDisplayProgress(
            from + (to - from) * eased
        );

        if (t < 1) {
            frame = requestAnimationFrame(animate);
        }
    }

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);

}, [progress]);

useEffect(() => {

    if (!pathRef.current) return;

    const path = pathRef.current;

    const length = path.getTotalLength();

    setPathLength(length);

    const distance = displayProgress * length;

    const point = path.getPointAtLength(distance);

    const next = path.getPointAtLength(
        Math.min(distance + 8, length)
    );

    const angle =
        Math.atan2(
            next.y - point.y,
            next.x - point.x
        ) * 180 / Math.PI;

    setCarPosition({
        x: point.x,
        y: point.y
    });

    setCarAngle(angle);

}, [displayProgress]);

  
  return (

    <div className="timeline-card">

      <div className="timeline-header">

        <div>

          <h2>
            Fleet Simulation Timeline
          </h2>

          <p>
            Digital Twin Replay
          </p>

        </div>

        <div className="timeline-actions">

          <button
            className="timeline-btn primary"
            onClick={() => setPlaying(!playing)}
          >

            {playing ? (
              <Pause size={18} />
            ) : (
              <Play size={18} />
            )}

          </button>

          <button
            className="timeline-btn"
            onClick={resetSimulation}
          >

            <RotateCcw size={18} />

          </button>

        </div>

      </div>

      <div className="road-wrapper">

        <svg
          className="road-svg"
          viewBox="0 0 1150 420"
          preserveAspectRatio="xMidYMid meet"
        >
          <filter id="roadGlow">
             <feGaussianBlur
                stdDeviation="3"
                result="blur"
             />

             <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
             </feMerge>
          </filter>
          <defs>

            <linearGradient
              id="roadGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >

              <stop
                offset="0%"
                stopColor="#444"
              />

              <stop
                offset="100%"
                stopColor="#222"
              />

            </linearGradient>

            <linearGradient
              id="glowStroke"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >

              <stop
                offset="0%"
                stopColor="#00d4ff"
              />

              <stop
                offset="100%"
                stopColor="#6ee7ff"
              />

            </linearGradient>

            <filter id="roadShadow">

              <feDropShadow
                dx="0"
                dy="12"
                stdDeviation="10"
                floodColor="#000"
                floodOpacity="0.45"
              />

            </filter>

            <filter id="checkpointGlow">

              <feGaussianBlur
                stdDeviation="6"
                result="blur"
              />

              <feMerge>

                <feMergeNode in="blur" />

                <feMergeNode in="SourceGraphic" />

              </feMerge>

            </filter>
            
            <linearGradient
    id="carBody"
    x1="0%"
    y1="0%"
    x2="100%"
    y2="100%"
>
    <stop
        offset="0%"
        stopColor="#FFE066"
    />

    <stop
        offset="55%"
        stopColor="#FBBF24"
    />

    <stop
        offset="100%"
        stopColor="#D97706"
    />
</linearGradient>
<filter
    id="carGlow"
    x="-50%"
    y="-50%"
    width="200%"
    height="200%"
>
    <feDropShadow
        dx="0"
        dy="0"
        stdDeviation="4"
        floodColor="#ff2d2d"
        floodOpacity="0.45"
    />
</filter>
            

          </defs>

          {/* Road Shadow */}

          <path
            d={ROAD_PATH}
            stroke="#050505"
            strokeWidth="82"
            fill="none"
            strokeLinecap="round"
            opacity="0.9"
          />

          

          {/* Asphalt Road */}

          <path
            ref={pathRef}
            d={ROAD_PATH}
            stroke="#3B3E45"
            strokeWidth="60"
            fill="none"
            strokeLinecap="round"
            filter="url(#roadGlow)"
            
          />

          
          
          {/* AI Navigation Glow */}
          <path
            d={ROAD_PATH}
            stroke="#00d4ff"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            opacity="0.15"
          />
          
         



<path
    d={ROAD_PATH}
    stroke="url(#glowStroke)"
    strokeWidth="8"
    fill="none"
    strokeLinecap="round"
    strokeDasharray={pathLength}
    strokeDashoffset={pathLength * (1 - displayProgress)}
/>
          <path
            d={ROAD_PATH}
            stroke="#ffffff"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeDasharray="12 10"
            opacity="0.9"
          />

          

          {/* Checkpoints */}

          {checkpoints.map((point, index) => {

            const active =
              index <= currentStep;

            const currentNode =
              index === currentStep;
            
             const labelOffsets = [
    { x: 0, y: 55 }, // 00:00:00 (move left)
    { x: 0,   y: -34 }, // 00:15:00
    { x: 0,   y: -34 }, // 00:30:00
    { x: 25,  y: -50 }, // 01:00:00 (move right to avoid overlap)
    { x: 0,   y: -32 }, // 03:00:00
    { x: 0,   y: -35 }, // 05:00:00
    { x: -25, y: -35 }  // 08:00:00 (move left, away from finish flag)
];
            
            return (

              <g
                key={index}
              >

                
                <line
    x1={point.x}
    y1={point.y - 20}
    x2={point.x}
    y2={point.y - 8}
    stroke="#5B9CFF"
    strokeWidth="1.5"
    opacity="0.8"
/>

                <text
                  x={point.x + labelOffsets[index].x}
                  y={point.y + labelOffsets[index].y}
                  textAnchor="middle"
                  className={
                    currentNode
                      ? "time-active"
                      : "time-label"
                  }
                >

                  {timeline[index]?.time}

                </text>

              </g>

            );

          })}
          <g
    filter="url(#carGlow)"
    transform={`
        translate(${carPosition.x},${carPosition.y})
        rotate(${carAngle + 2})
    `}
    style={{
        transition: "transform 0.03s linear"
    }}
>

    {/* Shadow */}
    <ellipse
        cx="0"
        cy="6"
        rx="18"
        ry="8"
        fill="black"
        opacity="0.35"
    />

    {/* Car Image */}
    <image
        href={Car}
        x="-48"
        y="-62"
        width="96"
        height="120"
        preserveAspectRatio="xMidYMid meet"
    />
    
    

</g>

             
             

             
              

          {/* Start Flag */}

          <g>

            <MapPin
              x={48}
              y={210}
              size={28}
              color="#22c55e"
            />
            

          </g>

          {/* Finish Flag */}

          <g>

            <Flag
              x={1115}
              y={85}
              size={28}
              color="#f59e0b"
            />

          </g>

        </svg>

      </div>

      {/* Current Time */}

      <div className="current-time-wrapper">

        <div className="current-time">

          Current Time :

          <span>

            {timeline[currentStep]?.time}

          </span>

        </div>

      </div>

      {/* Progress */}

      <div className="timeline-progress">

        <div
          className="timeline-progress-fill"
          style={{
            width: `${displayProgress * 100}%`
          }}
        />

      </div>

      {/* Slider */}

      <input
        type="range"
        min={0}
        max={totalSteps - 1}
        value={currentStep}
        onChange={(e)=>{

           setPlaying(false);

           setCurrentStep(Number(e.target.value));

        }}
        className="timeline-slider"
      />

      {/* Footer */}

      <div className="timeline-footer">

        <div>

          Step

          <strong>

            {" "}
            {currentStep + 1}

          </strong>

          {" / "}

          {totalSteps}

        </div>

        <div>

          Fleet Replay Progress

        </div>

      </div>

    </div>
    
  );

}
